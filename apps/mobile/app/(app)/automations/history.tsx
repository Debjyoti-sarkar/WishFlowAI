import React from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { format, parseISO } from "date-fns";
import { AppCard, Badge, EmptyState, ErrorState, LoadingView, Screen, T } from "@/components";
import { useRuns } from "@/hooks/queries";

export default function AutomationHistory() {
  const { data, isLoading, error, refetch, isRefetching } = useRuns();
  return (
    <Screen edges={[]} onRefresh={refetch} refreshing={isRefetching}>
      {isLoading ? <LoadingView /> : error && !data ? <ErrorState error={error} onRetry={refetch} />
        : !data?.length ? <EmptyState icon="time-outline" title="No runs yet" message="When an automation handles a birthday, it shows up here." />
        : data.map((r) => (
          <AppCard key={r.id} style={{ marginBottom: 8 }} onPress={r.message_id ? () => router.push(`/messages/${r.message_id}`) : undefined}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <T variant="bodyStrong">{r.contact?.name ?? "Deleted contact"}</T>
                <T variant="small">{r.automation?.name ?? "Deleted automation"} · birthday {format(parseISO(r.occurrence_date), "MMM d, yyyy")}</T>
              </View>
              <Badge label={r.status === "created" ? "Drafted" : r.status} tone={r.status === "created" ? "success" : r.status === "failed" ? "danger" : "neutral"} />
            </View>
            {r.error ? <T variant="caption" style={{ marginTop: 6 }}>{r.error}</T> : null}
            <T variant="caption" color="textFaint" style={{ marginTop: 4 }}>{format(new Date(r.created_at), "PPp")}</T>
          </AppCard>
        ))}
    </Screen>
  );
}
