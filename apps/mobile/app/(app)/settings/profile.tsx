import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { Stack } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useQueryClient } from "@tanstack/react-query";
import { AppButton, AppInput, Avatar, ErrorState, LoadingView, Screen, T } from "@/components";
import { qk, useProfile } from "@/hooks/queries";
import { updateProfile, uploadAvatar } from "@/lib/api/profile";
import { toApiError } from "@/lib/api/errors";
import { useAuthStore } from "@/stores/auth-store";
import { toast } from "@/stores/toast-store";
import { useTheme } from "@/theme";

export default function ProfileSettings() {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const { data, isLoading, error, refetch } = useProfile();
  const email = useAuthStore((s) => s.session?.user.email);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  useEffect(() => { if (data) setName(data.full_name); }, [data?.full_name]);
  if (isLoading) return <Screen edges={[]}><LoadingView /></Screen>;
  if (!data) return <Screen edges={[]}><ErrorState error={error} onRetry={refetch} /></Screen>;

  const pickPhoto = async () => {
    // Android 13+ uses the system photo picker: no storage permission needed.
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (res.canceled) return;
    setUploading(true);
    try {
      await uploadAvatar(res.assets[0].uri, res.assets[0].mimeType ?? "image/jpeg");
      qc.invalidateQueries({ queryKey: qk.profile });
      toast.success("Photo updated");
    } catch (e) { toast.error(toApiError(e).message); } finally { setUploading(false); }
  };

  return (
    <Screen edges={[]} keyboard>
      <Stack.Screen options={{ title: "Profile" }} />
      <View style={{ alignItems: "center", marginBottom: 20 }}>
        <Pressable onPress={pickPhoto} accessibilityRole="button" accessibilityLabel="Change profile photo">
          <Avatar name={data.full_name || email || "?"} uri={data.avatar_url} size={96} />
        </Pressable>
        <AppButton title={uploading ? "Uploading…" : "Change photo"} variant="ghost" size="sm" fullWidth={false} onPress={pickPhoto} loading={uploading} />
      </View>
      <AppInput label="Full name" value={name} onChangeText={setName} icon="person-outline" maxLength={120} />
      <AppInput label="Email" value={email ?? ""} editable={false} icon="mail-outline" helper="Contact support to change your sign-in email." style={{ color: colors.textMuted }} />
      <AppButton title="Save" loading={saving} disabled={!name.trim() || name === data.full_name} onPress={async () => {
        setSaving(true);
        try { await updateProfile({ full_name: name.trim() }); qc.invalidateQueries({ queryKey: qk.profile }); toast.success("Profile saved"); }
        catch (e) { toast.error(toApiError(e).message); } finally { setSaving(false); }
      }} />
      <T variant="caption" style={{ textAlign: "center", marginTop: 16 }}>Member since {new Date(data.created_at).toLocaleDateString()}</T>
    </Screen>
  );
}
