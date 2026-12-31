import React, { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { MONTH_NAMES } from "@wishflow/shared";
import {
  AppCard, AppHeader, BirthdayCard, EmptyState, ErrorState, IconButton, LoadingView, NotificationCard, Screen, SectionTitle,
  Skeleton, StatCard, T, Avatar, type IconName,
} from "@/components";
import { useDashboard, useNotifications, useProfile, useUpcomingBirthdays } from "@/hooks/queries";
import { routeFromNotification } from "@/lib/notifications";
import { useTheme } from "@/theme";

export default function Home() {
  const { colors } = useTheme();
  const profile = useProfile();
  const dash = useDashboard();
  const birthdays = useUpcomingBirthdays(60);
  const notifs = useNotifications();
  const recent = useMemo(() => (notifs.data?.pages[0] ?? []).slice(0, 4), [notifs.data]);
  const todays = birthdays.upcoming.filter((b) => b.daysUntil === 0);
  const upcoming = birthdays.upcoming.filter((b) => b.daysUntil > 0).slice(0, 5);
  const first = profile.data?.full_name?.split(" ")[0];
  const t = birthdays.today;
  const refreshing = dash.isRefetching || birthdays.isRefetching;
  const refresh = () => { dash.refetch(); birthdays.refetch(); notifs.refetch(); profile.refetch(); };

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <AppHeader title={first ? `Hi, ${first} 👋` : "Hi there 👋"} subtitle={`${MONTH_NAMES[t.month - 1]} ${t.day}, ${t.year}`}
        right={<IconButton icon="notifications-outline" label="Notifications" testID="home-notifications" badge={dash.data?.unread_notifications} onPress={() => router.push("/notifications")} />} />

      {/* Today's birthdays hero */}
      <LinearGradient colors={colors.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        {birthdays.isLoading ? <Skeleton height={60} /> : todays.length ? (
          <>
            <T variant="caption" style={styles.heroLabel}>🎉 TODAY'S BIRTHDAYS</T>
            {todays.map((b) => (
              <Pressable key={b.contact.id} onPress={() => router.push(`/contacts/${b.contact.id}`)} accessibilityRole="button"
                accessibilityLabel={`${b.contact.name}'s birthday is today`} style={styles.heroRow}>
                <Avatar name={b.contact.name} color={b.contact.avatar_color} size={40} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <T variant="bodyStrong" style={{ color: "#fff" }}>{b.contact.name}</T>
                  {b.turning ? <T variant="caption" style={{ color: "#fff", opacity: 0.85 }}>Turns {b.turning} today</T> : null}
                </View>
                <Pressable onPress={() => router.push({ pathname: "/compose", params: { contactId: b.contact.id } })} accessibilityRole="button"
                  accessibilityLabel={`Write a wish for ${b.contact.name}`} style={styles.heroBtn}>
                  <Ionicons name="sparkles" size={14} color={colors.primary} />
                  <T variant="caption" style={{ color: colors.primary, fontWeight: "800", marginLeft: 4 }}>Wish</T>
                </Pressable>
              </Pressable>
            ))}
          </>
        ) : (
          <>
            <T variant="caption" style={styles.heroLabel}>TODAY</T>
            <T variant="h2" style={{ color: "#fff" }}>No birthdays today</T>
            <T variant="small" style={{ color: "#fff", opacity: 0.9, marginTop: 4 }}>
              {upcoming[0] ? `Next up: ${upcoming[0].contact.name} in ${upcoming[0].daysUntil} day${upcoming[0].daysUntil > 1 ? "s" : ""}` : "Add contacts to start tracking birthdays."}
            </T>
          </>
        )}
      </LinearGradient>

      {dash.error && !dash.data ? <ErrorState error={dash.error} onRetry={() => dash.refetch()} /> : (
        <>
          <View style={styles.grid}>
            <StatCard icon="people" label="Contacts" value={dash.data?.total_contacts ?? "–"} tint={colors.primary} onPress={() => router.push("/contacts")} />
            <StatCard icon="gift" label="This week" value={dash.data?.birthdays_this_week ?? "–"} tint={colors.pink} onPress={() => router.push("/calendar")} />
          </View>
          <View style={styles.grid}>
            <StatCard icon="time" label="Scheduled" value={dash.data?.scheduled_messages ?? "–"} tint={colors.info}
              onPress={() => router.push({ pathname: "/messages", params: { filter: "scheduled" } })} />
            <StatCard icon="hand-left" label="Needs approval" value={dash.data?.pending_approval ?? "–"} tint={colors.warning}
              onPress={() => router.push({ pathname: "/messages", params: { filter: "pending_approval" } })} />
          </View>
          {!!dash.data?.failed_messages && (
            <AppCard onPress={() => router.push({ pathname: "/messages", params: { filter: "failed" } })} style={{ marginTop: 10, borderColor: colors.danger }}
              accessibilityLabel={`${dash.data.failed_messages} failed messages`}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Ionicons name="alert-circle" size={22} color={colors.danger} />
                <T variant="bodyStrong" style={{ marginLeft: 10, flex: 1 }}>{dash.data.failed_messages} message{dash.data.failed_messages > 1 ? "s" : ""} failed to send</T>
                <T variant="small" style={{ color: colors.danger, fontWeight: "700" }}>Review</T>
              </View>
            </AppCard>
          )}
        </>
      )}

      <SectionTitle title="Quick actions" />
      <View style={styles.actions}>
        {([
          ["person-add", "Add contact", () => router.push("/contacts/new")],
          ["sparkles", "Write wish", () => router.push("/compose")],
          ["cloud-upload", "Import CSV", () => router.push("/contacts/import")],
          ["flash", "Automations", () => router.push("/automations")],
        ] as [IconName, string, () => void][]).map(([icon, label, onPress]) => (
          <Pressable key={label} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
            style={[styles.action, { backgroundColor: colors.surface, borderColor: colors.border }]} android_ripple={{ color: colors.border }}>
            <View style={[styles.actionIcon, { backgroundColor: colors.surfaceAlt }]}><Ionicons name={icon} size={20} color={colors.primary} /></View>
            <T variant="caption" color="text" style={{ marginTop: 6, fontWeight: "700", textAlign: "center" }}>{label}</T>
          </Pressable>
        ))}
      </View>

      <SectionTitle title="Upcoming birthdays" action="Calendar" onAction={() => router.push("/calendar")} />
      {birthdays.isLoading ? <LoadingView rows={3} /> : birthdays.error && !birthdays.data ? <ErrorState error={birthdays.error} onRetry={() => birthdays.refetch()} />
        : upcoming.length === 0 ? <EmptyState icon="gift-outline" title="No upcoming birthdays" message="Add birthdays to your contacts to see countdowns here." actionLabel="Add contact" onAction={() => router.push("/contacts/new")} />
        : upcoming.map((b) => (
          <BirthdayCard key={b.contact.id} contact={b.contact} daysUntil={b.daysUntil} turning={b.turning}
            onPress={() => router.push(`/contacts/${b.contact.id}`)}
            onWish={() => router.push({ pathname: "/compose", params: { contactId: b.contact.id } })} />
        ))}

      <SectionTitle title="Recent activity" action="See all" onAction={() => router.push("/notifications")} />
      {notifs.isLoading ? <LoadingView rows={2} /> : recent.length === 0
        ? <T variant="small" style={{ textAlign: "center", paddingVertical: 16 }}>No activity yet. Reminders and delivery updates will show up here.</T>
        : recent.map((n) => <NotificationCard key={n.id} n={n} onPress={() => routeFromNotification({ ...n.data, notification_id: n.id })} />)}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 20, padding: 18, marginBottom: 14 },
  heroLabel: { color: "#fff", opacity: 0.85, letterSpacing: 1, marginBottom: 6, fontWeight: "800" },
  heroRow: { flexDirection: "row", alignItems: "center", marginTop: 8, minHeight: 48 },
  heroBtn: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderRadius: 999, paddingHorizontal: 12, minHeight: 34 },
  grid: { flexDirection: "row", gap: 10, marginBottom: 10 },
  actions: { flexDirection: "row", gap: 8 },
  action: { flex: 1, alignItems: "center", paddingVertical: 12, borderRadius: 14, borderWidth: 1, minHeight: 84, justifyContent: "center" },
  actionIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
