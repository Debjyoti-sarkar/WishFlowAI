// Deep-link target for email verification, OAuth and password recovery: wishflowai://auth-callback?code=...
import React, { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { AppButton, T } from "@/components";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/auth-store";
import { useTheme } from "@/theme";

export default function AuthCallback() {
  const params = useLocalSearchParams<{ code?: string; type?: string; error_description?: string }>();
  const { colors } = useTheme();
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (params.error_description) { setMessage(String(params.error_description)); return; }
      if (!params.code) { router.replace("/"); return; }
      const recovery = params.type === "recovery";
      if (recovery) useAuthStore.getState().setRecovering(true);
      const { error } = await supabase.auth.exchangeCodeForSession(String(params.code));
      if (error) {
        useAuthStore.getState().setRecovering(false);
        // The link was verified by Supabase but opened on a different device/app install than the one that requested it.
        setMessage(recovery ? "This reset link has expired or was opened on another device. Request a new one."
          : "Your email is verified. Please sign in to continue.");
        return;
      }
      router.replace(recovery ? "/reset-password" : "/");
    })();
  }, [params.code, params.type, params.error_description]);

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: colors.bg }}>
      {message ? (
        <>
          <T variant="h2" style={{ textAlign: "center", marginBottom: 16 }}>{message}</T>
          <AppButton title="Go to sign in" onPress={() => router.replace("/sign-in")} />
        </>
      ) : (
        <><ActivityIndicator color={colors.primary} size="large" /><T variant="small" style={{ marginTop: 12 }}>Signing you in…</T></>
      )}
    </View>
  );
}
