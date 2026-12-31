import React, { useState } from "react";
import { View } from "react-native";
import { Link, router } from "expo-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { signUpSchema } from "@wishflow/shared";
import { AppButton, T } from "@/components";
import { AuthShell } from "@/components/auth-shell";
import { FormInput } from "@/components/form";
import { supabase } from "@/lib/supabase";
import { authRedirect } from "@/lib/auth";
import { toApiError } from "@/lib/api/errors";
import { usePrefsStore } from "@/stores/prefs-store";
import { useTheme } from "@/theme";

type Form = z.infer<typeof signUpSchema>;

export default function SignUp() {
  const { colors } = useTheme();
  const { timezone, language } = usePrefsStore();
  const [formError, setFormError] = useState<string | null>(null);
  const { control, handleSubmit, formState: { isSubmitting } } = useForm<Form>({
    resolver: zodResolver(signUpSchema), defaultValues: { fullName: "", email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(async ({ fullName, email, password }) => {
    setFormError(null);
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: authRedirect(), data: { full_name: fullName, timezone: timezone ?? "UTC", language } },
    });
    if (error) {
      setFormError(/already registered|already exists/i.test(error.message)
        ? "An account with this email already exists. Try signing in or resetting your password."
        : toApiError(error).message);
      return;
    }
    // Supabase hides whether an email is taken (no identities returned) to prevent account enumeration.
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      setFormError("An account with this email already exists. Try signing in or resetting your password.");
      return;
    }
    if (!data.session) router.replace({ pathname: "/verify-email", params: { email } });
  });

  return (
    <AuthShell title="Create your account" subtitle="Start remembering birthdays the effortless way.">
      <FormInput control={control} name="fullName" label="Your name" icon="person-outline" autoComplete="name" textContentType="name" testID="signup-name" />
      <FormInput control={control} name="email" label="Email" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" autoComplete="email" testID="signup-email" />
      <FormInput control={control} name="password" label="Password" icon="lock-closed-outline" secureTextEntry autoComplete="new-password"
        helper="At least 8 characters, with a letter and a number" testID="signup-password" />
      <FormInput control={control} name="confirmPassword" label="Confirm password" icon="lock-closed-outline" secureTextEntry autoComplete="new-password" testID="signup-confirm" />
      {formError && <T variant="small" style={{ color: colors.danger, marginBottom: 12 }} accessibilityRole="alert" testID="signup-error">{formError}</T>}
      <AppButton title="Create account" onPress={onSubmit} loading={isSubmitting} testID="signup-submit" />
      <T variant="caption" style={{ textAlign: "center", marginTop: 12 }}>
        By continuing you agree to our Terms and Privacy Policy.
      </T>
      <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 20 }}>
        <T variant="body" color="textMuted">Already have an account? </T>
        <Link href="/sign-in" accessibilityRole="link"><T variant="bodyStrong" style={{ color: colors.primary }}>Sign in</T></Link>
      </View>
    </AuthShell>
  );
}
