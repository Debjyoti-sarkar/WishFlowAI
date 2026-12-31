import React, { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Ionicons } from "@expo/vector-icons";
import {
  CHANNELS, contactFormSchema, findDuplicates, LANGUAGES, MONTH_NAMES, REMINDER_OPTIONS, RELATIONSHIPS, TIMEZONES,
  daysInMonth, type Contact, type ContactForm,
} from "@wishflow/shared";
import { useTheme } from "@/theme";
import { AppButton, AppInput, Chip, ChipGroup, SectionTitle, T } from "./ui";
import { SelectField } from "./pickers";
import { FormInput } from "./form";

export function contactToForm(c?: Partial<Contact>): ContactForm {
  return {
    name: c?.name ?? "", email: c?.email ?? "", phone: c?.phone ?? "",
    birth_month: c?.birth_month ?? null, birth_day: c?.birth_day ?? null, birth_year: c?.birth_year ?? null,
    relationship: c?.relationship ?? "friend", interests: c?.interests ?? [], personality: c?.personality ?? "",
    memories: c?.memories ?? "", language: c?.language ?? "en", notes: c?.notes ?? "",
    preferred_channel: c?.preferred_channel ?? "in_app", timezone: c?.timezone ?? null, reminder_days: c?.reminder_days ?? [1, 0],
  };
}

