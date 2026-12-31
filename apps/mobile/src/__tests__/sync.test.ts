import { applyPending, createSyncEngine, enqueueChange, type Remote } from "@/lib/offline/sync";
import { createMemoryStore } from "@/lib/offline/memory-store";

const U = "user-1";

function fakeRemote() {
  const rows = new Map<string, Record<string, any>>();
  let online = true;
  let tick = 0;
  const calls = { create: 0, update: 0, delete: 0 };
  const offline = () => { if (!online) throw new TypeError("Network request failed"); };
  const remote: Remote = {
    async createRow(_e, row) { offline(); calls.create++; if (!rows.has(row.id as string)) rows.set(row.id as string, { ...row, updated_at: `t${++tick}` }); },
    async fetchRow(_e, id) { offline(); return rows.has(id) ? { ...rows.get(id)! } : null; },
    async updateRow(_e, id, patch, expected) {
      offline(); calls.update++;
      const r = rows.get(id); if (!r) return "missing";
      if (r.updated_at !== expected) return "stale";
      rows.set(id, { ...r, ...patch, updated_at: `t${++tick}` }); return "ok";
    },
    async deleteRow(_e, id) { offline(); calls.delete++; rows.delete(id); },
  };
  return { remote, rows, calls, setOnline: (v: boolean) => { online = v; }, serverEdit: (id: string, p: object) => rows.set(id, { ...rows.get(id), ...p, updated_at: `t${++tick}` }) };
}

describe("offline sync", () => {
  it("TC063/TC065 queues an offline create and syncs it on reconnect", async () => {
    const store = createMemoryStore(); const f = fakeRemote(); const engine = createSyncEngine(store, f.remote);
    f.setOnline(false);
    await enqueueChange(store, { userId: U, entity: "contacts", kind: "create", entityId: "c1", payload: { name: "Ana" }, base: null });
    const r1 = await engine.sync(U);
    expect(r1.stoppedOffline).toBe(true);
    expect(store.ops).toHaveLength(1);
    f.setOnline(true);
    const r2 = await engine.sync(U);
    expect(r2.synced).toBe(1);
    expect(store.ops).toHaveLength(0);
    expect(f.rows.get("c1")?.name).toBe("Ana");
  });

  it("TC067 concurrent syncs share one run and creates are idempotent", async () => {
    const store = createMemoryStore(); const f = fakeRemote(); const engine = createSyncEngine(store, f.remote);
    await enqueueChange(store, { userId: U, entity: "contacts", kind: "create", entityId: "c1", payload: { name: "Ana" }, base: null });
    const [a, b] = await Promise.all([engine.sync(U), engine.sync(U)]);
    expect(a).toBe(b);
    expect(f.calls.create).toBe(1);
    // replaying the same create (e.g. app killed after server write, before local delete) does not duplicate
    await f.remote.createRow("contacts", { id: "c1", name: "Ana" });
    expect([...f.rows.keys()]).toEqual(["c1"]);
  });

  it("coalesces edits on an unsynced create and cancels create+delete", async () => {
    const store = createMemoryStore();
    await enqueueChange(store, { userId: U, entity: "contacts", kind: "create", entityId: "c1", payload: { name: "Ana" }, base: null });
    await enqueueChange(store, { userId: U, entity: "contacts", kind: "update", entityId: "c1", payload: { notes: "x" }, base: null });
    expect(store.ops).toHaveLength(1);
    expect(store.ops[0].payload).toEqual({ name: "Ana", notes: "x" });
    await enqueueChange(store, { userId: U, entity: "contacts", kind: "delete", entityId: "c1", payload: {}, base: null });
    expect(store.ops).toHaveLength(0);
  });

  it("TC066 three-way merge: non-overlapping edits merge, overlapping keep server and record a conflict", async () => {
    const store = createMemoryStore(); const f = fakeRemote(); const engine = createSyncEngine(store, f.remote);
    await f.remote.createRow("contacts", { id: "c1", name: "Ana", notes: "a", phone: null });
    const base = f.rows.get("c1")!;
    // another device edits notes and name while we're offline
    f.serverEdit("c1", { notes: "server notes", name: "Ana B" });
    // we edited phone (no conflict) and notes (conflict) offline; name we set to the same as server (no conflict)
    await enqueueChange(store, { userId: U, entity: "contacts", kind: "update", entityId: "c1",
      payload: { phone: "+15551234567", notes: "local notes", name: "Ana B" }, base });
    const r = await engine.sync(U);
    expect(r.synced).toBe(1);
    expect(r.conflicts).toBe(1);
    expect(f.rows.get("c1")).toMatchObject({ phone: "+15551234567", notes: "server notes", name: "Ana B" });
    expect(store.conflicts[0]).toMatchObject({ field: "notes", localValue: "local notes", serverValue: "server notes" });
  });

  it("records a conflict when the row was deleted elsewhere", async () => {
    const store = createMemoryStore(); const f = fakeRemote(); const engine = createSyncEngine(store, f.remote);
    await enqueueChange(store, { userId: U, entity: "contacts", kind: "update", entityId: "gone", payload: { notes: "x" }, base: { notes: "" } });
    const r = await engine.sync(U);
    expect(r.conflicts).toBe(1);
    expect(store.ops).toHaveLength(0);
  });

  it("marks validation failures as failed (not retried forever) and keeps per-row ordering", async () => {
    const store = createMemoryStore(); const f = fakeRemote();
    const remote: Remote = { ...f.remote, createRow: async () => { throw { code: "23514", message: "violates check constraint" }; } };
    const engine = createSyncEngine(store, remote);
    await enqueueChange(store, { userId: U, entity: "messages", kind: "create", entityId: "m1", payload: { content: "" }, base: null });
    await enqueueChange(store, { userId: U, entity: "contacts", kind: "delete", entityId: "c9", payload: {}, base: null });
    const r = await engine.sync(U);
    expect(r.failed).toBe(1);
    expect(r.synced).toBe(1); // unrelated row still syncs
    expect(store.ops[0]).toMatchObject({ status: "failed" });
  });

  it("TC062 overlays pending changes on cached rows", () => {
    const rows = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
    const merged = applyPending(rows, [
      { id: "1", userId: U, entity: "contacts", kind: "update", entityId: "a", payload: { name: "A2" }, base: null, createdAt: 0, attempts: 0, status: "pending", lastError: null },
      { id: "2", userId: U, entity: "contacts", kind: "delete", entityId: "b", payload: {}, base: null, createdAt: 0, attempts: 0, status: "pending", lastError: null },
      { id: "3", userId: U, entity: "contacts", kind: "create", entityId: "c", payload: { name: "C" }, base: null, createdAt: 0, attempts: 0, status: "pending", lastError: null },
    ], "contacts");
    expect(merged).toEqual([{ id: "a", name: "A2", _pending: true }, { id: "c", name: "C", _pending: true }]);
  });
});
