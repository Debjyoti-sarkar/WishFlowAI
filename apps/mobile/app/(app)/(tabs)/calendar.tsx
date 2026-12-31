import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { addDays, daysUntilBirthday, MONTH_NAMES, turningAge, type LocalDate } from "@wishflow/shared";
import {
  AppButton, AppCard, AppHeader, BirthdayCard, CalendarComponent, ConfirmationModal, EmptyState, ErrorState, IconButton, LoadingView, Screen,
  SectionTitle, SegmentedControl, T, birthdaysOn, shiftAnchor, startOfWeek, type CalendarMode,
} from "@/components";
import { useUpcomingBirthdays } from "@/hooks/queries";
import { syncBirthdaysToCalendar } from "@/lib/calendar-sync";
import { usePrefsStore } from "@/stores/prefs-store";
import { toast } from "@/stores/toast-store";

export default function CalendarScreen() {
  const { data: contacts, isLoading, error, refetch, isRefetching, upcoming, today } = useUpcomingBirthdays(30);
  const [mode, setMode] = useState<CalendarMode>("month");
  const [anchor, setAnchor] = useState<LocalDate>(today);
  const [selected, setSelected] = useState<LocalDate>(today);
  const [explain, setExplain] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const prefs = usePrefsStore();
  useEffect(() => { setAnchor(today); setSelected(today); }, [today.year, today.month, today.day]);

  const visibleDays: LocalDate[] = useMemo(() => {
    if (mode === "day") return [anchor];
    if (mode === "week") { const s = startOfWeek(anchor); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); }
    return [selected];
  }, [mode, anchor, selected]);

  const listed = useMemo(() => visibleDays.flatMap((d) => birthdaysOn(contacts ?? [], d).map((c) => ({ c, d }))), [visibleDays, contacts]);

  const doSync = async () => {
    setExplain(false);
    setSyncing(true);
    try {
      const r = await syncBirthdaysToCalendar(contacts ?? []);
      prefs.set({ calendarSyncEnabled: true, calendarId: r.calendarId });
      toast.success(`Added ${r.events} birthday event${r.events === 1 ? "" : "s"} to your calendar`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Calendar sync failed");
    } finally { setSyncing(false); }
  };

  return (
    <Screen onRefresh={refetch} refreshing={isRefetching}>
      <AppHeader title="Calendar" subtitle="Birthdays repeat every year"
        right={<IconButton icon="today-outline" label="Jump to today" onPress={() => { setAnchor(today); setSelected(today); }} />} />
      <SegmentedControl value={mode} onChange={(m) => { setMode(m); setAnchor(selected); }}
        options={[{ id: "month", label: "Month" }, { id: "week", label: "Week" }, { id: "day", label: "Day" }]} />
      <View style={{ height: 12 }} />
      {isLoading ? <LoadingView rows={3} /> : error && !contacts ? <ErrorState error={error} onRetry={refetch} /> : (
        <AppCard>
          <CalendarComponent mode={mode} anchor={anchor} selected={selected} today={today} contacts={contacts ?? []}
            onSelect={(d) => { setSelected(d); if (mode !== "month") { setAnchor(d); setMode("day"); } }}
            onNavigate={(dir) => { const a = shiftAnchor(anchor, mode, dir); setAnchor(a); if (mode !== "month") setSelected(a); }} />
        </AppCard>
      )}

      <SectionTitle title={mode === "week" ? "This week" : `${MONTH_NAMES[(mode === "day" ? anchor : selected).month - 1]} ${(mode === "day" ? anchor : selected).day}`} />
      {listed.length === 0 ? <T variant="small" style={{ textAlign: "center", paddingVertical: 12 }}>No birthdays {mode === "week" ? "this week" : "on this day"}.</T>
        : listed.map(({ c, d }) => (
          <BirthdayCard key={`${c.id}-${d.month}-${d.day}`} contact={c}
            daysUntil={daysUntilBirthday({ month: c.birth_month!, day: c.birth_day! }, today)}
            turning={turningAge({ month: c.birth_month!, day: c.birth_day!, year: c.birth_year }, today)}
            onPress={() => router.push(`/contacts/${c.id}`)} onWish={() => router.push({ pathname: "/compose", params: { contactId: c.id } })} />
        ))}

      <SectionTitle title="Next 30 days" />
      {upcoming.length === 0 ? <EmptyState icon="calendar-outline" title="Nothing in the next 30 days" />
        : upcoming.slice(0, 10).map((b) => (
          <BirthdayCard key={b.contact.id} contact={b.contact} daysUntil={b.daysUntil} turning={b.turning}
            onPress={() => router.push(`/contacts/${b.contact.id}`)} onWish={() => router.push({ pathname: "/compose", params: { contactId: b.contact.id } })} />
        ))}

      <SectionTitle title="Device calendar" />
      <AppCard>
        <T variant="body">{prefs.calendarSyncEnabled ? "Birthdays are in the \"WishFlow Birthdays\" calendar on this phone. Sync again after adding contacts." : "Add every birthday to your phone's calendar as a yearly event with a reminder the day before."}</T>
        <AppButton title={prefs.calendarSyncEnabled ? "Sync again" : "Add to my calendar"} icon="calendar-number-outline" variant="secondary"
          loading={syncing} style={{ marginTop: 12 }} onPress={() => (prefs.calendarSyncEnabled ? doSync() : setExplain(true))} />
      </AppCard>
      <ConfirmationModal visible={explain} title="Allow calendar access?" confirmLabel="Continue" onCancel={() => setExplain(false)} onConfirm={doSync}
        message="WishFlow AI will ask for permission to create a separate “WishFlow Birthdays” calendar on this phone. We only write to that calendar and never read your other events." />
    </Screen>
  );
}
