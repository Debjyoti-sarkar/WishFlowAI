import { File } from "expo-file-system";
import type { DashboardSummary, Profile } from "@wishflow/shared";
import { supabase } from "../supabase";
import { requireUserId } from "@/stores/auth-store";
import { cachedFetch } from "./cache";
import { ApiError, unwrap } from "./errors";
import { callFunction } from "./functions";
import { reportSessionInvalid } from "../auth-events";

export const getProfile = () => cachedFetch("profile", async () => {
  const res = await supabase.from("profiles").select("*").eq("id", requireUserId()).maybeSingle();
  const profile = unwrap(res) as Profile | null;
  if (!profile) {
    // Our own profile row is gone => the account was deleted; the session is dead.
    reportSessionInvalid();
    throw new ApiError("unauthorized", "Your account could not be found. Please sign in again.");
  }
  return profile;
});

export type ProfilePatch = Partial<Pick<Profile, "full_name" | "avatar_url" | "timezone" | "language" | "theme" | "onboarded_at"
  | "notification_prefs" | "automation_prefs" | "privacy_prefs">>;

export const updateProfile = async (patch: ProfilePatch) =>
  unwrap(await supabase.from("profiles").update(patch).eq("id", requireUserId()).select().single()) as Profile;

export const getDashboard = () => cachedFetch("dashboard", async () =>
  unwrap(await supabase.rpc("dashboard_summary")) as DashboardSummary);

export async function uploadAvatar(localUri: string, mimeType = "image/jpeg"): Promise<string> {
  const userId = requireUserId();
  const ext = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
  const bytes = await new File(localUri).bytes();
  if (bytes.byteLength > 2 * 1024 * 1024) throw new ApiError("validation", "Please choose an image under 2 MB.");
  const path = `${userId}/avatar-${Date.now()}.${ext}`;
  unwrap(await supabase.storage.from("avatars").upload(path, bytes, { contentType: mimeType, upsert: true }));
  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  await updateProfile({ avatar_url: data.publicUrl });
  return data.publicUrl;
}

export async function submitSupport(t: { kind: string; subject: string; body: string; app_version: string; device_info: string }) {
  unwrap(await supabase.from("support_tickets").insert(t));
}

export const deleteAccount = () => callFunction<{ deleted: boolean }>("delete-account", { confirm: "DELETE" });

/** Everything we store about the user, as JSON (GDPR-style export). */
export async function exportMyData() {
  const [profile, contacts, messages, automations, notifications, runs] = await Promise.all([
    supabase.from("profiles").select("*").single(),
    supabase.from("contacts").select("*"),
    supabase.from("messages").select("*"),
    supabase.from("automations").select("*"),
    supabase.from("notifications").select("*"),
    supabase.from("automation_runs").select("*"),
  ]);
  return {
    exported_at: new Date().toISOString(),
    profile: unwrap(profile), contacts: unwrap(contacts), messages: unwrap(messages),
    automations: unwrap(automations), notifications: unwrap(notifications), automation_runs: unwrap(runs),
  };
}
