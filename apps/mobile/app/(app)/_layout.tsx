import { Stack } from "expo-router";
import { useTheme } from "@/theme";
import { useLocalReminderFallback, useRealtime } from "@/hooks/live";

export const unstable_settings = { initialRouteName: "(tabs)" };

export default function AppLayout() {
  const { colors } = useTheme();
  useRealtime();
  useLocalReminderFallback();
  return (
    <Stack screenOptions={{
      headerStyle: { backgroundColor: colors.surface }, headerTintColor: colors.text, headerShadowVisible: false,
      headerTitleStyle: { fontWeight: "700" }, contentStyle: { backgroundColor: colors.bg }, animation: "slide_from_right",
    }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="contacts/new" options={{ title: "New contact", presentation: "modal" }} />
      <Stack.Screen name="contacts/[id]" options={{ title: "" }} />
      <Stack.Screen name="contacts/edit/[id]" options={{ title: "Edit contact" }} />
      <Stack.Screen name="contacts/import" options={{ title: "Import & export" }} />
      <Stack.Screen name="compose" options={{ title: "AI wish writer" }} />
      <Stack.Screen name="messages/[id]" options={{ title: "Message" }} />
      <Stack.Screen name="automations/index" options={{ title: "Automations" }} />
      <Stack.Screen name="automations/[id]" options={{ title: "Automation" }} />
      <Stack.Screen name="automations/history" options={{ title: "Automation history" }} />
      <Stack.Screen name="notifications" options={{ title: "Notifications" }} />
      <Stack.Screen name="settings/profile" options={{ title: "Profile" }} />
      <Stack.Screen name="settings/preferences" options={{ title: "Preferences" }} />
      <Stack.Screen name="settings/notifications" options={{ title: "Notification settings" }} />
      <Stack.Screen name="settings/automation" options={{ title: "Automation defaults" }} />
      <Stack.Screen name="settings/integrations" options={{ title: "Integrations" }} />
      <Stack.Screen name="settings/security" options={{ title: "Account security" }} />
      <Stack.Screen name="settings/privacy" options={{ title: "Privacy & data" }} />
      <Stack.Screen name="settings/sync" options={{ title: "Offline & sync" }} />
      <Stack.Screen name="help/index" options={{ title: "Help & FAQ" }} />
      <Stack.Screen name="help/contact" options={{ title: "Contact support" }} />
      <Stack.Screen name="help/about" options={{ title: "About" }} />
      <Stack.Screen name="help/privacy" options={{ title: "Privacy policy" }} />
      <Stack.Screen name="help/terms" options={{ title: "Terms & conditions" }} />
    </Stack>
  );
}
