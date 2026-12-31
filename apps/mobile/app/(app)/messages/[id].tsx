import React, { useState } from "react";
import { Share, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { copyText } from "@/lib/clipboard";
import { addMinutes, format } from "date-fns";
import { CHANNELS, STATUS_META, TONES } from "@wishflow/shared";
import {
  AppButton, AppCard, Avatar, Badge, BottomSheet, ChipGroup, ConfirmationModal, DateTimeField, ErrorState, IconButton, LoadingView, Screen,
  SectionTitle, T,
} from "@/components";
import { qk, useMessage } from "@/hooks/queries";
import { approveAndSchedule, cancelMessage, deleteMessage, listAttempts, retryMessage, updateMessage } from "@/lib/api/messages";
import { toApiError } from "@/lib/api/errors";
import { toast } from "@/stores/toast-store";
import { useTheme } from "@/theme";

export default function MessageDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const qc = useQueryClient();
  const { data: m, isLoading, error, refetch } = useMessage(id);
  const attempts = useQuery({ queryKey: qk.attempts(id), queryFn: () => listAttempts(id), enabled: !!m && !m._pending });
  const [sheet, setSheet] = useState(false);
  const [when, setWhen] = useState(() => addMinutes(new Date(), 10));
  const [channel, setChannel] = useState(m?.channel ?? "in_app");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | "cancel" | "delete">(null);

  if (isLoading) return <Screen edges={[]}><LoadingView /></Screen>;
  if (!m) return <Screen edges={[]}><ErrorState error={error ?? new Error("Message not found")} onRetry={refetch} /></Screen>;

  const meta = STATUS_META[m.status];
  const refresh = () => { qc.invalidateQueries({ queryKey: ["messages"] }); qc.invalidateQueries({ queryKey: qk.message(id) }); qc.invalidateQueries({ queryKey: ["dashboard"] }); qc.invalidateQueries({ queryKey: ["remind-messages"] }); };
  const act = async (key: string, fn: () => Promise<unknown>, okMsg: string) => {
    setBusy(key);
    try { await fn(); toast.success(okMsg); refresh(); attempts.refetch(); } catch (e) { toast.error(toApiError(e).message); } finally { setBusy(null); }
  };
  const editable = ["draft", "pending_approval", "scheduled", "failed", "cancelled"].includes(m.status) && !m._pending;
  const channelLabel = CHANNELS.find((c) => c.id === m.channel)?.label;

  return (
    <Screen edges={[]} onRefresh={() => { refetch(); attempts.refetch(); }}>
      <Stack.Screen options={{ headerRight: () => (
        <IconButton icon="share-social-outline" label="Share message" onPress={() => Share.share({ message: m.content })} />
      ) }} />
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
        <Avatar name={m.contact?.name ?? "?"} color={m.contact?.avatar_color} size={48} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <T variant="h2">{m.contact?.name ?? "No contact"}</T>
          <T variant="small">{m.occasion} · {channelLabel}{m.tone ? ` · ${TONES.find((t) => t.id === m.tone)?.label}` : ""}</T>
        </View>
        <Badge label={m._pending ? "Pending sync" : meta.label} tone={m._pending ? "warning" : meta.tone} />
      </View>

      <AppCard>
        <T variant="body" selectable testID="message-content">{m.content}</T>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
          <AppButton title="Copy" size="sm" variant="secondary" icon="copy-outline" style={{ flex: 1 }}
            onPress={() => copyText(m.content)} />
          {editable && <AppButton title="Edit / AI rewrite" size="sm" variant="secondary" icon="create-outline" style={{ flex: 1.4 }}
            onPress={() => router.push({ pathname: "/compose", params: { messageId: m.id } })} />}
        </View>
      </AppCard>

      {m.status === "scheduled" && m.scheduled_for && (
        <T variant="small" style={{ marginTop: 10, textAlign: "center" }}>
          Sends {format(new Date(m.scheduled_for), "EEEE, MMM d 'at' h:mm a")}{m.next_attempt_at ? ` · retrying ${format(new Date(m.next_attempt_at), "h:mm a")}` : ""}
        </T>
      )}
      {m.status === "sent" && <T variant="small" style={{ marginTop: 10, textAlign: "center" }}>
        {m.provider === "reminder" ? "We reminded you to send this yourself." : `Accepted by ${m.provider} ${m.sent_at ? format(new Date(m.sent_at), "MMM d, h:mm a") : ""}. Delivery confirmation pending.`}
      </T>}
      {m.status === "delivered" && <T variant="small" style={{ marginTop: 10, textAlign: "center", color: colors.success }}>Delivered {m.delivered_at ? format(new Date(m.delivered_at), "MMM d, h:mm a") : ""}</T>}
      {m.last_error && ["failed", "scheduled"].includes(m.status) && (
        <AppCard style={{ marginTop: 12, borderColor: colors.danger }}>
          <T variant="bodyStrong" style={{ color: colors.danger }}>{m.status === "failed" ? "Delivery failed" : "Last attempt failed"}</T>
          <T variant="small" style={{ marginTop: 4 }}>{m.last_error}</T>
        </AppCard>
      )}

      <View style={{ gap: 10, marginTop: 18 }}>
        {m.status === "pending_approval" && (
          <>
            <AppButton title="Approve & send now" icon="checkmark-circle-outline" loading={busy === "approve"} testID="message-approve"
              onPress={() => act("approve", () => approveAndSchedule(m.id, new Date()), "Approved — sending shortly")} />
            <AppButton title="Approve for later" variant="secondary" icon="time-outline" onPress={() => { setChannel(m.channel); setSheet(true); }} />
          </>
        )}
        {(m.status === "draft" || m.status === "cancelled") && !m._pending && (
          <AppButton title="Schedule" icon="paper-plane-outline" onPress={() => { setChannel(m.channel); setSheet(true); }} testID="message-schedule" />
        )}
        {m.status === "scheduled" && (
          <AppButton title="Reschedule" variant="secondary" icon="time-outline" testID="message-reschedule"
            onPress={() => { setWhen(m.scheduled_for ? new Date(m.scheduled_for) : addMinutes(new Date(), 10)); setChannel(m.channel); setSheet(true); }} />
        )}
        {m.status === "failed" && (
          <AppButton title="Retry sending" icon="refresh" loading={busy === "retry"} testID="message-retry"
            onPress={() => act("retry", () => retryMessage(m.id), "Queued for another attempt")} />
        )}
        {["pending_approval", "scheduled", "failed"].includes(m.status) && (
          <AppButton title="Cancel message" variant="ghost" icon="close-circle-outline" onPress={() => setConfirm("cancel")} testID="message-cancel" />
        )}
        {["draft", "cancelled", "failed"].includes(m.status) && !m._pending && (
          <AppButton title="Delete" variant="ghost" icon="trash-outline" onPress={() => setConfirm("delete")} />
        )}
      </View>

      {!m._pending && (
        <>
          <SectionTitle title="Delivery history" />
          {attempts.isLoading ? <LoadingView rows={1} /> : (attempts.data ?? []).length === 0
            ? <T variant="small" style={{ textAlign: "center", paddingVertical: 10 }}>No delivery attempts yet.</T>
            : attempts.data!.map((a) => (
              <View key={a.id} style={{ flexDirection: "row", paddingVertical: 8, borderBottomWidth: 0.5, borderColor: colors.border }}>
                <Badge label={a.outcome.replace("_", " ")} tone={a.outcome === "failed" || a.outcome === "not_configured" ? "danger" : a.outcome === "delivered" ? "success" : "info"} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <T variant="small" color="text">{a.provider}{a.attempt ? ` · attempt ${a.attempt}` : ""}</T>
                  {a.error ? <T variant="caption">{a.error}</T> : null}
                  <T variant="caption" color="textFaint">{format(new Date(a.created_at), "MMM d, h:mm:ss a")}</T>
                </View>
              </View>
            ))}
        </>
      )}

      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title={m.status === "scheduled" ? "Reschedule" : "Schedule delivery"}>
        <View style={{ paddingHorizontal: 16 }}>
          <ChipGroup options={CHANNELS.map((c) => ({ id: c.id, label: c.label }))} value={channel} onChange={setChannel} />
          <DateTimeField label="When" value={when} onChange={setWhen} minimumDate={new Date()} />
          <AppButton title="Confirm" icon="checkmark" loading={busy === "schedule"} onPress={async () => {
            if (when.getTime() < Date.now() - 60_000) { toast.error("Pick a time in the future."); return; }
            await act("schedule", async () => {
              if (channel !== m.channel) await updateMessage(m.id, { channel });
              await approveAndSchedule(m.id, when);
            }, `Scheduled for ${format(when, "MMM d, h:mm a")}`);
            setSheet(false);
          }} />
        </View>
      </BottomSheet>
      <ConfirmationModal visible={!!confirm} destructive loading={!!busy}
        title={confirm === "delete" ? "Delete this message?" : "Cancel this message?"}
        message={confirm === "delete" ? "It will be removed permanently." : "It won't be sent. You can schedule it again later."}
        confirmLabel={confirm === "delete" ? "Delete" : "Cancel message"} onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          if (confirm === "delete") {
            await act("delete", () => deleteMessage(m.id), "Message deleted");
            setConfirm(null); router.back();
          } else {
            await act("cancel", () => cancelMessage(m.id), "Message cancelled");
            setConfirm(null);
          }
        }} />
    </Screen>
  );
}
