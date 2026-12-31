import { supabase } from "./supabase";
import { unregisterPush } from "./notifications";
import { offlineStore } from "./offline";
import { queryClient } from "@/hooks/queries";
import { clearLocalReminders } from "./local-reminders";
import { usePushStore } from "@/stores/push-store";

/**
 * Safe logout: stop push to this device, wipe this user's offline cache/outbox and in-memory query cache,
 * then end the session on this device only (other signed-in devices stay signed in).
 */
export async function signOut() {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  await unregisterPush().catch(() => {});
  await clearLocalReminders().catch(() => {});
  usePushStore.getState().set({ remote: "unknown", reason: null, localScheduled: 0 });
  if (userId) await offlineStore.clearUser(userId).catch(() => {});
  queryClient.clear();
  await supabase.auth.signOut({ scope: "local" });
}
