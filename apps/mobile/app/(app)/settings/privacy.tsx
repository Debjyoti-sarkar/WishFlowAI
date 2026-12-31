import React, { useState } from "react";
import { ActivityIndicator } from "react-native";
import { Stack, router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import type { Profile } from "@wishflow/shared";
import { AppButton, AppCard, AppInput, ConfirmationModal, ListRow, LoadingView, Screen, SectionTitle, SwitchRow, T, ErrorState } from "@/components";
import { qk, useProfile } from "@/hooks/queries";
import { deleteAccount, exportMyData, updateProfile } from "@/lib/api/profile";
import { signOut } from "@/lib/session";
import { toApiError } from "@/lib/api/errors";
import { toast } from "@/stores/toast-store";
import { useTheme } from "@/theme";

export default function Privacy() {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const { data, error, refetch } = useProfile();
  const [exporting, setExporting] = useState(false);
  const [del, setDel] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  if (!data) return <Screen edges={[]}>{error ? <ErrorState error={error} onRetry={refetch} /> : <LoadingView />}</Screen>;

  const doExport = async () => {
    setExporting(true);
    try {
      const json = await exportMyData();
      const file = new File(Paths.cache, `wishflow-export-${Date.now()}.json`);
      file.create();
      file.write(JSON.stringify(json, null, 2));
      await Sharing.shareAsync(file.uri, { mimeType: "application/json", dialogTitle: "Your WishFlow data" });
    } catch (e) { toast.error(toApiError(e).message); } finally { setExporting(false); }
  };

  return (
    <Screen edges={[]} keyboard>
      <Stack.Screen options={{ title: "Privacy & data" }} />
      <SectionTitle title="AI personalisation" />
      <AppCard padded={false}>
        <SwitchRow title="Use shared memories in AI wishes" subtitle="When off, only name, relationship, interests and personality are sent to the AI."
          value={data.privacy_prefs?.ai_use_notes !== false}
          onChange={async (v) => {
            const next = { ...data.privacy_prefs, ai_use_notes: v };
            qc.setQueryData<Profile>(qk.profile, (p) => (p ? { ...p, privacy_prefs: next } : p));
            try { await updateProfile({ privacy_prefs: next }); } catch (e) { toast.error(toApiError(e).message); }
          }} />
      </AppCard>
      <T variant="caption" style={{ marginTop: 8 }}>Wishes are written by Anthropic's Claude, called from our servers. A contact's details are sent only when you (or one of your automations) generate a wish for them.</T>

      <SectionTitle title="Your data" />
      <AppCard padded={false}>
        <ListRow icon="download-outline" title="Export my data" subtitle="Profile, contacts, messages and automations as JSON" onPress={exporting ? undefined : doExport}
          right={exporting ? <ActivityIndicator color={colors.primary} /> : undefined} />
        <ListRow icon="document-text-outline" title="Privacy policy" onPress={() => router.push("/help/privacy")} />
        <ListRow icon="reader-outline" title="Terms & conditions" onPress={() => router.push("/help/terms")} />
      </AppCard>

      <SectionTitle title="Danger zone" />
      <AppCard style={{ borderColor: colors.danger }}>
        <T variant="bodyStrong" style={{ color: colors.danger }}>Delete account</T>
        <T variant="small" style={{ marginTop: 4 }}>Permanently deletes your account, contacts, messages, automations and notification history. Scheduled messages will not be sent. This can't be undone.</T>
        <AppButton title="Delete my account" variant="danger" style={{ marginTop: 12 }} onPress={() => setDel(true)} />
      </AppCard>
      <ConfirmationModal visible={del} destructive loading={deleting} title="Delete your account?" confirmLabel="Delete forever"
        message="Type DELETE to confirm." confirmDisabled={typed !== "DELETE"}
        onCancel={() => { setDel(false); setTyped(""); }}
        onConfirm={async () => {
          setDeleting(true);
          try { await deleteAccount(); toast.success("Your account was deleted"); await signOut(); }
          catch (e) { toast.error(toApiError(e).message); } finally { setDeleting(false); setDel(false); }
        }}>
        <AppInput placeholder="DELETE" value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} accessibilityLabel="Type DELETE to confirm" testID="confirm-delete-input" />
      </ConfirmationModal>
    </Screen>
  );
}
