import React from "react";
import { Switch, View } from "react-native";
import { router, Stack } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNowStrict } from "date-fns";
import { CHANNELS, RELATIONSHIPS, TONES, type Automation } from "@wishflow/shared";
import { AppButton, AppCard, EmptyState, ErrorState, IconButton, LoadingView, Screen, T } from "@/components";
import { qk, useAutomations } from "@/hooks/queries";
import { updateAutomation } from "@/lib/api/automations";
import { toApiError } from "@/lib/api/errors";
import { toast } from "@/stores/toast-store";
import { useTheme } from "@/theme";

export function describeTarget(a: Automation): string {
  if (a.all_contacts) return "Everyone with a birthday";
  const parts: string[] = [];
  if (a.relationships.length) parts.push(a.relationships.map((r) => RELATIONSHIPS.find((x) => x.id === r)?.label).join(", "));
  if (a.contact_ids.length) parts.push(`${a.contact_ids.length} contact${a.contact_ids.length > 1 ? "s" : ""}`);
  return parts.join(" + ");
}

export default function Automations() {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const { data, isLoading, error, refetch, isRefetching } = useAutomations();

  const toggle = async (a: Automation, enabled: boolean) => {
    qc.setQueryData<Automation[]>(qk.automations, (old) => old?.map((x) => (x.id === a.id ? { ...x, enabled } : x)));
    try {
      await updateAutomation(a.id, { enabled });
      toast.success(enabled ? `"${a.name}" enabled` : `"${a.name}" paused`);
    } catch (e) {
      toast.error(toApiError(e).message);
      qc.invalidateQueries({ queryKey: qk.automations });
    }
  };

  return (
    <Screen edges={[]} onRefresh={refetch} refreshing={isRefetching}>
      <Stack.Screen options={{ headerRight: () => <IconButton icon="time-outline" label="Automation history" testID="automations-history" onPress={() => router.push("/automations/history")} /> }} />
      <AppCard style={{ backgroundColor: colors.surfaceAlt, marginBottom: 14 }}>
        <T variant="small" color="text">Automations draft a personal AI wish for each matching birthday and either queue it for your approval or send it automatically. They run on our servers every minute, so they work even when your phone is off.</T>
      </AppCard>
      {isLoading ? <LoadingView /> : error && !data ? <ErrorState error={error} onRetry={refetch} />
        : !data?.length ? <EmptyState icon="flash-outline" title="No automations yet" message="Create one rule and every birthday gets a thoughtful message on time." actionLabel="Create automation" onAction={() => router.push("/automations/new")} />
        : data.map((a) => (
          <AppCard key={a.id} onPress={() => router.push(`/automations/${a.id}`)} style={{ marginBottom: 10 }} accessibilityLabel={`${a.name}, ${a.enabled ? "enabled" : "paused"}`}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <T variant="bodyStrong">{a.name}</T>
                <T variant="small">{describeTarget(a)}</T>
              </View>
              <Switch value={a.enabled} onValueChange={(v) => toggle(a, v)} accessibilityLabel={`${a.enabled ? "Pause" : "Enable"} ${a.name}`}
                trackColor={{ true: colors.primary, false: colors.border }} thumbColor="#fff" testID={`automation-toggle-${a.id}`} />
            </View>
            <T variant="caption" style={{ marginTop: 8 }}>
              {a.days_before === 0 ? "On the day" : `${a.days_before} day${a.days_before > 1 ? "s" : ""} before`} at {a.send_time.slice(0, 5)} ·
              {" "}{CHANNELS.find((c) => c.id === a.channel)?.label} · {TONES.find((t) => t.id === a.tone)?.label} · {a.require_approval ? "Needs approval" : "Auto-send"}
              {a.last_run_at ? ` · last ran ${formatDistanceToNowStrict(new Date(a.last_run_at))} ago` : ""}
            </T>
          </AppCard>
        ))}
      {!!data?.length && <AppButton title="New automation" icon="add" onPress={() => router.push("/automations/new")} style={{ marginTop: 8 }} />}
    </Screen>
  );
}
