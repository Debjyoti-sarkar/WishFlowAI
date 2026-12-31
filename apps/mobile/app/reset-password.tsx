import React, { useState } from "react";
import { router } from "expo-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordSchema } from "@wishflow/shared";
import { AppButton, T } from "@/components";
import { AuthShell } from "@/components/auth-shell";
import { FormInput } from "@/components/form";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/auth-store";
import { toast } from "@/stores/toast-store";
import { useTheme } from "@/theme";

export default function ResetPassword() {
  const { colors } = useTheme();
  const [err, setErr] = useState<string | null>(null);
  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(resetPasswordSchema), defaultValues: { password: "", confirmPassword: "" },
  });
  const onSubmit = handleSubmit(async ({ password }) => {
    setErr(null);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) { setErr(error.message); return; }
    useAuthStore.getState().setRecovering(false);
    toast.success("Password updated");
    router.replace("/");
  });
  return (
    <AuthShell title="Choose a new password" subtitle="Make it something you haven't used before.">
      <FormInput control={control} name="password" label="New password" icon="lock-closed-outline" secureTextEntry autoComplete="new-password" />
      <FormInput control={control} name="confirmPassword" label="Confirm new password" icon="lock-closed-outline" secureTextEntry autoComplete="new-password" />
      {err && <T variant="small" style={{ color: colors.danger, marginBottom: 12 }}>{err}</T>}
      <AppButton title="Update password" onPress={onSubmit} loading={isSubmitting} />
    </AuthShell>
  );
}
