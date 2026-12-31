import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Share, StyleSheet, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { copyText } from "@/lib/clipboard";
import { Ionicons } from "@expo/vector-icons";
import { addMinutes } from "date-fns";
import {
  CHANNELS, LANGUAGES, LENGTHS, languageLabel, RELATIONSHIPS, TONES, type Channel, type MessageLength, type MessageTone,
} from "@wishflow/shared";
import {
  AppButton, AppCard, AppInput, BottomSheet, ChipGroup, DateTimeField, Screen, SectionTitle, SegmentedControl, SelectField, T,
} from "@/components";
import { useContacts, useMessage, useProfile } from "@/hooks/queries";
import { generateWish, type WishParams } from "@/lib/api/ai";
import { createMessage, updateMessage } from "@/lib/api/messages";
import { ApiError, toApiError } from "@/lib/api/errors";
import { refreshOutboxCounts } from "@/hooks/bootstrap";
import { requireUserId } from "@/stores/auth-store";
import { useNetworkStore } from "@/stores/network-store";
import { toast } from "@/stores/toast-store";
import { useTheme } from "@/theme";

const OCCASIONS = ["birthday", "anniversary", "congratulations", "thank you", "get well soon", "festival greetings"];

export default function Compose() {
  const { contactId, messageId } = useLocalSearchParams<{ contactId?: string; messageId?: string }>();
  const { colors, radius } = useTheme();
  const qc = useQueryClient();
  const isOnline = useNetworkStore((s) => s.isOnline);
  const { data: contacts } = useContacts();
  const { data: profile } = useProfile();
  const existing = useMessage(messageId);
  const editingMessage = messageId ? existing.data : null;

  const [cid, setCid] = useState<string | null>(contactId ?? null);
  const contact = useMemo(() => contacts?.find((c) => c.id === cid) ?? null, [contacts, cid]);
  const [recipient, setRecipient] = useState("");
  const [relationship, setRelationship] = useState("friend");
  const [personality, setPersonality] = useState("");
  const [interests, setInterests] = useState("");
  const [memories, setMemories] = useState("");
  const [occasion, setOccasion] = useState("birthday");
  const [language, setLanguage] = useState(profile?.language ?? "en");
  const [tone, setTone] = useState<MessageTone>((profile?.automation_prefs?.default_tone as MessageTone) ?? "heartfelt");
  const [length, setLength] = useState<MessageLength>("medium");
  const [instructions, setInstructions] = useState("");

  const [variations, setVariations] = useState<string[]>([]);
  const [selected, setSelected] = useState(0);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState<null | "generate" | "rewrite" | "translate">(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [translateOpen, setTranslateOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [channel, setChannel] = useState<Channel>("in_app");
  const [when, setWhen] = useState(() => addMinutes(new Date(), 10));
  const [saving, setSaving] = useState(false);
  const abort = useRef<AbortController | null>(null);

  // Prefill from contact / existing message
  useEffect(() => {
    if (!contact) return;
    setRecipient(contact.name); setRelationship(contact.relationship); setPersonality(contact.personality ?? "");
    setInterests(contact.interests.join(", ")); setMemories(contact.memories ?? ""); setLanguage(contact.language);
    setChannel(contact.preferred_channel);
    if (contact.birth_month) {
      // default send time: 9am on the next birthday if it's in the future, else in 10 minutes
      const now = new Date(); let y = now.getFullYear();
      let d = new Date(y, contact.birth_month - 1, contact.birth_day!, 9, 0);
      if (d < now) { const today = new Date(y, now.getMonth(), now.getDate()); if (d < today) d = new Date(y + 1, contact.birth_month - 1, contact.birth_day!, 9, 0); }
      setWhen(d > now ? d : addMinutes(now, 10));
    }
  }, [contact]);
  useEffect(() => {
    if (!editingMessage) return;
    setText(editingMessage.content); setVariations([editingMessage.content]);
    if (editingMessage.contact_id) setCid(editingMessage.contact_id);
    if (editingMessage.tone) setTone(editingMessage.tone);
    setLanguage(editingMessage.language); setChannel(editingMessage.channel);
  }, [editingMessage?.id]);
  useEffect(() => () => abort.current?.abort(), []);

  const baseParams = (): WishParams => ({
    contact_id: contact && !contact._pending ? contact.id : undefined,
    recipient_name: recipient.trim() || contact?.name || "",
    relationship, personality: personality.trim() || undefined,
    interests: interests.split(",").map((s) => s.trim()).filter(Boolean),
    memories: memories.trim() || undefined, language: languageLabel(language), tone, length, occasion,
    instructions: instructions.trim() || undefined,
  });

  const run = async (kind: "generate" | "rewrite" | "translate", overrides: Partial<WishParams> = {}) => {
    const p = { ...baseParams(), ...overrides };
    if (!p.recipient_name) { setError(new ApiError("validation", "Choose a contact or enter who the message is for.")); return; }
    abort.current?.abort();
    const ctrl = new AbortController(); abort.current = ctrl;
    setLoading(kind); setError(null);
    try {
      const res = await generateWish({ ...p, action: kind, variations: kind === "translate" ? 1 : 3 }, ctrl.signal);
      setVariations(res.variations); setSelected(0); setText(res.variations[0]); setRemaining(res.remaining_today);
    } catch (e) {
      const err = toApiError(e);
      if (err.message !== "Cancelled") setError(err);
    } finally { if (abort.current === ctrl) setLoading(null); }
  };

  const save = async (mode: "draft" | "schedule") => {
    const content = text.trim();
    if (!content) { toast.error("Write or generate a message first."); return; }
    if (mode === "schedule") {
      const need = CHANNELS.find((c) => c.id === channel)?.needs;
      if (need === "email" && !contact?.email) { toast.error(`${contact?.name ?? "This contact"} has no email address.`); return; }
      if (need === "phone" && !contact?.phone) { toast.error(`${contact?.name ?? "This contact"} has no phone number.`); return; }
      if (when.getTime() < Date.now() - 60_000) { toast.error("Pick a time in the future."); return; }
    }
    setSaving(true);
    try {
      if (editingMessage) {
        await updateMessage(editingMessage.id, mode === "draft"
          ? { content, tone, channel }
          : { content, tone, channel, status: "scheduled", scheduled_for: when.toISOString() });
        toast.success(mode === "draft" ? "Message updated" : "Message scheduled");
        qc.invalidateQueries({ queryKey: ["messages"] }); qc.invalidateQueries({ queryKey: ["message", editingMessage.id] });
        router.back();
        return;
      }
      const { message, queued } = await createMessage({
        contact_id: contact && !contact._pending ? contact.id : null, content, tone, length, language, channel,
        occasion, ai_generated: variations.length > 0,
        status: mode === "draft" ? "draft" : "scheduled", scheduled_for: mode === "draft" ? null : when.toISOString(),
      });
      qc.invalidateQueries({ queryKey: ["messages"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); qc.invalidateQueries({ queryKey: ["remind-messages"] });
      if (queued) { refreshOutboxCounts(requireUserId()); toast.info("Draft saved offline — it will sync when you're online"); router.back(); return; }
      toast.success(mode === "draft" ? "Draft saved" : `Scheduled via ${CHANNELS.find((c) => c.id === channel)?.label}`);
      router.replace(`/messages/${message.id}`);
    } catch (e) { toast.error(toApiError(e).message); } finally { setSaving(false); setScheduleOpen(false); }
  };

  const contactOptions = useMemo(() => [{ id: null as string | null, label: "Someone not in my contacts" },
    ...(contacts ?? []).map((c) => ({ id: c.id as string | null, label: c.name, sub: RELATIONSHIPS.find((r) => r.id === c.relationship)?.label }))], [contacts]);

  return (
    <Screen edges={[]} keyboard>
      {!isOnline && (
        <AppCard style={{ backgroundColor: colors.warningBg, borderColor: colors.warning, marginBottom: 12 }}>
          <T variant="small" style={{ color: colors.warning }}>AI writing needs a connection. You can still write a message yourself and save it as a draft.</T>
        </AppCard>
      )}
      {!editingMessage && (
        <>
          <SelectField label="Who is it for?" testID="compose-contact" value={cid} onChange={(v) => setCid(v)} options={contactOptions} searchable />
          {!contact && <AppInput label="Recipient name" value={recipient} onChangeText={setRecipient} placeholder="e.g. Priya" icon="person-outline" testID="compose-recipient" />}
          <T variant="small" color="text" style={styles.label}>Occasion</T>
          <ChipGroup options={OCCASIONS.map((o) => ({ id: o, label: o[0].toUpperCase() + o.slice(1) }))} value={occasion} onChange={setOccasion} />
          <T variant="small" color="text" style={styles.label}>Tone</T>
          <ChipGroup options={TONES} value={tone} onChange={setTone} />
          <T variant="small" color="text" style={styles.label}>Length</T>
          <SegmentedControl value={length} onChange={setLength} options={LENGTHS} />
          <View style={{ height: 12 }} />
          <SelectField label="Language" value={language} onChange={(v) => setLanguage(v)} searchable options={LANGUAGES.map((l) => ({ id: l.code, label: l.label }))} />
          <T variant="small" color="text" style={styles.label}>Relationship</T>
          <ChipGroup options={RELATIONSHIPS} value={relationship} onChange={setRelationship} />
          <AppInput label="Interests" value={interests} onChangeText={setInterests} placeholder="hiking, jazz, Formula 1" helper="Comma-separated" />
          <AppInput label="Personality" value={personality} onChangeText={setPersonality} placeholder="Funny, loves puns, a bit dramatic" />
          <AppInput label="Shared memories" value={memories} onChangeText={setMemories} multiline placeholder="Road trip to Manali, our terrible karaoke…" />
          <AppInput label="Anything else? (optional)" value={instructions} onChangeText={setInstructions} placeholder="Mention the new job; keep it under 3 lines" />
          <AppButton title={variations.length ? "Generate new ideas" : "Generate with AI"} icon="sparkles" onPress={() => run("generate")}
            loading={loading === "generate"} disabled={!isOnline || !!loading} testID="compose-generate" />
        </>
      )}

      {loading && (
        <View style={styles.loadingRow} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.primary} />
          <T variant="small" style={{ marginLeft: 8, flex: 1 }}>{loading === "translate" ? "Translating…" : loading === "rewrite" ? "Rewriting…" : "Writing personal wishes…"}</T>
          <Pressable onPress={() => { abort.current?.abort(); setLoading(null); }} accessibilityRole="button" hitSlop={10}>
            <T variant="small" style={{ color: colors.primary, fontWeight: "700" }}>Cancel</T>
          </Pressable>
        </View>
      )}

      {error && (
        <AppCard style={{ marginTop: 12, borderColor: colors.danger }}>
          <T variant="bodyStrong" style={{ color: colors.danger }}>
            {error.code === "quota_exceeded" ? "Daily AI limit reached" : error.code === "ai_not_configured" ? "AI isn't available right now" : "Couldn't write the message"}
          </T>
          <T variant="small" style={{ marginTop: 4 }}>{error.message}</T>
          {error.retryable && <AppButton title="Try again" size="sm" variant="secondary" style={{ marginTop: 10 }} onPress={() => run(loading ?? "generate")} fullWidth={false} />}
        </AppCard>
      )}

      {variations.length > 1 && (
        <>
          <SectionTitle title="Pick a variation" />
          {variations.map((v, i) => (
            <Pressable key={i} onPress={() => { setSelected(i); setText(v); }} accessibilityRole="radio" accessibilityState={{ checked: selected === i }}
              style={[styles.variation, { borderColor: selected === i ? colors.primary : colors.border, backgroundColor: colors.surface, borderRadius: radius.lg }]}
              testID={`variation-${i}`}>
              <T variant="body">{v}</T>
            </Pressable>
          ))}
        </>
      )}

      <SectionTitle title={variations.length || editingMessage ? "Your message" : "Or write it yourself"} />
      <TextInput value={text} onChangeText={setText} multiline placeholder="Your message…" placeholderTextColor={colors.textFaint}
        accessibilityLabel="Message text" testID="compose-editor"
        style={[styles.editor, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: radius.lg }]} />
      <T variant="caption" style={{ textAlign: "right", marginTop: 4 }}>{text.length}/4000{remaining != null ? ` · ${remaining} AI uses left today` : ""}</T>

      {!!text.trim() && (
        <View style={styles.toolbar}>
          {[
            { icon: "refresh", label: "Rewrite", onPress: () => run("rewrite", { source_text: text }), disabled: !isOnline || !!loading },
            { icon: "language", label: "Translate", onPress: () => setTranslateOpen(true), disabled: !isOnline || !!loading },
            { icon: "copy-outline", label: "Copy", onPress: () => copyText(text) },
            { icon: "share-social-outline", label: "Share", onPress: () => Share.share({ message: text }) },
          ].map((a) => (
            <Pressable key={a.label} onPress={a.onPress} disabled={a.disabled} accessibilityRole="button" accessibilityLabel={a.label}
              style={[styles.tool, { backgroundColor: colors.surfaceAlt, opacity: a.disabled ? 0.45 : 1 }]} testID={`compose-${a.label.toLowerCase()}`}>
              <Ionicons name={a.icon as any} size={18} color={colors.primary} />
              <T variant="caption" color="text" style={{ marginTop: 3, fontWeight: "700" }}>{a.label}</T>
            </Pressable>
          ))}
        </View>
      )}

      <View style={{ flexDirection: "row", gap: 10, marginTop: 18 }}>
        <AppButton title={editingMessage ? "Save" : "Save draft"} variant="secondary" icon="bookmark-outline" onPress={() => save("draft")} loading={saving && !scheduleOpen} style={{ flex: 1 }} disabled={!text.trim()} testID="compose-save" />
        <AppButton title="Schedule" icon="paper-plane-outline" onPress={() => setScheduleOpen(true)} style={{ flex: 1 }} disabled={!text.trim() || !isOnline} testID="compose-schedule" />
      </View>

      <BottomSheet visible={translateOpen} onClose={() => setTranslateOpen(false)} title="Translate to">
        <View style={{ paddingHorizontal: 16 }}>
          <ChipGroup options={LANGUAGES.map((l) => ({ id: l.code, label: l.label }))} value={language}
            onChange={(code: string) => { setLanguage(code); setTranslateOpen(false); run("translate", { source_text: text, language: languageLabel(code) }); }} />
        </View>
      </BottomSheet>

      <BottomSheet visible={scheduleOpen} onClose={() => setScheduleOpen(false)} title="Schedule delivery">
        <View style={{ paddingHorizontal: 16 }}>
          <T variant="small" color="text" style={styles.label}>Send via</T>
          <ChipGroup options={CHANNELS.map((c) => ({ id: c.id, label: c.label }))} value={channel} onChange={setChannel} />
          <T variant="caption" style={{ marginBottom: 10 }}>{CHANNELS.find((c) => c.id === channel)?.description}</T>
          <DateTimeField label="When" value={when} onChange={setWhen} minimumDate={new Date()} />
          <T variant="caption" style={{ marginBottom: 12 }}>Our server sends it at this time even if your phone is off. You'll be notified when the provider confirms it.</T>
          <AppButton title="Confirm schedule" icon="checkmark" onPress={() => save("schedule")} loading={saving} testID="compose-confirm-schedule" />
        </View>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontWeight: "700", marginBottom: 8, marginTop: 4 },
  loadingRow: { flexDirection: "row", alignItems: "center", marginTop: 14, minHeight: 40 },
  variation: { borderWidth: 2, padding: 14, marginBottom: 10 },
  editor: { minHeight: 150, borderWidth: 1.5, padding: 14, fontSize: 16, lineHeight: 23, textAlignVertical: "top" },
  toolbar: { flexDirection: "row", gap: 8, marginTop: 12 },
  tool: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 56, borderRadius: 12 },
});
