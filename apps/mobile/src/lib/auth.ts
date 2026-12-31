import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { supabase } from "./supabase";
import { env } from "./env";
import { handleAuthUrl } from "@/hooks/bootstrap";

WebBrowser.maybeCompleteAuthSession();

export const authRedirect = (params?: Record<string, string>) => Linking.createURL("auth-callback", { queryParams: params });

export async function isGoogleEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${env.supabaseUrl}/auth/v1/settings`, { headers: { apikey: env.supabaseAnonKey } });
    const json = await res.json();
    return json?.external?.google === true;
  } catch {
    return false;
  }
}

/** Google OAuth via the system browser (Custom Tabs) + PKCE. */
export async function signInWithGoogle(): Promise<"signed_in" | "cancelled" | "error"> {
  const redirectTo = authRedirect();
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo, skipBrowserRedirect: true } });
  if (error || !data.url) throw error ?? new Error("Could not start Google sign-in");
  const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (res.type !== "success") return "cancelled";
  const r = await handleAuthUrl(res.url);
  return r === "signed_in" ? "signed_in" : "error";
}
