import React, { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatDistanceToNowStrict, format } from "date-fns";
import {
  countdownLabel, formatBirthday, RELATIONSHIPS, STATUS_META, CHANNELS,
  type AppNotification, type Contact, type Message,
} from "@wishflow/shared";
import { useTheme } from "@/theme";
import { AppCard, Avatar, Badge, T, type IconName } from "./ui";

const relLabel = (r: string) => RELATIONSHIPS.find((x) => x.id === r)?.label ?? r;

export const ContactCard = memo(function ContactCard({ contact, daysUntil, onPress }: {
  contact: Contact & { _pending?: boolean }; daysUntil: number | null; onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} android_ripple={{ color: colors.border }} accessibilityRole="button"
      accessibilityLabel={`${contact.name}, ${relLabel(contact.relationship)}${daysUntil != null ? `, birthday ${countdownLabel(daysUntil).toLowerCase()}` : ""}`}
      style={[styles.contactRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Avatar name={contact.name} color={contact.avatar_color} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <T variant="bodyStrong" numberOfLines={1}>{contact.name}</T>
        <T variant="small" numberOfLines={1}>
          {relLabel(contact.relationship)}
          {contact.birth_month ? ` · 🎂 ${formatBirthday({ month: contact.birth_month, day: contact.birth_day!, year: contact.birth_year })}` : " · No birthday yet"}
        </T>
      </View>
      {contact._pending ? <Badge label="Pending sync" tone="warning" />
        : daysUntil != null && daysUntil <= 30 ? <Badge label={countdownLabel(daysUntil)} tone={daysUntil <= 1 ? "danger" : daysUntil <= 7 ? "warning" : "info"} /> : null}
    </Pressable>
  );
});

export const BirthdayCard = memo(function BirthdayCard({ contact, daysUntil, turning, onPress, onWish }: {
  contact: Contact; daysUntil: number; turning: number | null; onPress: () => void; onWish: () => void;
}) {
  const { colors } = useTheme();
  const today = daysUntil === 0;
  return (
    <AppCard onPress={onPress} accessibilityLabel={`${contact.name}'s birthday ${countdownLabel(daysUntil)}`} style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Avatar name={contact.name} color={contact.avatar_color} size={48} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <T variant="bodyStrong" numberOfLines={1}>{contact.name}</T>
          <T variant="small">{formatBirthday({ month: contact.birth_month!, day: contact.birth_day! })}{turning ? ` · turns ${turning}` : ""}</T>
        </View>
        <View style={[styles.countdown, { backgroundColor: today ? colors.pink : colors.surfaceAlt }]}>
          <T variant="h3" style={{ color: today ? "#fff" : colors.text }}>{today ? "🎉" : daysUntil}</T>
          <T variant="caption" style={{ color: today ? "#fff" : colors.textMuted }}>{today ? "Today" : daysUntil === 1 ? "day" : "days"}</T>
        </View>
      </View>
      <Pressable onPress={onWish} accessibilityRole="button" accessibilityLabel={`Write a wish for ${contact.name}`}
        style={[styles.wishBtn, { backgroundColor: colors.surfaceAlt }]}>
        <Ionicons name="sparkles" size={16} color={colors.primary} />
        <T variant="small" style={{ color: colors.primary, fontWeight: "700", marginLeft: 6 }}>Write a wish with AI</T>
      </Pressable>
    </AppCard>
  );
});

export const MessageCard = memo(function MessageCard({ message, onPress }: { message: Message & { _pending?: boolean }; onPress: () => void }) {
  const meta = STATUS_META[message.status];
  const channel = CHANNELS.find((c) => c.id === message.channel)?.label ?? message.channel;
  const when = message.status === "scheduled" && message.scheduled_for
    ? `Sends ${format(new Date(message.scheduled_for), "MMM d, h:mm a")}`
    : message.sent_at ? `Sent ${formatDistanceToNowStrict(new Date(message.sent_at))} ago`
    : `Updated ${formatDistanceToNowStrict(new Date(message.updated_at))} ago`;
  return (
    <AppCard onPress={onPress} style={{ marginBottom: 10 }} accessibilityLabel={`Message to ${message.contact?.name ?? "contact"}, ${meta.label}`}>
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
        <Avatar name={message.contact?.name ?? "?"} color={message.contact?.avatar_color} size={32} />
        <T variant="bodyStrong" style={{ flex: 1, marginLeft: 10 }} numberOfLines={1}>{message.contact?.name ?? "No contact"}</T>
        <Badge label={message._pending ? "Pending sync" : meta.label} tone={message._pending ? "warning" : meta.tone} />
      </View>
      <T variant="body" numberOfLines={3}>{message.content}</T>
      <T variant="caption" style={{ marginTop: 8 }}>{channel} · {when}{message.ai_generated ? " · ✨ AI" : ""}</T>
    </AppCard>
  );
});

const NOTIF_ICON: Record<string, IconName> = {
  birthday_today: "gift", birthday_tomorrow: "gift-outline", birthday_upcoming: "calendar-outline",
  approval_needed: "hand-left-outline", message_scheduled: "time-outline", message_delivered: "checkmark-done-outline",
  delivery_failed: "alert-circle-outline", automation_failed: "warning-outline", system: "notifications-outline",
};

export const NotificationCard = memo(function NotificationCard({ n, onPress, onLongPress }: { n: AppNotification; onPress: () => void; onLongPress?: () => void }) {
  const { colors } = useTheme();
  const unread = !n.read_at;
  const danger = n.type === "delivery_failed" || n.type === "automation_failed";
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} android_ripple={{ color: colors.border }} accessibilityRole="button"
      accessibilityLabel={`${unread ? "Unread. " : ""}${n.title}. ${n.body}`} accessibilityHint="Long press to delete"
      style={[styles.notif, { backgroundColor: unread ? colors.surfaceAlt : colors.surface, borderColor: colors.border }]}>
      <View style={[styles.notifIcon, { backgroundColor: danger ? colors.dangerBg : colors.infoBg }]}>
        <Ionicons name={NOTIF_ICON[n.type] ?? "notifications-outline"} size={18} color={danger ? colors.danger : colors.info} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <T variant="bodyStrong" numberOfLines={2}>{n.title}</T>
        <T variant="small" numberOfLines={2}>{n.body}</T>
        <T variant="caption" color="textFaint" style={{ marginTop: 4 }}>{formatDistanceToNowStrict(new Date(n.created_at))} ago</T>
      </View>
      {unread && <View style={[styles.dot, { backgroundColor: colors.pink }]} accessibilityElementsHidden />}
    </Pressable>
  );
});

export function StatCard({ icon, label, value, tint, onPress }: { icon: IconName; label: string; value: number | string; tint: string; onPress?: () => void }) {
  return (
    <AppCard onPress={onPress} style={{ flex: 1 }} accessibilityLabel={`${label}: ${value}`}>
      <Ionicons name={icon} size={20} color={tint} />
      <T variant="h1" style={{ marginTop: 8 }}>{value}</T>
      <T variant="caption">{label}</T>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  contactRow: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 14, borderWidth: 1, marginBottom: 8, minHeight: 68 },
  countdown: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  wishBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 12, minHeight: 40, borderRadius: 10 },
  notif: { flexDirection: "row", alignItems: "flex-start", padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 8 },
  notifIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  dot: { width: 9, height: 9, borderRadius: 5, marginTop: 6 },
});
