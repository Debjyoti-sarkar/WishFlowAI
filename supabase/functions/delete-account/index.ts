// POST /functions/v1/delete-account — permanently deletes the caller's account and all their data.
// Requires { "confirm": "DELETE" } in the body to protect against accidental calls.
import { handler, HttpError, json } from "../_shared/http.ts";
import { adminClient, requireUser } from "../_shared/supabase.ts";

Deno.serve(handler(async (req) => {
  const { user } = await requireUser(req);
  const body = await req.json().catch(() => ({}));
  if (body?.confirm !== "DELETE") {
    throw new HttpError(400, "confirmation_required", 'Send {"confirm":"DELETE"} to delete your account.');
  }
  const db = adminClient();

  // Remove stored files first (storage objects are not covered by FK cascades).
  const { data: files } = await db.storage.from("avatars").list(user.id, { limit: 1000 });
  if (files?.length) {
    await db.storage.from("avatars").remove(files.map((f) => `${user.id}/${f.name}`));
  }
  // All public tables reference auth.users with ON DELETE CASCADE.
  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("delete user failed", error.message);
    throw new HttpError(500, "delete_failed", "We couldn't delete your account. Please contact support.");
  }
  return json({ deleted: true });
}));
