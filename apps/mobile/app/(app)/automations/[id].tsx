import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { automationFormSchema, CHANNELS, LANGUAGES, LENGTHS, RELATIONSHIPS, TONES, type AutomationForm } from "@wishflow/shared";
import {
  AppButton, AppCard, Badge, ChipGroup, ConfirmationModal, ErrorState, LoadingView, Screen, SectionTitle, SegmentedControl, SelectField, SwitchRow, T,
} from "@/components";
import { FormInput } from "@/components/form";
import { qk, useContacts, useProfile, useRuns } from "@/hooks/queries";
import { createAutomation, deleteAutomation, getAutomation, updateAutomation } from "@/lib/api/automations";
import { toApiError } from "@/lib/api/errors";
import { toast } from "@/stores/toast-store";
import { useTheme } from "@/theme";
import { format } from "date-fns";

const DAYS_BEFORE = [0, 1, 2, 3, 7].map((d) => ({ id: d, label: d === 0 ? "On the day" : `${d} day${d > 1 ? "s" : ""} before` }));

export default function AutomationEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === "new";
  const { colors } = useTheme();
  const qc = useQueryClient();
  const { data: contacts } = useContacts();
  const { data: profile } = useProfile();
  const existing = useQuery({ queryKey: ["automation", id], queryFn: () => getAutomation(id), enabled: !isNew });
  const runs = useRuns(isNew ? undefined : id);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [contactSearch, setContactSearch] = useState(false);

  const defaults: AutomationForm = useMemo(() => ({
    name: "Birthday wishes", enabled: true, all_contacts: true, contact_ids: [], relationships: [],
    channel: profile?.automation_prefs?.default_channel ?? "in_app", tone: profile?.automation_prefs?.default_tone ?? "heartfelt",
    length: "medium", language: null, template: "", days_before: 0,
    send_time: profile?.automation_prefs?.default_send_time ?? "09:00", require_approval: profile?.automation_prefs?.require_approval ?? true,
  }), [profile]);

  const { control, handleSubmit, reset, watch, setValue, formState: { isSubmitting, errors } } = useForm<AutomationForm>({
    resolver: zodResolver(automationFormSchema), defaultValues: defaults,
  });
  useEffect(() => {
    if (existing.data) reset({ ...existing.data, template: existing.data.template ?? "", send_time: existing.data.send_time.slice(0, 5) });
    else if (isNew) reset(defaults);
  }, [existing.data, isNew, defaults, reset]);

  const allContacts = watch("all_contacts");
  const selectedIds = watch("contact_ids");
  const channel = watch("channel");

  if (!isNew && existing.isLoading) return <Screen edges={[]}><LoadingView /></Screen>;
  if (!isNew && existing.error) return <Screen edges={[]}><ErrorState error={existing.error} onRetry={() => existing.refetch()} /></Screen>;

  const missingRecipients = (contacts ?? []).filter((c) => (allContacts || selectedIds.includes(c.id)) && c.birth_month &&
    ((channel === "email" && !c.email) || ((channel === "sms" || channel === "whatsapp") && !c.phone))).length;

  const onSubmit = handleSubmit(async (v) => {
    const payload = { ...v, template: v.template || null, contact_ids: v.all_contacts ? [] : v.contact_ids, relationships: v.all_contacts ? [] : v.relationships };
    try {
      if (isNew) await createAutomation(payload); else await updateAutomation(id, payload);
      qc.invalidateQueries({ queryKey: qk.automations }); qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(isNew ? "Automation created" : "Automation saved");
      router.back();
    } catch (e) { toast.error(toApiError(e).message); }
  });

  return (
    <Screen edges={[]} keyboard>
      <Stack.Screen options={{ title: isNew ? "New automation" : "Edit automation" }} />
      <FormInput control={control} name="name" label="Name" icon="flash-outline" testID="automation-name" />
      <Controller control={control} name="enabled" render={({ field }) => (
        <AppCard padded={false}><SwitchRow title="Enabled" subtitle="Paused automations don't draft or send anything" value={field.value} onChange={field.onChange} /></AppCard>
      )} />

      <SectionTitle title="Who" />
      <Controller control={control} name="all_contacts" render={({ field }) => (
        <SegmentedControl value={field.value ? "all" : "some"} onChange={(v) => field.onChange(v === "all")}
          options={[{ id: "all", label: "Everyone" }, { id: "some", label: "Choose" }]} />
      )} />
      {!allContacts && (
        <View style={{ marginTop: 12 }}>
          <T variant="small" color="text" style={{ fontWeight: "700", marginBottom: 6 }}>Relationships</T>
          <Controller control={control} name="relationships" render={({ field }) => <ChipGroup multi options={RELATIONSHIPS} value={field.value} onChange={field.onChange} />} />
          <T variant="small" color="text" style={{ fontWeight: "700", marginVertical: 6 }}>Specific contacts ({selectedIds.length})</T>
          <AppButton title={contactSearch ? "Hide contacts" : "Pick contacts"} variant="secondary" size="sm" onPress={() => setContactSearch((s) => !s)} />
          {contactSearch && (
            <View style={{ marginTop: 8 }}>
              <ChipGroup multi value={selectedIds} onChange={(v: string[]) => setValue("contact_ids", v, { shouldValidate: true })}
                options={(contacts ?? []).filter((c) => !c._pending).map((c) => ({ id: c.id, label: c.name }))} />
            </View>
          )}
          {errors.contact_ids && <T variant="caption" style={{ color: colors.danger }}>{errors.contact_ids.message}</T>}
        </View>
      )}

      <SectionTitle title="When" />
      <Controller control={control} name="days_before" render={({ field }) => <ChipGroup options={DAYS_BEFORE} value={field.value} onChange={field.onChange} />} />
      <FormInput control={control} name="send_time" label="Send time (recipient's local time, 24h)" placeholder="09:00" keyboardType="numbers-and-punctuation" maxLength={5} icon="time-outline" />

      <SectionTitle title="Message" />
      <T variant="small" color="text" style={{ fontWeight: "700", marginBottom: 6 }}>Channel</T>
      <Controller control={control} name="channel" render={({ field }) => (
        <ChipGroup options={CHANNELS.map((c) => ({ id: c.id, label: c.label }))} value={field.value} onChange={field.onChange} />
      )} />
      {missingRecipients > 0 && <T variant="caption" style={{ color: colors.warning, marginBottom: 8 }}>
        {missingRecipients} matching contact{missingRecipients > 1 ? "s are" : " is"} missing {channel === "email" ? "an email" : "a phone number"}; those sends will fail until you add it.
      </T>}
      <T variant="small" color="text" style={{ fontWeight: "700", marginBottom: 6 }}>Tone</T>
      <Controller control={control} name="tone" render={({ field }) => <ChipGroup options={TONES} value={field.value} onChange={field.onChange} />} />
      <Controller control={control} name="length" render={({ field }) => <SegmentedControl value={field.value} onChange={field.onChange} options={LENGTHS} />} />
      <View style={{ height: 12 }} />
      <Controller control={control} name="language" render={({ field }) => (
        <SelectField label="Language" value={field.value} onChange={field.onChange} searchable
          options={[{ id: null, label: "Each contact's language" }, ...LANGUAGES.map((l) => ({ id: l.code, label: l.label }))]} />
      )} />
      <FormInput control={control} name="template" label="Guidance for the AI (optional)" multiline
        placeholder="e.g. Always mention we should catch up soon; sign off with 'Cheers, Deb'" />
      <Controller control={control} name="require_approval" render={({ field }) => (
        <AppCard padded={false}><SwitchRow title="Ask me before sending" subtitle="You'll get a notification to review each wish" value={field.value} onChange={field.onChange} /></AppCard>
      )} />
      <AppButton title={isNew ? "Create automation" : "Save changes"} onPress={onSubmit} loading={isSubmitting} style={{ marginTop: 18 }} testID="automation-save" />

      {!isNew && (
        <>
          <SectionTitle title="Recent runs" action="All history" onAction={() => router.push("/automations/history")} />
          {(runs.data ?? []).slice(0, 5).map((r) => (
            <View key={r.id} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 8 }}>
              <Badge label={r.status} tone={r.status === "created" ? "success" : r.status === "failed" ? "danger" : "neutral"} />
              <T variant="small" style={{ marginLeft: 10, flex: 1 }}>{r.contact?.name ?? "Deleted contact"} · {format(new Date(r.created_at), "MMM d, h:mm a")}</T>
            </View>
          ))}
          {!runs.data?.length && <T variant="small" style={{ textAlign: "center", paddingVertical: 8 }}>Hasn't run yet.</T>}
          <AppButton title="Delete automation" variant="ghost" icon="trash-outline" onPress={() => setConfirmDelete(true)} style={{ marginTop: 16 }} />
          <ConfirmationModal visible={confirmDelete} destructive loading={deleting} title="Delete this automation?" confirmLabel="Delete"
            message="Messages it already created are kept." onCancel={() => setConfirmDelete(false)}
            onConfirm={async () => {
              setDeleting(true);
              try { await deleteAutomation(id); qc.invalidateQueries({ queryKey: qk.automations }); toast.success("Automation deleted"); router.back(); }
              catch (e) { toast.error(toApiError(e).message); } finally { setDeleting(false); setConfirmDelete(false); }
            }} />
        </>
      )}
    </Screen>
  );
}
