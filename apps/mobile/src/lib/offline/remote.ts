import { supabase } from "../supabase";
import { ApiError, unwrap } from "../api/errors";
import type { Remote } from "./sync";

export const supabaseRemote: Remote = {
  async createRow(entity, row) {
    // Idempotent: replaying the same client-generated id is a no-op.
    unwrap(await supabase.from(entity).upsert(row, { onConflict: "id", ignoreDuplicates: true }));
  },
  async fetchRow(entity, id) {
    return unwrap(await supabase.from(entity).select("*").eq("id", id).maybeSingle()) as Record<string, unknown> | null;
  },
  async updateRow(entity, id, patch, expectedUpdatedAt) {
    const rows = unwrap(await supabase.from(entity).update(patch).eq("id", id).eq("updated_at", expectedUpdatedAt).select("id"));
    if (rows && rows.length) return "ok";
    const still = unwrap(await supabase.from(entity).select("id").eq("id", id).maybeSingle());
    return still ? "stale" : "missing";
  },
  async deleteRow(entity, id) {
    const res = await supabase.from(entity).delete().eq("id", id);
    if (res.error && res.error.code !== "PGRST116") throw res.error;
  },
};

export { ApiError };
