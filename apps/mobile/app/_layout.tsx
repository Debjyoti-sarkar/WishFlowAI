import React, { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { Stack, SplashScreen, ThemeProvider, DarkTheme, DefaultTheme } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/hooks/queries";
import { useAuthBootstrap, useNetworkSync, usePushSetup } from "@/hooks/bootstrap";
import { useAuthStore } from "@/stores/auth-store";
import { usePrefsStore } from "@/stores/prefs-store";
import { useTheme } from "@/theme";
import { ToastHost } from "@/components/toast";
import { AnimatedSplash } from "@/components/animated-splash";
import { isConfigured } from "@/lib/env";
import { ErrorState } from "@/components";
import { View } from "react-native";

SplashScreen.preventAutoHideAsync().catch(() => {});

export { ErrorBoundary } from "expo-router";

function RootNavigator() {
  useAuthBootstrap();
  useNetworkSync();
  usePushSetup();
  const { colors, scheme } = useTheme();
  const session = useAuthStore((s) => s.session);
  const initialized = useAuthStore((s) => s.initialized);
  const recovering = useAuthStore((s) => s.recovering);
  const hydrated = usePrefsStore((s) => s.hydrated);
  const onboardingDone = usePrefsStore((s) => s.onboardingDone);
  const [splashGone, setSplashGone] = useState(false);
  const ready = initialized && hydrated;

  // Hide the native splash as soon as the session/prefs are restored (the animated overlay then fades out).
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);

  const navTheme = scheme === "dark"
    ? { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.bg, card: colors.surface, primary: colors.primary, text: colors.text, border: colors.border } }
    : { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.bg, card: colors.surface, primary: colors.primary, text: colors.text, border: colors.border } };

  if (!isConfigured) {
    return <View style={{ flex: 1, justifyContent: "center", backgroundColor: colors.bg }} onLayout={() => SplashScreen.hideAsync()}>
      <ErrorState error={new Error("This build is missing its server configuration (EXPO_PUBLIC_SUPABASE_URL / ANON_KEY).")} />
    </View>;
  }

  return (
    <ThemeProvider value={navTheme}>
      <View style={{ flex: 1 }}>
        <StatusBar style={scheme === "dark" ? "light" : "dark"} />
        {ready && (
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: "slide_from_right" }}>
            <Stack.Screen name="index" />
            <Stack.Protected guard={!onboardingDone && !session} redirectTo="/">
              <Stack.Screen name="onboarding" />
            </Stack.Protected>
            <Stack.Protected guard={!session && onboardingDone} redirectTo="/">
              <Stack.Screen name="(auth)" />
            </Stack.Protected>
            <Stack.Protected guard={!!session && !recovering} redirectTo="/">
              <Stack.Screen name="(app)" />
            </Stack.Protected>
            <Stack.Protected guard={!!session && recovering}>
              <Stack.Screen name="reset-password" />
            </Stack.Protected>
            <Stack.Screen name="auth-callback" />
          </Stack>
        )}
        <ToastHost />
        {!splashGone && <AnimatedSplash ready={ready} onDone={() => setSplashGone(true)} />}
      </View>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <RootNavigator />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
