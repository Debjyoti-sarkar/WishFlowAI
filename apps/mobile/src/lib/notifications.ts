// Push notifications: Android channels, permission flow, Expo push token lifecycle, tap routing.
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import * as SecureStore from "expo-secure-store";
import { router } from "expo-router";
import { supabase } from "./supabase";
import { env } from "./env";
import { markRead } from "./api/notifications";

const TOKEN_KEY = "wishflow.push_token";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

export async function ensureChannels() {
  if (Platform.OS !== "android") return;
  await Promise.all([
    Notifications.setNotificationChannelAsync("default", { name: "General", importance: Notifications.AndroidImportance.DEFAULT }),
    Notifications.setNotificationChannelAsync("birthdays", {
      name: "Birthday reminders", description: "Today, tomorrow and upcoming birthdays",
      importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 250, 250, 250], lightColor: "#7C3AED",
    }),
    Notifications.setNotificationChannelAsync("approvals", {
      name: "Messages to approve", description: "Automated wishes waiting for your approval",
      importance: Notifications.AndroidImportance.HIGH,
    }),
    Notifications.setNotificationChannelAsync("deliveries", {
      name: "Delivery updates", description: "Sent, delivered and failed messages",
      importance: Notifications.AndroidImportance.DEFAULT,
    }),
  ]);
}

export type PushPermission = "granted" | "denied" | "undetermined";

export async function getPermission(): Promise<PushPermission> {
  const { status } = await Notifications.getPermissionsAsync();
  return status as PushPermission;
}

/** Ask only after the user has seen why (onboarding / settings). Android 13+ shows the system dialog. */
export async function requestPermission(): Promise<PushPermission> {
  await ensureChannels(); // Android 13+: a channel must exist before the prompt can appear
  const current = await Notifications.getPermissionsAsync();
  if (current.status === "granted") return "granted";
  if (!current.canAskAgain) return "denied";
  const { status } = await Notifications.requestPermissionsAsync();
  return status as PushPermission;
}

export type RegisterResult = { ok: true; token: string } | { ok: false; reason: "no_permission" | "emulator" | "not_configured" | "error"; detail?: string };

export async function registerForPush(): Promise<RegisterResult> {
  try {
    await ensureChannels();
    if ((await getPermission()) !== "granted") return { ok: false, reason: "no_permission" };
    if (!Device.isDevice) return { ok: false, reason: "emulator" };
    if (!env.easProjectId) return { ok: false, reason: "not_configured", detail: "EAS project id missing (run `eas init`)." };
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: env.easProjectId });
    const { error } = await supabase.rpc("register_push_token", {
      p_token: token, p_platform: Platform.OS, p_device: Device.modelName ?? "Android device",
    });
    if (error) return { ok: false, reason: "error", detail: error.message };
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    return { ok: true, token };
  } catch (e) {
    return { ok: false, reason: "error", detail: e instanceof Error ? e.message : String(e) };
  }
}

/** Called on logout: stop pushes for this device before the session ends. */
export async function unregisterPush() {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (token) {
    await supabase.from("push_tokens").delete().eq("token", token).then(() => {}, () => {});
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }
}

const ALLOWED_PREFIXES = ["/contacts/", "/messages/", "/automations/", "/notifications", "/calendar", "/messages"];

export function routeFromNotification(data: Record<string, unknown> | undefined) {
  const url = typeof data?.url === "string" ? data.url : "/notifications";
  if (typeof data?.notification_id === "string") markRead(data.notification_id).catch(() => {});
  // Only navigate to known in-app paths (never arbitrary URLs from a payload).
  const safe = ALLOWED_PREFIXES.some((p) => url.startsWith(p)) && /^[\w\-/]+$/.test(url) ? url : "/notifications";
  router.push(safe as never);
}

/** Wires token refresh + tap handling. Returns an unsubscribe function. */
export function attachNotificationListeners(onReceive: () => void): () => void {
  const subs = [
    Notifications.addPushTokenListener(() => { registerForPush().catch(() => {}); }),
    Notifications.addNotificationReceivedListener(() => onReceive()),
    Notifications.addNotificationResponseReceivedListener((r) => routeFromNotification(r.notification.request.content.data)),
  ];
  // Cold start from a notification tap
  Notifications.getLastNotificationResponseAsync().then((r) => {
    if (r) routeFromNotification(r.notification.request.content.data);
  }).catch(() => {});
  return () => subs.forEach((s) => s.remove());
}
