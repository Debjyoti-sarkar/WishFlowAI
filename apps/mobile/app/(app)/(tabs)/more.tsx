import React, { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { AppCard, AppHeader, Avatar, ConfirmationModal, Divider, ListRow, Screen, SectionTitle, T } from "@/components";
import { useProfile } from "@/hooks/queries";
import { signOut } from "@/lib/session";
import { useAuthStore } from "@/stores/auth-store";
import { useNetworkStore } from "@/stores/network-store";
import { env } from "@/lib/env";

export default function More() {
  const { data: profile } = useProfile();
  const email = useAuthStore((s) => s.session?.user.email);
  const pending = useNetworkStore((s) => s.pendingChanges);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Screen>
      <AppHeader title="More" />
      <AppCard onPress={() => router.push("/settings/profile")} accessibilityLabel="Edit profile">
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Avatar name={profile?.full_name || email || "?"} uri={profile?.avatar_url} size={56} />
          <View style={{ marginLeft: 14, flex: 1 }}>
            <T variant="h3">{profile?.full_name || "Your profile"}</T>
            <T variant="small">{email}</T>
          </View>
        </View>
      </AppCard>

      <SectionTitle title="Automation" />
      <AppCard padded={false}>
        <ListRow icon="flash-outline" title="Automation center" subtitle="Rules that write & send wishes" onPress={() => router.push("/automations")} />
        <Divider />
        <ListRow icon="time-outline" title="Automation history" onPress={() => router.push("/automations/history")} />
        <Divider />
        <ListRow icon="notifications-outline" title="Notification center" onPress={() => router.push("/notifications")} />
      </AppCard>

      <SectionTitle title="Settings" />
      <AppCard padded={false}>
        <ListRow icon="options-outline" title="Preferences" subtitle="Theme, language, time zone" onPress={() => router.push("/settings/preferences")} />
        <Divider />
        <ListRow icon="notifications-circle-outline" title="Notifications" onPress={() => router.push("/settings/notifications")} />
        <Divider />
        <ListRow icon="color-wand-outline" title="Automation defaults" onPress={() => router.push("/settings/automation")} />
        <Divider />
        <ListRow icon="link-outline" title="Connected integrations" onPress={() => router.push("/settings/integrations")} />
        <Divider />
        <ListRow icon="shield-checkmark-outline" title="Account security" onPress={() => router.push("/settings/security")} />
        <Divider />
        <ListRow icon="lock-closed-outline" title="Privacy & data" onPress={() => router.push("/settings/privacy")} />
        <Divider />
        <ListRow icon="sync-outline" title="Offline & sync" subtitle={pending ? `${pending} change${pending > 1 ? "s" : ""} waiting` : "All changes synced"} onPress={() => router.push("/settings/sync")} />
      </AppCard>

      <SectionTitle title="Support" />
      <AppCard padded={false}>
        <ListRow icon="help-circle-outline" title="Help & FAQ" onPress={() => router.push("/help")} />
        <Divider />
        <ListRow icon="chatbox-ellipses-outline" title="Contact support" onPress={() => router.push({ pathname: "/help/contact", params: { kind: "question" } })} />
        <Divider />
        <ListRow icon="bug-outline" title="Report a problem" onPress={() => router.push({ pathname: "/help/contact", params: { kind: "bug" } })} />
        <Divider />
        <ListRow icon="information-circle-outline" title="About WishFlow AI" subtitle={`Version ${env.appVersion}`} onPress={() => router.push("/help/about")} />
      </AppCard>

      <AppCard padded={false} style={{ marginTop: 22 }}>
        <ListRow icon="log-out-outline" title="Sign out" danger onPress={() => setConfirm(true)} />
      </AppCard>
      <ConfirmationModal visible={confirm} title="Sign out?" confirmLabel="Sign out" destructive={pending > 0} loading={busy}
        message={pending > 0 ? `You have ${pending} offline change${pending > 1 ? "s" : ""} that haven't synced yet. Signing out will discard them.` : "You'll stop receiving notifications on this device."}
        onCancel={() => setConfirm(false)} onConfirm={async () => { setBusy(true); await signOut(); setBusy(false); setConfirm(false); }} />
    </Screen>
  );
}
