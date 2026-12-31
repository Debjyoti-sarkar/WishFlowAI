import { createClient, type SupabaseClient, type User } from "npm:@supabase/supabase-js@2.119.0";
import { HttpError } from "./http.ts";

const url = () => Deno.env.get("SUPABASE_URL")!;

/** Service-role client. Bypasses RLS — every query MUST filter by the verified user id. */
export function adminClient(): SupabaseClient {
  return createClient(url(), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Verifies the caller's JWT with Supabase Auth and returns the user. */
export async function requireUser(req: Request): Promise<{ user: User; token: string }> {
  const header = req.headers.get("Authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new HttpError(401, "unauthorized", "Sign in required.");
  const { data, error } = await adminClient().auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "unauthorized", "Your session has expired. Please sign in again.");
  return { user: data.user, token };
}
