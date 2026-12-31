export type Entity = "contacts" | "messages";
export type OpKind = "create" | "update" | "delete";

export interface OutboxOp {
  id: string;
  userId: string;
  entity: Entity;
  kind: OpKind;
  entityId: string;
  /** create: full row; update: changed fields only */
  payload: Record<string, unknown>;
  /** update: the row as the user last saw it (for 3-way merge) */
  base: Record<string, unknown> | null;
  createdAt: number;
  attempts: number;
  status: "pending" | "failed";
  lastError: string | null;
}

export interface SyncConflict {
  id: string;
  userId: string;
  entity: Entity;
  entityId: string;
  field: string;
  localValue: unknown;
  serverValue: unknown;
  createdAt: number;
}

export interface OfflineStore {
  enqueue(op: OutboxOp): Promise<void>;
  list(userId: string): Promise<OutboxOp[]>;
  remove(id: string): Promise<void>;
  update(id: string, patch: Partial<Pick<OutboxOp, "attempts" | "status" | "lastError" | "payload" | "base">>): Promise<void>;
  addConflict(c: SyncConflict): Promise<void>;
  listConflicts(userId: string): Promise<SyncConflict[]>;
  clearConflicts(userId: string): Promise<void>;
  getCache<T>(userId: string, key: string): Promise<{ value: T; savedAt: number } | null>;
  setCache(userId: string, key: string, value: unknown): Promise<void>;
  clearUser(userId: string): Promise<void>;
}
