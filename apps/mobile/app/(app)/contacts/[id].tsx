import React, { useState } from "react";
import { View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { copyText } from "@/lib/clipboard";
import {
  CHANNELS, countdownLabel, currentAge, daysUntilBirthday, formatBirthday, languageLabel, RELATIONSHIPS, turningAge, type Message,
} from "@wishflow/shared";
import {
  AppButton, AppCard, Avatar, Badge, Chip, ConfirmationModal, Divider, ErrorState, IconButton, ListRow, LoadingView, MessageCard, Screen, SectionTitle, T,
} from "@/components";
import { useContacts, useToday } from "@/hooks/queries";
import { deleteContact } from "@/lib/api/contacts";
import { supabase } from "@/lib/supabase";
import { toApiError, unwrap } from "@/lib/api/errors";
import { toast } from "@/stores/toast-store";
import { useTheme } from "@/theme";

export default function ContactDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const qc = useQueryClient();
  const today = useToday();
  const { data: contacts, isLoading, error, refetch } = useContacts();
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const contact = contacts?.find((c) => c.id === id);
  const history = useQuery({
    queryKey: ["contact-messages", id], enabled: !!contact && !contact._pending,
    queryFn: async () => unwrap(await supabase.from("messages").select("*, contact:contacts(id, name, avatar_color)")
      .eq("contact_id", id).order("created_at", { ascending: false }).limit(10)) as Message[],
  });

  if (isLoading) return <Screen edges={[]}><LoadingView /></Screen>;
  if (!contact) return <Screen edges={[]}><ErrorState error={error ?? new Error("This contact no longer exists.")} onRetry={refetch} /></Screen>;

  const b = contact.birth_month ? { month: contact.birth_month, day: contact.birth_day!, year: contact.birth_year } : null;
  const days = b ? daysUntilBirthday(b, today) : null;
  const rel = RELATIONSHIPS.find((r) => r.id === contact.relationship)?.label;
  const copy = (label: string, v: string) => copyText(v, `${label} copied`);

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: "", headerRight: () => <IconButton icon="create-outline" label="Edit contact" testID="contact-edit" onPress={() => router.push(`/contacts/edit/${contact.id}`)} /> }} />
      <View style={{ alignItems: "center", marginBottom: 16 }}>
        <Avatar name={contact.name} color={contact.avatar_color} size={84} />
        <T variant="h1" style={{ marginTop: 10, textAlign: "center" }}>{contact.name}</T>
        <T variant="small">{rel}{contact._pending ? " · waiting to sync" : ""}</T>
      </View>

      <AppCard>
        {b ? (
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ flex: 1 }}>
              <T variant="caption">BIRTHDAY</T>
              <T variant="h2">{formatBirthday(b)}</T>
              <T variant="small">
                {currentAge(b, today) != null ? `Age ${currentAge(b, today)} · turns ${turningAge(b, today)} ` : ""}
                {days === 0 ? "today 🎉" : `in ${days} day${days === 1 ? "" : "s"}`}
              </T>
            </View>
            <Badge label={countdownLabel(days!)} tone={days! <= 1 ? "danger" : days! <= 7 ? "warning" : "info"} />
          </View>
        ) : (
          <ListRow icon="gift-outline" title="No birthday saved" subtitle="Add one to get reminders and automations" onPress={() => router.push(`/contacts/edit/${contact.id}`)} />
        )}
      </AppCard>

      <AppButton title="Write a wish with AI" icon="sparkles" style={{ marginTop: 14 }} disabled={contact._pending}
        onPress={() => router.push({ pathname: "/compose", params: { contactId: contact.id } })} testID="contact-write-wish" />
      {contact._pending && <T variant="caption" style={{ textAlign: "center", marginTop: 6 }}>Available once this contact has synced.</T>}

      <SectionTitle title="Contact" />
      <AppCard padded={false}>
        {contact.email ? <ListRow icon="mail-outline" title={contact.email} subtitle="Tap to copy" onPress={() => copy("Email", contact.email!)} right={null} /> : null}
        {contact.email && contact.phone ? <Divider /> : null}
        {contact.phone ? <ListRow icon="call-outline" title={contact.phone} subtitle="Tap to copy" onPress={() => copy("Phone", contact.phone!)} right={null} /> : null}
        {(contact.email || contact.phone) ? <Divider /> : null}
        <ListRow icon="chatbubble-ellipses-outline" title={`Prefers ${CHANNELS.find((c) => c.id === contact.preferred_channel)?.label}`}
          subtitle={`${languageLabel(contact.language)}${contact.timezone ? ` · ${contact.timezone.replace(/_/g, " ")}` : ""}`} />
        <Divider />
        <ListRow icon="alarm-outline" title="Reminders"
          subtitle={contact.reminder_days.length ? contact.reminder_days.sort((a, b) => b - a).map((d) => d === 0 ? "on the day" : `${d}d before`).join(", ") : "None"} />
      </AppCard>

      {(contact.interests.length > 0 || contact.personality || contact.memories || contact.notes) && (
        <>
          <SectionTitle title="About" />
          <AppCard>
            {contact.interests.length > 0 && <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 6 }}>{contact.interests.map((i) => <Chip key={i} label={i} />)}</View>}
            {contact.personality ? <><T variant="caption">PERSONALITY</T><T variant="body" style={{ marginBottom: 10 }}>{contact.personality}</T></> : null}
            {contact.memories ? <><T variant="caption">MEMORIES</T><T variant="body" style={{ marginBottom: 10 }}>{contact.memories}</T></> : null}
            {contact.notes ? <><T variant="caption">NOTES</T><T variant="body">{contact.notes}</T></> : null}
          </AppCard>
        </>
      )}

      <SectionTitle title="Message history" />
      {history.isLoading ? <LoadingView rows={1} /> : (history.data ?? []).length === 0
        ? <T variant="small" style={{ textAlign: "center", paddingVertical: 12 }}>No messages yet.</T>
        : history.data!.map((m) => <MessageCard key={m.id} message={m} onPress={() => router.push(`/messages/${m.id}`)} />)}

      <AppButton title="Delete contact" variant="ghost" icon="trash-outline" onPress={() => setConfirm(true)} style={{ marginTop: 24 }} testID="contact-delete" />
      <ConfirmationModal visible={confirm} destructive loading={deleting} title={`Delete ${contact.name}?`} confirmLabel="Delete"
        message="Their birthday, notes and reminders will be removed. Sent message history is kept without the contact link. This can't be undone."
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          setDeleting(true);
          try {
            const { queued } = await deleteContact(contact.id);
            qc.invalidateQueries({ queryKey: ["contacts"] });
            qc.invalidateQueries({ queryKey: ["dashboard"] });
            toast.success(queued ? "Deleted offline — will sync later" : "Contact deleted");
            setConfirm(false);
            router.back();
          } catch (e) { toast.error(toApiError(e).message); } finally { setDeleting(false); }
        }} />
    </Screen>
  );
}
