import React from "react";
import { Stack } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import * as Localization from "expo-localization";
import { LANGUAGES, TIMEZONES, type Profile } from "@wishflow/shared";
import { AppCard, Screen, SectionTitle, SegmentedControl, SelectField, T } from "@/components";
import { qk, useProfile } from "@/hooks/queries";
import { updateProfile } from "@/lib/api/profile";
import { toApiError } from "@/lib/api/errors";
import { usePrefsStore, type ThemePref } from "@/stores/prefs-store";
import { toast } from "@/stores/toast-store";

export default function Preferences() {
  const qc = useQueryClient();
  const { data } = useProfile();
  const prefs = usePrefsStore();
  const deviceTz = Localization.getCalendars()[0]?.timeZone ?? "UTC";
  const save = async (patch: Partial<Profile>) => {
    qc.setQueryData<Profile>(qk.profile, (p) => (p ? { ...p, ...patch } : p));
    try { await updateProfile(patch); qc.invalidateQueries({ queryKey: qk.profile }); toast.success("Saved"); }
    catch (e) { toast.error(toApiError(e).message); qc.invalidateQueries({ queryKey: qk.profile }); }
  };
  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: "Preferences" }} />
      <SectionTitle title="Appearance" />
      <SegmentedControl<ThemePref> value={prefs.theme} onChange={(t) => { prefs.set({ theme: t }); save({ theme: t }); }}
        options={[{ id: "system", label: "System" }, { id: "light", label: "Light" }, { id: "dark", label: "Dark" }]} />
      <SectionTitle title="Region" />
      <SelectField label="Time zone" value={data?.timezone ?? prefs.timezone ?? deviceTz} searchable onChange={(tz) => { prefs.set({ timezone: tz }); save({ timezone: tz }); }}
        options={[...new Set([deviceTz, ...TIMEZONES])].map((z) => ({ id: z, label: z.replace(/_/g, " "), sub: z === deviceTz ? "This device" : undefined }))} />
      <SelectField label="Default wish language" value={data?.language ?? prefs.language} searchable onChange={(l) => { prefs.set({ language: l }); save({ language: l }); }}
        options={LANGUAGES.map((l) => ({ id: l.code, label: l.label }))} />
      <AppCard style={{ marginTop: 6 }}>
        <T variant="small">Your time zone decides when "today" starts for reminders and the dashboard. Automations send at each contact's own local time when they have one set. The app interface is currently in English.</T>
      </AppCard>
    </Screen>
  );
}
