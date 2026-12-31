// In-memory OfflineStore — used by unit tests.
import type { OfflineStore, OutboxOp, SyncConflict } from "./types";

export function createMemoryStore(): OfflineStore & { ops: OutboxOp[]; conflicts: SyncConflict[] } {
  const ops: OutboxOp[] = [];
  const conflicts: SyncConflict[] = [];
  const cache = new Map<string, { value: unknown; savedAt: number }>();
  return {
    ops, conflicts,
    async enqueue(op) { ops.push(structuredClone(op)); },
    async list(userId) { return ops.filter((o) => o.userId === userId).map((o) => structuredClone(o)); },
    async remove(id) { const i = ops.findIndex((o) => o.id === id); if (i >= 0) ops.splice(i, 1); },
    async update(id, patch) { const o = ops.find((x) => x.id === id); if (o) Object.assign(o, structuredClone(patch)); },
    async addConflict(c) { conflicts.push(c); },
    async listConflicts(userId) { return conflicts.filter((c) => c.userId === userId); },
    async clearConflicts(userId) { for (let i = conflicts.length - 1; i >= 0; i--) if (conflicts[i].userId === userId) conflicts.splice(i, 1); },
    async getCache<T>(userId: string, key: string) { return (cache.get(`${userId}:${key}`) as { value: T; savedAt: number }) ?? null; },
    async setCache(userId, key, value) { cache.set(`${userId}:${key}`, { value: structuredClone(value), savedAt: Date.now() }); },
    async clearUser(userId) {
      for (const k of [...cache.keys()]) if (k.startsWith(`${userId}:`)) cache.delete(k);
      for (let i = ops.length - 1; i >= 0; i--) if (ops[i].userId === userId) ops.splice(i, 1);
    },
  };
}
