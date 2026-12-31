import * as SQLite from "expo-sqlite";
import type { OfflineStore, OutboxOp, SyncConflict } from "./types";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function db() {
  dbPromise ??= (async () => {
    const d = await SQLite.openDatabaseAsync("wishflow.db");
    await d.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS cache (user_id TEXT NOT NULL, key TEXT NOT NULL, json TEXT NOT NULL, saved_at INTEGER NOT NULL,
        PRIMARY KEY (user_id, key));
      CREATE TABLE IF NOT EXISTS outbox (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, entity TEXT NOT NULL, kind TEXT NOT NULL,
        entity_id TEXT NOT NULL, payload TEXT NOT NULL, base TEXT, created_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'pending', last_error TEXT);
      CREATE INDEX IF NOT EXISTS outbox_user ON outbox (user_id, created_at);
      CREATE TABLE IF NOT EXISTS conflicts (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, entity TEXT NOT NULL, entity_id TEXT NOT NULL,
        field TEXT NOT NULL, local_value TEXT, server_value TEXT, created_at INTEGER NOT NULL);
    `);
    return d;
  })();
  return dbPromise;
}

type Row = Record<string, any>;
const toOp = (r: Row): OutboxOp => ({
  id: r.id, userId: r.user_id, entity: r.entity, kind: r.kind, entityId: r.entity_id,
  payload: JSON.parse(r.payload), base: r.base ? JSON.parse(r.base) : null, createdAt: r.created_at,
  attempts: r.attempts, status: r.status, lastError: r.last_error,
});

export const sqliteStore: OfflineStore = {
  async enqueue(op) {
    await (await db()).runAsync(
      `INSERT INTO outbox (id, user_id, entity, kind, entity_id, payload, base, created_at, attempts, status, last_error)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      op.id, op.userId, op.entity, op.kind, op.entityId, JSON.stringify(op.payload),
      op.base ? JSON.stringify(op.base) : null, op.createdAt, op.attempts, op.status, op.lastError,
    );
  },
  async list(userId) {
    const rows = await (await db()).getAllAsync<Row>(`SELECT * FROM outbox WHERE user_id = ? ORDER BY created_at, rowid`, userId);
    return rows.map(toOp);
  },
  async remove(id) {
    await (await db()).runAsync(`DELETE FROM outbox WHERE id = ?`, id);
  },
  async update(id, patch) {
    const d = await db();
    const cur = await d.getFirstAsync<Row>(`SELECT * FROM outbox WHERE id = ?`, id);
    if (!cur) return;
    const op = { ...toOp(cur), ...patch };
    await d.runAsync(`UPDATE outbox SET attempts = ?, status = ?, last_error = ?, payload = ?, base = ? WHERE id = ?`,
      op.attempts, op.status, op.lastError, JSON.stringify(op.payload), op.base ? JSON.stringify(op.base) : null, id);
  },
  async addConflict(c: SyncConflict) {
    await (await db()).runAsync(
      `INSERT OR REPLACE INTO conflicts (id, user_id, entity, entity_id, field, local_value, server_value, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      c.id, c.userId, c.entity, c.entityId, c.field, JSON.stringify(c.localValue), JSON.stringify(c.serverValue), c.createdAt,
    );
  },
  async listConflicts(userId) {
    const rows = await (await db()).getAllAsync<Row>(`SELECT * FROM conflicts WHERE user_id = ? ORDER BY created_at DESC`, userId);
    return rows.map((r) => ({ id: r.id, userId: r.user_id, entity: r.entity, entityId: r.entity_id, field: r.field,
      localValue: JSON.parse(r.local_value ?? "null"), serverValue: JSON.parse(r.server_value ?? "null"), createdAt: r.created_at }));
  },
  async clearConflicts(userId) {
    await (await db()).runAsync(`DELETE FROM conflicts WHERE user_id = ?`, userId);
  },
  async getCache(userId, key) {
    const r = await (await db()).getFirstAsync<Row>(`SELECT json, saved_at FROM cache WHERE user_id = ? AND key = ?`, userId, key);
    return r ? { value: JSON.parse(r.json), savedAt: r.saved_at } : null;
  },
  async setCache(userId, key, value) {
    await (await db()).runAsync(`INSERT OR REPLACE INTO cache (user_id, key, json, saved_at) VALUES (?, ?, ?, ?)`,
      userId, key, JSON.stringify(value), Date.now());
  },
  async clearUser(userId) {
    const d = await db();
    await d.runAsync(`DELETE FROM cache WHERE user_id = ?`, userId);
    await d.runAsync(`DELETE FROM outbox WHERE user_id = ?`, userId);
    await d.runAsync(`DELETE FROM conflicts WHERE user_id = ?`, userId);
  },
};
