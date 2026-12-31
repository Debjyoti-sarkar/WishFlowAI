import { sqliteStore } from "./sqlite-store";
import { supabaseRemote } from "./remote";
import { createSyncEngine } from "./sync";

export const offlineStore = sqliteStore;
export const syncEngine = createSyncEngine(sqliteStore, supabaseRemote);
export * from "./sync";
export * from "./types";
