import React, { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { Link, router } from "expo-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { signInSchema } from "@wishflow/shared";
import { AppButton, T, type TextInputRef } from "@/components";
import { AuthShell } from "@/components/auth-shell";
import { FormInput } from "@/components/form";
import { supabase } from "@/lib/supabase";
import { isGoogleEnabled, signInWithGoogle } from "@/lib/auth";
import { toApiError } from "@/lib/api/errors";
import { toast } from "@/stores/toast-store";
import { useTheme } from "@/theme";

type Form = z.infer<typeof signInSchema>;

export default function SignIn() {
  const { colors } = useTheme();
  const pwRef = useRef<TextInputRef>(null);
  const [googleOn, setGoogleOn] = useState<boolean | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { control, handleSubmit, formState: { isSubmitting }, getValues } = useForm<Form>({
    resolver: zodResolver(signInSchema), defaultValues: { email: "", password: "" },
  });
  useEffect(() => { isGoogleEnabled().then(setGoogleOn); }, []);

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setFormError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) return; // root layout swaps to the app when the session arrives
    if (/email not confirmed/i.test(error.message)) {
      router.push({ pathname: "/verify-email", params: { email } });
      return;
    }
    setFormError(/invalid login credentials/i.test(error.message) ? "Email or password is incorrect." : toApiError(error).message);
  });

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to keep every birthday covered.">
      <FormInput control={control} name="email" label="Email" icon="mail-outline" keyboardType="email-address" autoCapitalize="none"
        autoComplete="email" textContentType="emailAddress" returnKeyType="next" onSubmitEditing={() => pwRef.current?.focus()} testID="signin-email" />
      <FormInput control={control} name="password" label="Password" icon="lock-closed-outline" secureTextEntry autoComplete="password"
        ref={pwRef} returnKeyType="go" onSubmitEditing={() => onSubmit()} testID="signin-password" />
      {formError && <T variant="small" style={{ color: colors.danger, marginBottom: 12 }} accessibilityRole="alert" testID="signin-error">{formError}</T>}
      <Link href={{ pathname: "/forgot-password", params: { email: getValues("email") } }} asChild>
        <Pressable accessibilityRole="link" style={{ alignSelf: "flex-end", marginBottom: 18, minHeight: 32, justifyContent: "center" }}>
          <T variant="small" style={{ color: colors.primary, fontWeight: "700" }}>Forgot password?</T>
        </Pressable>
      </Link>
      <AppButton title="Sign in" onPress={onSubmit} loading={isSubmitting} testID="signin-submit" />
      <View style={{ flexDirection: "row", alignItems: "center", marginVertical: 18 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} /><T variant="caption" style={{ marginHorizontal: 10 }}>OR</T>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
      </View>
      <AppButton title="Continue with Google" variant="secondary" icon="logo-google" loading={googleBusy} disabled={googleOn === false}
        onPress={async () => {
          setGoogleBusy(true);
          try {
            const r = await signInWithGoogle();
            if (r === "error") toast.error("Google sign-in didn't complete. Please try again.");
          } catch (e) { toast.error(toApiError(e).message); } finally { setGoogleBusy(false); }
        }} />
      {googleOn === false && <T variant="caption" style={{ textAlign: "center", marginTop: 6 }}>Google sign-in isn't enabled on this server yet.</T>}
      <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 24 }}>
        <T variant="body" color="textMuted">New here? </T>
        <Link href="/sign-up" accessibilityRole="link"><T variant="bodyStrong" style={{ color: colors.primary }}>Create an account</T></Link>
      </View>
    </AuthShell>
  );
}