export function ContactFormView({ initial, existing, excludeId, submitLabel, onSubmit }: {
  initial: ContactForm; existing: Pick<Contact, "id" | "name" | "email" | "phone">[]; excludeId?: string;
  submitLabel: string; onSubmit: (v: ContactForm) => Promise<void>;
}) {
  const { colors } = useTheme();
  const [interest, setInterest] = useState("");
  const [dupAck, setDupAck] = useState(false);
  const { control, handleSubmit, watch, setValue, formState: { isSubmitting, errors } } = useForm<ContactForm>({
    resolver: zodResolver(contactFormSchema), defaultValues: initial, mode: "onBlur",
  });
  const [name, email, phone, month, interests] = watch(["name", "email", "phone", "birth_month", "interests"]);
  const dups = useMemo(() => (name || email || phone) ? findDuplicates({ name, email, phone }, existing, excludeId) : [], [name, email, phone, existing, excludeId]);
  const maxDay = month ? daysInMonth(2000, month) : 31;

  const submit = handleSubmit(async (v) => {
    if (dups.length && !dupAck) { setDupAck(true); return; } // first tap shows warning; second confirms
    await onSubmit(v);
  });

  const addInterest = () => {
    const v = interest.trim();
    if (v && !interests.includes(v) && interests.length < 30) setValue("interests", [...interests, v]);
    setInterest("");
  };

  return (
    <View>
      <FormInput control={control} name="name" label="Name *" icon="person-outline" autoCapitalize="words" testID="contact-name" />
      <FormInput control={control} name="email" label="Email" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" testID="contact-email" />
      <FormInput control={control} name="phone" label="Phone (with country code)" icon="call-outline" keyboardType="phone-pad" placeholder="+91 98765 43210" testID="contact-phone" />

      {dups.length > 0 && (
        <View style={{ backgroundColor: colors.warningBg, borderRadius: 12, padding: 12, marginBottom: 14 }} accessibilityRole="alert" testID="duplicate-warning">
          <T variant="small" style={{ color: colors.warning, fontWeight: "700" }}>Possible duplicate</T>
          {dups.slice(0, 3).map((d) => (
            <T key={d.contact.id} variant="small" style={{ color: colors.warning }}>• {d.contact.name} (same {d.reason})</T>
          ))}
          {dupAck && <T variant="caption" style={{ color: colors.warning, marginTop: 4 }}>Tap "{submitLabel}" again to save anyway.</T>}
        </View>
      )}

      <SectionTitle title="Birthday" />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1.4 }}>
          <Controller control={control} name="birth_month" render={({ field }) => (
            <SelectField label="Month" testID="contact-month" value={field.value} placeholder="Month" onChange={(v) => field.onChange(v)}
              options={[{ id: null, label: "No birthday" }, ...MONTH_NAMES.map((m, i) => ({ id: i + 1, label: m }))]} />
          )} />
        </View>
        <View style={{ flex: 1 }}>
          <Controller control={control} name="birth_day" render={({ field }) => (
            <SelectField label="Day" testID="contact-day" value={field.value} placeholder="Day" onChange={(v) => field.onChange(v)} error={errors.birth_day?.message}
              options={[{ id: null, label: "—" }, ...Array.from({ length: maxDay }, (_, i) => ({ id: i + 1, label: String(i + 1) }))]} />
          )} />
        </View>
        <View style={{ flex: 1.1 }}>
          <Controller control={control} name="birth_year" render={({ field }) => (
            <AppInput label="Year" placeholder="Optional" keyboardType="number-pad" maxLength={4}
              value={field.value ? String(field.value) : ""} onChangeText={(t) => field.onChange(t ? Number(t.replace(/\D/g, "")) || null : null)}
              error={errors.birth_year ? "Invalid year" : undefined} />
          )} />
        </View>
      </View>
      {month === 2 && watch("birth_day") === 29 && <T variant="caption" style={{ marginTop: -6, marginBottom: 10 }}>Leap-day birthday: we'll celebrate on Feb 28 in non-leap years.</T>}
      <T variant="small" color="text" style={{ fontWeight: "600", marginBottom: 6 }}>Remind me</T>
      <Controller control={control} name="reminder_days" render={({ field }) => (
        <ChipGroup multi value={field.value} onChange={(v: number[]) => field.onChange(v.slice(0, 5))}
          options={REMINDER_OPTIONS.map((d) => ({ id: d, label: d === 0 ? "On the day" : d === 1 ? "1 day before" : `${d} days before` }))} />
      )} />

      <SectionTitle title="About them" />
      <T variant="small" color="text" style={{ fontWeight: "600", marginBottom: 6 }}>Relationship</T>
      <Controller control={control} name="relationship" render={({ field }) => (
        <ChipGroup options={RELATIONSHIPS} value={field.value} onChange={field.onChange} />
      )} />
      <T variant="small" color="text" style={{ fontWeight: "600", marginTop: 6, marginBottom: 6 }}>Interests</T>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {interests.map((i) => (
          <Pressable key={i} onPress={() => setValue("interests", interests.filter((x) => x !== i))} accessibilityRole="button" accessibilityLabel={`Remove interest ${i}`}>
            <Chip label={`${i}  ✕`} />
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
        <View style={{ flex: 1 }}><AppInput placeholder="e.g. hiking, jazz, cricket" value={interest} onChangeText={setInterest} onSubmitEditing={addInterest} returnKeyType="done" blurOnSubmit={false} /></View>
        <Pressable onPress={addInterest} accessibilityRole="button" accessibilityLabel="Add interest"
          style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="add" size={24} color={colors.primary} />
        </Pressable>
      </View>
      <FormInput control={control} name="personality" label="Personality" placeholder="Warm, sarcastic, loves puns…" multiline />
      <FormInput control={control} name="memories" label="Shared memories" placeholder="Our Goa trip in 2022, the cake disaster…" multiline helper="Used by AI to personalise wishes (you can turn this off in Privacy)." />
      <FormInput control={control} name="notes" label="Notes" multiline />

      <SectionTitle title="Messaging" />
      <T variant="small" color="text" style={{ fontWeight: "600", marginBottom: 6 }}>Preferred channel</T>
      <Controller control={control} name="preferred_channel" render={({ field }) => (
        <ChipGroup options={CHANNELS.map((c) => ({ id: c.id, label: c.label }))} value={field.value} onChange={field.onChange} />
      )} />
      <Controller control={control} name="language" render={({ field }) => (
        <SelectField label="Their language" value={field.value} onChange={field.onChange} searchable options={LANGUAGES.map((l) => ({ id: l.code, label: l.label }))} />
      )} />
      <Controller control={control} name="timezone" render={({ field }) => (
        <SelectField label="Their time zone (for send times)" value={field.value} onChange={field.onChange} searchable
          options={[{ id: null, label: "Same as mine" }, ...TIMEZONES.map((z) => ({ id: z, label: z.replace(/_/g, " ") }))]} />
      )} />
      {Object.keys(errors).length > 0 && <T variant="small" style={{ color: colors.danger, marginBottom: 10 }} accessibilityRole="alert">Please fix the highlighted fields.</T>}
      <AppButton title={submitLabel} onPress={submit} loading={isSubmitting} style={{ marginTop: 8 }} testID="contact-save" />
    </View>
  );
}
