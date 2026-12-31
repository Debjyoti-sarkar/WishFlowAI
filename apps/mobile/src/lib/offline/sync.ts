// Offline outbox + sync engine.
// - Creates use client-generated UUIDs and are idempotent upserts => re-running never duplicates rows.
// - Updates carry the row the user edited from ("base") and are 3-way merged against the server:
//   fields only the user changed are applied; fields changed on both sides keep the server value and are
//   recorded as conflicts the user can review in Settings > Sync.
// - A single in-flight run per engine prevents concurrent duplicate synchronisation.
import { toApiError } from "../api/errors";
import type { Entity, OfflineStore, OutboxOp } from "./types";

export interface Remote {
  createRow(entity: Entity, row: Record<string, unknown>): Promise<void>;
  fetchRow(entity: Entity, id: string): Promise<Record<string, unknown> | null>;
  /** Conditional update; "stale" when updated_at no longer matches. */
  updateRow(entity: Entity, id: string, patch: Record<string, unknown>, expectedUpdatedAt: string): Promise<"ok" | "stale" | "missing">;
  deleteRow(entity: Entity, id: string): Promise<void>;
}

export interface SyncResult { synced: number; failed: number; conflicts: number; remaining: number; stoppedOffline: boolean }

const MAX_ATTEMPTS = 5;
const equal = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

let idCounter = 0;
export const newOpId = () => `${Date.now().toString(36)}-${(idCounter++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Queue a change, coalescing with pending ops for the same row. */
export async function enqueueChange(
  store: OfflineStore,
  op: Omit<OutboxOp, "id" | "createdAt" | "attempts" | "status" | "lastError">,
): Promise<void> {
  const pending = (await store.list(op.userId)).filter(
    (o) => o.entity === op.entity && o.entityId === op.entityId && o.status === "pending",
  );
  const create = pending.find((o) => o.kind === "create");
  const update = pending.find((o) => o.kind === "update");

  if (op.kind === "update" && create) {
    await store.update(create.id, { payload: { ...create.payload, ...op.payload } });
    return;
  }
  if (op.kind === "update" && update) {
    await store.update(update.id, { payload: { ...update.payload, ...op.payload } }); // keep original base
    return;
  }
  if (op.kind === "delete" && create) {
    for (const o of pending) await store.remove(o.id); // never reached the server
    return;
  }
  if (op.kind === "delete") for (const o of pending) await store.remove(o.id);
  await store.enqueue({ ...op, id: newOpId(), createdAt: Date.now(), attempts: 0, status: "pending", lastError: null });
}

export function createSyncEngine(store: OfflineStore, remote: Remote) {
  let inflight: Promise<SyncResult> | null = null;

  async function applyUpdate(op: OutboxOp): Promise<number> {
    let conflicts = 0;
    for (let round = 0; round < 3; round++) {
      const server = await remote.fetchRow(op.entity, op.entityId);
      if (!server) {
        await store.addConflict({ id: `${op.id}:*`, userId: op.userId, entity: op.entity, entityId: op.entityId,
          field: "*", localValue: op.payload, serverValue: "deleted on another device", createdAt: Date.now() });
        return 1;
      }
      const patch: Record<string, unknown> = {};
      conflicts = 0;
      for (const [field, local] of Object.entries(op.payload)) {
        const serverVal = server[field];
        if (op.base == null || equal(serverVal, op.base[field])) patch[field] = local;
        else if (!equal(serverVal, local)) {
          conflicts++;
          await store.addConflict({ id: `${op.id}:${field}`, userId: op.userId, entity: op.entity, entityId: op.entityId,
            field, localValue: local, serverValue: serverVal, createdAt: Date.now() });
        }
      }
      if (!Object.keys(patch).length) return conflicts;
      const res = await remote.updateRow(op.entity, op.entityId, patch, String(server.updated_at));
      if (res !== "stale") return conflicts;
    }
    throw Object.assign(new Error("Row keeps changing on the server; will retry."), { status: 503 });
  }

  async function runOnce(userId: string): Promise<SyncResult> {
    const result: SyncResult = { synced: 0, failed: 0, conflicts: 0, remaining: 0, stoppedOffline: false };
    const ops = (await store.list(userId)).filter((o) => o.status === "pending");
    const blocked = new Set<string>(); // rows whose earlier op failed this run — keep order

    for (const op of ops) {
      const rowKey = `${op.entity}:${op.entityId}`;
      if (blocked.has(rowKey)) { result.remaining++; continue; }
      try {
        if (op.kind === "create") await remote.createRow(op.entity, { ...op.payload, id: op.entityId });
        else if (op.kind === "update") result.conflicts += await applyUpdate(op);
        else await remote.deleteRow(op.entity, op.entityId);
        await store.remove(op.id);
        result.synced++;
      } catch (e) {
        const err = toApiError(e);
        if (err.code === "offline") {
          result.stoppedOffline = true;
          result.remaining += ops.length - ops.indexOf(op);
          break;
        }
        blocked.add(rowKey);
        const attempts = op.attempts + 1;
        const permanent = !err.retryable || attempts >= MAX_ATTEMPTS;
        await store.update(op.id, { attempts, lastError: err.message, status: permanent ? "failed" : "pending" });
        if (permanent) result.failed++; else result.remaining++;
      }
    }
    return result;
  }

  return {
    /** Runs the outbox. Concurrent calls share the same in-flight run (no duplicate sends). */
    sync(userId: string): Promise<SyncResult> {
      if (!inflight) inflight = runOnce(userId).finally(() => { inflight = null; });
      return inflight;
    },
    get running() { return inflight !== null; },
  };
}

/** Overlay pending local changes on a server list so the UI reflects unsynced edits. */
export function applyPending<T extends { id: string }>(rows: T[], ops: OutboxOp[], entity: Entity): (T & { _pending?: boolean })[] {
  const out = new Map<string, T & { _pending?: boolean }>(rows.map((r) => [r.id, r]));
  for (const op of ops) {
    if (op.entity !== entity || op.status !== "pending") continue;
    if (op.kind === "delete") out.delete(op.entityId);
    else if (op.kind === "create") out.set(op.entityId, { ...(op.payload as unknown as T), id: op.entityId, _pending: true });
    else {
      const cur = out.get(op.entityId);
      if (cur) out.set(op.entityId, { ...cur, ...(op.payload as Partial<T>), _pending: true });
    }
  }
  return [...out.values()];
}
