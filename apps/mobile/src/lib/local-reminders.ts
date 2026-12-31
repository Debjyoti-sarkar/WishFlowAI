// On-device reminder fallback: when this build/device can't receive remote push (no FCM/EAS project,
// or registration failed), schedule the reminders locally so they still appear on the lock screen.
import * as Notifications from "expo-notifications";
import type { PlannedReminder } from "./reminder-plan";

const SOURCE = "wishflow-local";

export async function applyLocalReminders(plan: PlannedReminder[]): Promise<number> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const ours = scheduled.filter((n) => (n.content.data as any)?.source === SOURCE);
  const wanted = new Map(plan.map((r) => [r.id, r]));
  // cancel ones no longer wanted (contact deleted, birthday changed, message sent/cancelled…)
  for (const n of ours) {
    const key = (n.content.data as any)?.key as string;
    if (!wanted.has(key)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
    else wanted.delete(key); // already scheduled — keep
  }
  for (const r of wanted.values()) {
    await Notifications.scheduleNotificationAsync({
      identifier: r.id.replace(/[^A-Za-z0-9_-]/g, "_"),
      content: { title: r.title, body: r.body, data: { source: SOURCE, key: r.id, url: r.url }, sound: "default" },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.fireAt, channelId: r.channelId },
    });
  }
  return plan.length;
}

export async function clearLocalReminders() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    if ((n.content.data as any)?.source === SOURCE) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
}
