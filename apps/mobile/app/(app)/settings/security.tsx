import React, { useState } from "react";
import { Stack } from "expo-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { resetPasswordSchema } from "@wishflow/shared";
import { AppButton, AppCard, ConfirmationModal, ListRow, Screen, SectionTitle, T } from "@/components";
import { FormInput } from "@/components/form";
import { supabase } from "@/lib/supabase";
import { signOut } from "@/lib/session";
import { useAuthStore } from "@/stores/auth-store";
import { toast } from "@/stores/toast-store";

export default function Security() {
  const user = useAuthStore((s) => s.session?.user);
  const providers = (user?.identities ?? []).map((i) => i.provider);
  const hasPassword = providers.includes("email");
  const [confirmAll, setConfirmAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const { control, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(resetPasswordSchema), defaultValues: { password: "", confirmPassword: "" },
  });
  const onSubmit = handleSubmit(async ({ password }) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) toast.error(error.message); else { toast.success("Password changed"); reset(); }
  });
  return (
    <Screen edges={[]} keyboard>
      <Stack.Screen options={{ title: "Account security" }} />
      <SectionTitle title="Sign-in methods" />
      <AppCard padded={false}>
        <ListRow icon="mail-outline" title="Email & password" subtitle={hasPassword ? user?.email : "Not set up"} />
        <ListRow icon="logo-google" title="Google" subtitle={providers.includes("google") ? "Connected" : "Not connected"} />
      </AppCard>
      <SectionTitle title={hasPassword ? "Change password" : "Set a password"} />
      <FormInput control={control} name="password" label="New password" secureTextEntry autoComplete="new-password" icon="lock-closed-outline" />
      <FormInput control={control} name="confirmPassword" label="Confirm new password" secureTextEntry autoComplete="new-password" icon="lock-closed-outline" />
      <AppButton title="Update password" onPress={onSubmit} loading={isSubmitting} />
      <SectionTitle title="Sessions" />
      <AppCard>
        <T variant="small">Your session is stored encrypted in Android Keystore on this device. Signing out everywhere ends sessions on all your devices.</T>
        <AppButton title="Sign out of all devices" variant="secondary" style={{ marginTop: 12 }} onPress={() => setConfirmAll(true)} />
      </AppCard>
      <ConfirmationModal visible={confirmAll} title="Sign out everywhere?" confirmLabel="Sign out all" destructive loading={busy}
        message="You'll need to sign in again on every device." onCancel={() => setConfirmAll(false)}
        onConfirm={async () => {
          setBusy(true);
          await supabase.auth.signOut({ scope: "others" }).catch(() => {});
          await signOut();
          setBusy(false);
        }} />
    </Screen>
  );
}
