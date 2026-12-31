import { useEffect } from "react";
import { AppState } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import * as Linking from "expo-linking";
import { onlineManager } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { offlineStore, syncEngine } from "@/lib/offline";
import { attachNotificationListeners, registerForPush } from "@/lib/notifications";
import { useAuthStore } from "@/stores/auth-store";
import { useNetworkStore } from "@/stores/network-store";
import { toast } from "@/stores/toast-store";
import { usePushStore } from "@/stores/push-store";
import { signOut } from "@/lib/session";
import { onSessionInvalid } from "@/lib/auth-events";

onSessionInvalid(() => { validateSession().catch(() => {}); });
import { queryClient } from "./queries";

/** Restores the session from secure storage and tracks auth changes. */
export function useAuthBootstrap() {
  useEffect(() => {
    const { setSession, setInitialized, setRecovering } = useAuthStore.getState();
    supabase.auth.getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(setInitialized);
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      if (event === "SIGNED_OUT") { setRecovering(false); queryClient.clear(); }
      setSession(session);
    });
    return () => sub.subscription.unsubscribe();
  }, []);
}

export async function refreshOutboxCounts(userId: string) {
  const ops = await offlineStore.list(userId);
  useNetworkStore.getState().set({
    pendingChanges: ops.filter((o) => o.status === "pending").length,
    failedChanges: ops.filter((o) => o.status === "failed").length,
  });
}

export async function runSync(userId: string, { silent = true } = {}) {
  const net = useNetworkStore.getState();
  if (!net.isOnline) return;
  net.set({ syncing: true });
  try {
    const r = await syncEngine.sync(userId);
    net.set({ lastSyncAt: Date.now() });
    if (r.synced) {
      queryClient.invalidateQueries();
      if (!silent) toast.success(`Synced ${r.synced} offline change${r.synced > 1 ? "s" : ""}`);
    }
    if (r.conflicts) toast.info(`${r.conflicts} edit${r.conflicts > 1 ? "s" : ""} conflicted with changes from another device. Review in Settings › Sync.`);
    if (r.failed) toast.error(`${r.failed} change${r.failed > 1 ? "s" : ""} couldn't sync. See Settings › Sync.`);
  } finally {
    net.set({ syncing: false });
    await refreshOutboxCounts(userId);
  }
}

/**
 * The stored session can outlive the account (deleted on another device, or by an admin). The JWT still verifies,
 * so the app would silently see empty data. Ask Auth whether the user still exists; if not, sign out cleanly.
 */
export async function validateSession(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return false;
  const { error } = await supabase.auth.getUser();
  if (!error) return true;
  const code = (error as { code?: string }).code ?? "";
  const status = (error as { status?: number }).status ?? 0;
  if (code === "user_not_found" || code === "session_not_found" || status === 401 || status === 403) {
    await signOut().catch(() => {});
    toast.error("You've been signed out because this account no longer exists or the session expired.");
    return false;
  }
  return true; // network trouble etc. — keep the session, offline mode still works
}

/** Network monitoring + sync on reconnect/foreground. */
export function useNetworkSync() {
  const userId = useAuthStore((s) => s.session?.user.id);
  useEffect(() => {
    const unsubNet = NetInfo.addEventListener((state) => {
      const online = state.isConnected !== false && state.isInternetReachable !== false;
      const was = useNetworkStore.getState().isOnline;
      useNetworkStore.getState().set({ isOnline: online });
      onlineManager.setOnline(online);
      if (online && !was && userId) runSync(userId);
    });
    const unsubApp = AppState.addEventListener("change", (s) => {
      if (s === "active" && userId) {
        validateSession().then((ok) => { if (ok) { runSync(userId); queryClient.invalidateQueries({ queryKey: ["notifications"] }); } });
      }
    });
    if (userId) { validateSession().then((ok) => { if (ok) { refreshOutboxCounts(userId); runSync(userId); } }); }
    return () => { unsubNet(); unsubApp.remove(); };
  }, [userId]);
}

/** Registers the push token once signed in (if permission was granted) and wires listeners. */
export function usePushSetup() {
  const userId = useAuthStore((s) => s.session?.user.id);
  useEffect(() => {
    if (!userId) return;
    registerForPush()
      .then((r) => usePushStore.getState().set(r.ok ? { remote: "active", reason: null } : { remote: "unavailable", reason: r.reason }))
      .catch(() => usePushStore.getState().set({ remote: "unavailable", reason: "error" }));
    return attachNotificationListeners(() => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    });
  }, [userId]);
}

/** Handles auth deep links (email verification, OAuth, password recovery) via PKCE code exchange. */
export async function handleAuthUrl(url: string): Promise<"signed_in" | "recovery" | "none" | "error"> {
  const parsed = Linking.parse(url);
  const params = { ...(parsed.queryParams ?? {}) } as Record<string, string>;
  // Some providers return params in the fragment
  const hash = url.split("#")[1];
  if (hash) new URLSearchParams(hash).forEach((v, k) => { params[k] = v; });
  if (params.error_description) {
    toast.error(decodeURIComponent(params.error_description.replace(/\+/g, " ")));
    return "error";
  }
  const isRecovery = (parsed.path ?? "").includes("reset-password") || params.type === "recovery";
  if (params.code) {
    if (isRecovery) useAuthStore.getState().setRecovering(true);
    const { error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) { useAuthStore.getState().setRecovering(false); toast.error(error.message); return "error"; }
    return isRecovery ? "recovery" : "signed_in";
  }
  return "none";
}
