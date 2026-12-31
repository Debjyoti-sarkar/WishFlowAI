import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";
import { env } from "./env";
import { secureStorage } from "./secure-storage";

// React Native's fetch has no timeout: on a stalled network a request could hang forever instead of
// failing over to the offline queue. Abort after 20s (callers' own signals are still honoured).
const TIMEOUT_MS = 20_000;
const fetchWithTimeout: typeof fetch = (input, init) => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new Error("Network request timed out")), TIMEOUT_MS);
  init?.signal?.addEventListener("abort", () => ctrl.abort(init.signal?.reason));
  return fetch(input, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(timer));
};

export const supabase = createClient(env.supabaseUrl || "http://localhost", env.supabaseAnonKey || "missing", {
  global: { fetch: fetchWithTimeout },
  auth: {
    storage: secureStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: "pkce",
  },
});

// Refresh tokens only while the app is in the foreground (recommended for React Native).
AppState.addEventListener("change", (state) => {
  if (state === "active") supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
