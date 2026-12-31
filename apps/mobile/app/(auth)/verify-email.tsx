import React, { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AppButton, T } from "@/components";
import { AuthShell } from "@/components/auth-shell";
import { supabase } from "@/lib/supabase";
import { authRedirect } from "@/lib/auth";
import { toast } from "@/stores/toast-store";
import { useTheme } from "@/theme";

export default function VerifyEmail() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  return (
    <AuthShell title="Check your inbox" subtitle={`We sent a verification link to ${email ?? "your email"}. Open it on this phone to finish signing up.`}>
      <View style={{ alignItems: "center", marginBottom: 24 }}><Ionicons name="mail-unread-outline" size={64} color={colors.primary} /></View>
      <AppButton title={cooldown ? "Email sent — check spam too" : "Resend verification email"} variant="secondary" loading={busy} disabled={!email || cooldown}
        onPress={async () => {
          setBusy(true);
          const { error } = await supabase.auth.resend({ type: "signup", email: String(email), options: { emailRedirectTo: authRedirect() } });
          setBusy(false);
          if (error) toast.error(error.message); else { toast.success("Verification email sent"); setCooldown(true); setTimeout(() => setCooldown(false), 60_000); }
        }} />
      <AppButton title="Back to sign in" variant="ghost" onPress={() => router.replace("/sign-in")} style={{ marginTop: 8 }} />
    </AuthShell>
  );
}
