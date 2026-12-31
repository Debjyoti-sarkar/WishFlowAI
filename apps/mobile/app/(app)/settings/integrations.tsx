import React from "react";
import { router, Stack } from "expo-router";
import { AppCard, Badge, Divider, ListRow, Screen, SectionTitle, T } from "@/components";
import { usePrefsStore } from "@/stores/prefs-store";
import { useAuthStore } from "@/stores/auth-store";

export default function Integrations() {
  const calendar = usePrefsStore((s) => s.calendarSyncEnabled);
  const providers = useAuthStore((s) => s.session?.user.identities?.map((i) => i.provider) ?? []);
  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: "Integrations" }} />
      <SectionTitle title="On this phone" />
      <AppCard padded={false}>
        <ListRow icon="calendar-number-outline" title="Device calendar" subtitle="Birthdays as yearly events" onPress={() => router.push("/calendar")}
          right={<Badge label={calendar ? "On" : "Off"} tone={calendar ? "success" : "neutral"} />} />
        <Divider />
        <ListRow icon="logo-google" title="Google sign-in" subtitle={providers.includes("google") ? "Connected" : "Not connected"}
          right={<Badge label={providers.includes("google") ? "Linked" : "—"} tone={providers.includes("google") ? "success" : "neutral"} />} />
      </AppCard>
      <SectionTitle title="Delivery channels" />
      <AppCard>
        <T variant="small">Email (Resend), SMS and WhatsApp (Twilio) are sent from WishFlow's servers. If a channel isn't enabled on the server, messages on that channel fail with a clear reason — they're never marked as sent. "Remind me" always works: we notify you at the scheduled time and you share the wish yourself.</T>
      </AppCard>
    </Screen>
  );
}
