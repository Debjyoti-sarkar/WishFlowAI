import React from "react";
import { Stack } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { CHANNELS, TONES, type AutomationPrefs, type Profile } from "@wishflow/shared";
import { AppCard, ChipGroup, LoadingView, Screen, SectionTitle, SwitchRow, T, AppInput, ErrorState } from "@/components";
import { qk, useProfile } from "@/hooks/queries";
import { updateProfile } from "@/lib/api/profile";
import { toApiError } from "@/lib/api/errors";
import { toast } from "@/stores/toast-store";

export default function AutomationDefaults() {
  const qc = useQueryClient();
  const { data, error, refetch } = useProfile();
  if (!data) return <Screen edges={[]}>{error ? <ErrorState error={error} onRetry={refetch} /> : <LoadingView />}</Screen>;
  const p = data.automation_prefs;
  const save = async (patch: Partial<AutomationPrefs>) => {
    const next = { ...p, ...patch };
    qc.setQueryData<Profile>(qk.profile, (x) => (x ? { ...x, automation_prefs: next } : x));
    try { await updateProfile({ automation_prefs: next }); } catch (e) { toast.error(toApiError(e).message); qc.invalidateQueries({ queryKey: qk.profile }); }
  };
  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: "Automation defaults" }} />
      <T variant="small">Used as the starting point for new automations and new contacts.</T>
      <SectionTitle title="Default tone" />
      <ChipGroup options={TONES} value={p.default_tone} onChange={(v) => save({ default_tone: v })} />
      <SectionTitle title="Default channel" />
      <ChipGroup options={CHANNELS.map((c) => ({ id: c.id, label: c.label }))} value={p.default_channel} onChange={(v) => save({ default_channel: v })} />
      <SectionTitle title="Default send time" />
      <AppInput maxLength={5} keyboardType="numbers-and-punctuation" icon="time-outline"
        onEndEditing={(e) => { const v = e.nativeEvent.text; if (/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) save({ default_send_time: v }); else toast.error("Use HH:MM (24h)"); }}
        defaultValue={p.default_send_time} />
      <AppCard padded={false}>
        <SwitchRow title="Require approval by default" subtitle="Recommended: review AI wishes before they go out" value={p.require_approval} onChange={(v) => save({ require_approval: v })} />
      </AppCard>
    </Screen>
  );
}
