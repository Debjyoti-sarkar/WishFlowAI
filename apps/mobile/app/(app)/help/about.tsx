import React from "react";
import { Image, View } from "react-native";
import { Stack } from "expo-router";
import * as Application from "expo-application";
import { AppCard, Screen, T } from "@/components";
import { env } from "@/lib/env";

export default function About() {
  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: "About" }} />
      <View style={{ alignItems: "center", marginVertical: 20 }}>
        <Image source={require("../../../assets/icon.png")} style={{ width: 96, height: 96, borderRadius: 24 }} accessibilityLabel="WishFlow AI" />
        <T variant="h1" style={{ marginTop: 12 }}>WishFlow AI</T>
        <T variant="small">AI birthday automation that cares</T>
      </View>
      <AppCard>
        <T variant="small" color="text">Version {Application.nativeApplicationVersion ?? env.appVersion} (build {Application.nativeBuildVersion ?? "dev"})</T>
        <T variant="small" color="text">Package {Application.applicationId ?? "com.wishflowai.app"}</T>
        <T variant="small" color="text">Channel {env.appVariant}</T>
      </AppCard>
      <T variant="caption" style={{ textAlign: "center", marginTop: 16 }}>© {new Date().getFullYear()} WishFlow AI. Built with React Native & Expo.</T>
    </Screen>
  );
}
