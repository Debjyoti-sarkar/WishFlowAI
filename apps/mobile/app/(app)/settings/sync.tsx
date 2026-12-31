import React, { useCallback, useState } from "react";
import { View } from "react-native";
import { Stack, useFocusEffect } from "expo-router";
import { formatDistanceToNowStrict } from "date-fns";
import { AppButton, AppCard, Badge, EmptyState, Screen, SectionTitle, T } from "@/components";
import { offlineStore, type OutboxOp, type SyncConflict } from "@/lib/offline";
import { refreshOutboxCounts, runSync } from "@/hooks/bootstrap";
import { requireUserId } from "@/stores/auth-store";
import { useNetworkStore } from "@/stores/network-store";
import { toast } from "@/stores/toast-store";

const describe = (op: OutboxOp) => {
  const name = (op.payload.name as string) || (op.base?.name as string) || (op.payload.content as string)?.slice(0, 30) || "item";
  const what = op.entity === "contacts" ? "contact" : "message draft";
  return `${op.kind === "create" ? "New" : op.kind === "update" ? "Edited" : "Deleted"} ${what}: ${name}`;
};

export default function SyncSettings() {
  const net = useNetworkStore();
  const [ops, setOps] = useState<OutboxOp[]>([]);
  const [conflicts, setConflicts] = useState<SyncConflict[]>([]);
  const load = useCallback(async () => {
    const uid = requireUserId();
    setOps(await offlineStore.list(uid));
    setConflicts(await offlineStore.listConflicts(uid));
    await refreshOutboxCounts(uid);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen edges={[]} onRefresh={load}>
      <Stack.Screen options={{ title: "Offline & sync" }} />
      <AppCard>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <T variant="bodyStrong">Status</T>
          <Badge label={!net.isOnline ? "Offline" : net.syncing ? "Syncing" : ops.some((o) => o.status === "pending") ? "Pending" : "Up to date"}
            tone={!net.isOnline ? "warning" : ops.some((o) => o.status === "failed") ? "danger" : "success"} />
        </View>
        <T variant="small" style={{ marginTop: 6 }}>
          {net.lastSyncAt ? `Last synced ${formatDistanceToNowStrict(net.lastSyncAt)} ago. ` : ""}
          Contacts, birthdays, messages and notifications you've opened are saved on this device for offline viewing. Contact edits and message drafts made offline sync automatically when you reconnect. Messages are never sent while offline.
        </T>
        <AppButton title="Sync now" icon="sync" size="sm" style={{ marginTop: 12 }} disabled={!net.isOnline} loading={net.syncing}
          onPress={async () => { await runSync(requireUserId(), { silent: false }); await load(); }} />
      </AppCard>

      <SectionTitle title={`Waiting to sync (${ops.length})`} />
      {ops.length === 0 ? <EmptyState icon="checkmark-done-outline" title="Everything is synced" /> : ops.map((op) => (
        <AppCard key={op.id} style={{ marginBottom: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <T variant="small" color="text" style={{ flex: 1 }}>{describe(op)}</T>
            <Badge label={op.status} tone={op.status === "failed" ? "danger" : "warning"} />
          </View>
          {op.lastError ? <T variant="caption" style={{ marginTop: 4 }}>{op.lastError}</T> : null}
          {op.status === "failed" && (
            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
              <AppButton title="Retry" size="sm" variant="secondary" style={{ flex: 1 }} onPress={async () => {
                await offlineStore.update(op.id, { status: "pending", attempts: 0, lastError: null }); await runSync(requireUserId(), { silent: false }); await load();
              }} />
              <AppButton title="Discard" size="sm" variant="ghost" style={{ flex: 1 }} onPress={async () => { await offlineStore.remove(op.id); toast.info("Change discarded"); await load(); }} />
            </View>
          )}
        </AppCard>
      ))}

      {conflicts.length > 0 && (
        <>
          <SectionTitle title="Resolved conflicts" action="Clear" onAction={async () => { await offlineStore.clearConflicts(requireUserId()); load(); }} />
          <T variant="small" style={{ marginBottom: 8 }}>These fields were changed on another device while you were offline. We kept the newer server value; your offline value is shown so you can re-apply it if needed.</T>
          {conflicts.map((c) => (
            <AppCard key={c.id} style={{ marginBottom: 8 }}>
              <T variant="small" color="text" style={{ fontWeight: "700" }}>{c.entity} · {c.field === "*" ? "deleted elsewhere" : c.field}</T>
              <T variant="caption">Kept: {JSON.stringify(c.serverValue)}</T>
              <T variant="caption">Your offline value: {JSON.stringify(c.localValue)}</T>
            </AppCard>
          ))}
        </>
      )}
    </Screen>
  );
}
