import React from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "@/theme";
import { T } from "./ui";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: "center" }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: "center", marginBottom: 20 }}>
            <Image source={require("../../assets/icon.png")} style={{ width: 72, height: 72, borderRadius: 18 }} accessibilityLabel="WishFlow AI" />
          </View>
          <T variant="h1" style={{ textAlign: "center" }} accessibilityRole="header">{title}</T>
          {subtitle && <T variant="body" color="textMuted" style={{ textAlign: "center", marginTop: 6, marginBottom: 24 }}>{subtitle}</T>}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
