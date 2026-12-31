import React, { useCallback, useEffect, useState } from "react";
import { Linking, View } from "react-native";
import { Stack, useFocusEffect } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import type { NotificationPrefs, Profile } from "@wishflow/shared";
import { AppButton, AppCard, Badge, ChipGroup, Divider, LoadingView, Screen, SectionTitle, SwitchRow, T, ErrorState } from "@/components";
import { qk, useProfile } from "@/hooks/queries";
import { updateProfile } from "@/lib/api/profile";
import { getPermission, registerForPush, requestPermission, type PushPermission } from "@/lib/notifications";
import { toApiError } from "@/lib/api/errors";
import { toast } from "@/stores/toast-store";
import { usePushStore } from "@/stores/push-store";

const ROWS: [keyof NotificationPrefs, string, string][] = [
  ["birthday_today", "Birthday today", "On the morning of each birthday"],
  ["birthday_tomorrow", "Birthday tomorrow", "The day before"],
  ["birthday_upcoming", "Upcoming birthdays", "Based on each contact's reminder settings"],
  ["approval_needed", "Approval needed", "When an automation drafts a wish"],
  ["message_scheduled", "Send reminders", "For messages set to “Remind me”"],
  ["message_delivered", "Message sent", "When a provider accepts your message"],
  ["delivery_failed", "Delivery failed", "When a message can't be sent"],
  ["automation_failed", "Automation problems", "When an automation can't draft a wish"],
];

export default function NotificationSettings() {
  const qc = useQueryClient();
  const { data, error, refetch } = useProfile();
  const [perm, setPerm] = useState<PushPermission | null>(null);
  const [pushStatus, setPushStatus] = useState<string | null>(null);
  const localScheduled = usePushStore((s) => s.localScheduled);
  useFocusEffect(useCallback(() => { getPermission().then(setPerm); }, []));
  useEffect(() => {
    if (perm === "granted") registerForPush().then((r) => setPushStatus(r.ok ? "registered" : r.reason));
  }, [perm]);

  if (!data) return <Screen edges={[]}>{error ? <ErrorState error={error} onRetry={refetch} /> : <LoadingView />}</Screen>;
  const prefs = data.notification_prefs;
  const save = async (patch: Partial<NotificationPrefs>) => {
    const next = { ...prefs, ...patch };
    qc.setQueryData<Profile>(qk.profile, (p) => (p ? { ...p, notification_prefs: next } : p));
    try { await updateProfile({ notification_prefs: next }); } catch (e) { toast.error(toApiError(e).message); qc.invalidateQueries({ queryKey: qk.profile }); }
  };

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: "Notifications" }} />
      <AppCard>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <T variant="bodyStrong">Push on this phone</T>
          <Badge label={perm === "granted" ? "Allowed" : perm === "denied" ? "Blocked" : "Not set"} tone={perm === "granted" ? "success" : perm === "denied" ? "danger" : "warning"} />
        </View>
        {perm === "granted" && pushStatus && pushStatus !== "registered" && (
          <T variant="small" style={{ marginTop: 6 }}>
            {pushStatus === "emulator" ? "Push tokens are only available on a physical device." :
              pushStatus === "not_configured" ? `Server push isn't set up for this build, so reminders are scheduled on this phone instead (${localScheduled} upcoming). Everything also appears in the in-app notification center.` :
              "Couldn't register for push right now. We'll retry automatically."}
          </T>
        )}
        {perm !== "granted" && (
          <>
            <T variant="small" style={{ marginTop: 6 }}>Allow notifications to get birthday reminders and delivery updates even when the app is closed.</T>
            <AppButton title={perm === "denied" ? "Open system settings" : "Allow notifications"} size="sm" style={{ marginTop: 10 }}
              onPress={async () => { if (perm === "denied") Linking.openSettings(); else setPerm(await requestPermission()); }} />
          </>
        )}
      </AppCard>
      <AppCard padded={false} style={{ marginTop: 12 }}>
        <SwitchRow title="Push notifications" subtitle="Turn off to only use the in-app notification center" value={prefs.push_enabled} onChange={(v) => save({ push_enabled: v })} />
      </AppCard>
      <SectionTitle title="What to notify me about" />
      <AppCard padded={false}>
        {ROWS.map(([key, title, sub], i) => (
          <View key={key}>
            {i > 0 && <Divider />}
            <SwitchRow title={title} subtitle={sub} value={prefs[key] as boolean} onChange={(v) => save({ [key]: v })} />
          </View>
        ))}
      </AppCard>
      <T variant="caption" style={{ marginTop: 10 }}>Per-contact reminder timing (e.g. 7 days before) is set on each contact. You can also manage channels in Android Settings › Apps › WishFlow AI › Notifications.</T>
    </Screen>
  );
}
