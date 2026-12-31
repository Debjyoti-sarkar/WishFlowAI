import React, { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { emailSchema } from "@wishflow/shared";
import { AppButton, T } from "@/components";
import { AuthShell } from "@/components/auth-shell";
import { FormInput } from "@/components/form";
import { supabase } from "@/lib/supabase";
import { authRedirect } from "@/lib/auth";
import { toApiError } from "@/lib/api/errors";
import { useTheme } from "@/theme";

const schema = z.object({ email: emailSchema });

export default function ForgotPassword() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const { colors } = useTheme();
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({ resolver: zodResolver(schema), defaultValues: { email: email ?? "" } });
  const onSubmit = handleSubmit(async ({ email }) => {
    setErr(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: authRedirect({ type: "recovery" }) });
    if (error) setErr(toApiError(error).message); else setSent(true);
  });
  return (
    <AuthShell title="Reset your password" subtitle="Enter your email and we'll send you a link to choose a new password.">
      {sent ? (
        <T variant="body" style={{ textAlign: "center", color: colors.success, marginBottom: 20 }} accessibilityRole="alert">
          If an account exists for that email, a reset link is on its way. Open it on this phone.
        </T>
      ) : (
        <>
          <FormInput control={control} name="email" label="Email" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
          {err && <T variant="small" style={{ color: colors.danger, marginBottom: 12 }}>{err}</T>}
          <AppButton title="Send reset link" onPress={onSubmit} loading={isSubmitting} />
        </>
      )}
      <AppButton title="Back to sign in" variant="ghost" onPress={() => router.replace("/sign-in")} style={{ marginTop: 8 }} />
    </AuthShell>
  );
}
