import React from "react";
import { Platform } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import * as Device from "expo-device";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { supportSchema, type SupportForm } from "@wishflow/shared";
import { AppButton, ChipGroup, Screen, T } from "@/components";
import { FormInput } from "@/components/form";
import { submitSupport } from "@/lib/api/profile";
import { toApiError } from "@/lib/api/errors";
import { env } from "@/lib/env";
import { toast } from "@/stores/toast-store";

export default function ContactSupport() {
  const { kind } = useLocalSearchParams<{ kind?: SupportForm["kind"] }>();
  const { control, handleSubmit, formState: { isSubmitting } } = useForm<SupportForm>({
    resolver: zodResolver(supportSchema), defaultValues: { kind: kind ?? "question", subject: "", body: "" },
  });
  const onSubmit = handleSubmit(async (v) => {
    try {
      await submitSupport({ ...v, app_version: env.appVersion, device_info: `${Device.manufacturer ?? ""} ${Device.modelName ?? ""} · ${Platform.OS} ${Device.osVersion ?? ""}`.trim() });
      toast.success("Thanks! We'll get back to you by email.");
      router.back();
    } catch (e) { toast.error(toApiError(e).message); }
  });
  return (
    <Screen edges={[]} keyboard>
      <Stack.Screen options={{ title: kind === "bug" ? "Report a problem" : "Contact support" }} />
      <T variant="small" color="text" style={{ fontWeight: "700", marginBottom: 8 }}>Topic</T>
      <Controller control={control} name="kind" render={({ field }) => (
        <ChipGroup value={field.value} onChange={field.onChange} options={[
          { id: "question", label: "Question" }, { id: "bug", label: "Bug" }, { id: "feedback", label: "Feedback" }, { id: "privacy", label: "Privacy" },
        ]} />
      )} />
      <FormInput control={control} name="subject" label="Subject" maxLength={140} testID="support-subject" />
      <FormInput control={control} name="body" label={kind === "bug" ? "What happened? What did you expect?" : "How can we help?"} multiline maxLength={5000} testID="support-body" />
      <T variant="caption" style={{ marginBottom: 12 }}>We'll attach your app version and device model to help us investigate. We reply to your account email.</T>
      <AppButton title="Send" icon="send" onPress={onSubmit} loading={isSubmitting} />
    </Screen>
  );
}
