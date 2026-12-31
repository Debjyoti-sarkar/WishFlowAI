import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { router, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AppButton, AppCard, Divider, ListRow, Screen, SectionTitle, T } from "@/components";
import { useTheme } from "@/theme";

const FAQ: [string, string][] = [
  ["Do messages send if my phone is off?", "Yes. Scheduling and automations run on our servers every minute. Your phone only needs to be online when you create or approve a message."],
  ["What does “Sent” vs “Delivered” mean?", "Sent means the email/SMS/WhatsApp provider accepted the message. Delivered appears only when the carrier confirms delivery (SMS/WhatsApp). We never mark a message sent without the provider's confirmation."],
  ["How are leap-day birthdays handled?", "Birthdays on February 29 are celebrated on February 28 in non-leap years — for reminders, automations and the calendar."],
  ["Which time zone is used?", "“Today” follows your profile time zone. Automations send at the configured time in each contact's own time zone if set, otherwise yours."],
  ["How does the AI personalise wishes?", "It uses the name, relationship, interests, personality and (optionally) shared memories you saved for the contact. It's told never to invent facts. You can always edit before sending."],
  ["Is there a limit on AI wishes?", "Each account can generate a daily number of AI wishes (shown under the editor). Automations count toward it."],
  ["Can I use the app offline?", "Yes — previously loaded contacts, birthdays, messages and notifications are available, and you can add/edit contacts and save drafts. Changes sync when you reconnect."],
  ["How do I import contacts?", "Contacts › the swap icon › Import from CSV. You'll see a preview with duplicates and errors before anything is saved."],
];

export default function Help() {
  const { colors } = useTheme();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: "Help & FAQ" }} />
      <SectionTitle title="Frequently asked" />
      <AppCard padded={false}>
        {FAQ.map(([q, a], i) => (
          <View key={q}>
            {i > 0 && <Divider />}
            <Pressable onPress={() => setOpen(open === i ? null : i)} accessibilityRole="button" accessibilityState={{ expanded: open === i }}
              style={{ padding: 16, flexDirection: "row", alignItems: "center", minHeight: 56 }}>
              <T variant="bodyStrong" style={{ flex: 1 }}>{q}</T>
              <Ionicons name={open === i ? "chevron-up" : "chevron-down"} size={18} color={colors.textFaint} />
            </Pressable>
            {open === i && <T variant="body" color="textMuted" style={{ paddingHorizontal: 16, paddingBottom: 16 }}>{a}</T>}
          </View>
        ))}
      </AppCard>
      <SectionTitle title="Still stuck?" />
      <AppButton title="Contact support" icon="chatbox-ellipses-outline" onPress={() => router.push({ pathname: "/help/contact", params: { kind: "question" } })} />
      <AppButton title="Report a problem" variant="secondary" icon="bug-outline" style={{ marginTop: 10 }} onPress={() => router.push({ pathname: "/help/contact", params: { kind: "bug" } })} />
      <AppCard padded={false} style={{ marginTop: 18 }}>
        <ListRow icon="information-circle-outline" title="About" onPress={() => router.push("/help/about")} />
        <Divider />
        <ListRow icon="document-text-outline" title="Privacy policy" onPress={() => router.push("/help/privacy")} />
        <Divider />
        <ListRow icon="reader-outline" title="Terms & conditions" onPress={() => router.push("/help/terms")} />
      </AppCard>
    </Screen>
  );
}
