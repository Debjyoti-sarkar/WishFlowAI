// Screen containers and loading / empty / error / offline states.
import React, { useEffect, useRef } from "react";
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View, type ScrollViewProps } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/theme";
import { useNetworkStore } from "@/stores/network-store";
import { AppButton, T, type IconName } from "./ui";

export function Screen({ children, scroll = true, refreshing, onRefresh, edges = ["top"], padded = true, contentStyle, keyboard = false, ...rest }: {
  children: React.ReactNode; scroll?: boolean; refreshing?: boolean; onRefresh?: () => void; edges?: ("top" | "bottom")[];
  padded?: boolean; contentStyle?: ScrollViewProps["contentContainerStyle"]; keyboard?: boolean;
} & Omit<ScrollViewProps, "contentContainerStyle">) {
  const { colors } = useTheme();
  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[{ padding: padded ? 16 : 0, paddingBottom: 40 }, contentStyle]}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} /> : undefined}
      {...rest}
    >
      {children}
    </ScrollView>
  ) : <View style={{ flex: 1, padding: padded ? 16 : 0 }}>{children}</View>;
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: colors.bg }}>
      <OfflineBanner />
      {keyboard ? <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>{body}</KeyboardAvoidingView> : body}
    </SafeAreaView>
  );
}

export function OfflineBanner() {
  const { colors } = useTheme();
  const isOnline = useNetworkStore((s) => s.isOnline);
  const pending = useNetworkStore((s) => s.pendingChanges);
  if (isOnline) return null;
  return (
    <View style={[styles.banner, { backgroundColor: colors.warningBg }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Ionicons name="cloud-offline-outline" size={16} color={colors.warning} />
      <T variant="caption" style={{ color: colors.warning, marginLeft: 6, flex: 1 }}>
        Offline — showing saved data{pending ? ` · ${pending} change${pending > 1 ? "s" : ""} waiting to sync` : ""}
      </T>
    </View>
  );
}

export function Skeleton({ height = 16, width = "100%", radius = 8, style }: { height?: number; width?: number | `${number}%`; radius?: number; style?: object }) {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={[{ height, width, borderRadius: radius, backgroundColor: colors.skeleton, opacity }, style]} />;
}

export function LoadingView({ rows = 4, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <View accessibilityLabel={label} accessibilityRole="progressbar" style={{ gap: 12 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Skeleton width={44} height={44} radius={22} />
          <View style={{ flex: 1, gap: 8 }}><Skeleton width="60%" /><Skeleton width="35%" height={12} /></View>
        </View>
      ))}
    </View>
  );
}

export function EmptyState({ icon = "sparkles-outline", title, message, actionLabel, onAction }: {
  icon?: IconName; title: string; message?: string; actionLabel?: string; onAction?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.center}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceAlt }]}><Ionicons name={icon} size={30} color={colors.primary} /></View>
      <T variant="h3" style={{ textAlign: "center", marginTop: 14 }}>{title}</T>
      {message && <T variant="small" style={{ textAlign: "center", marginTop: 6, maxWidth: 300 }}>{message}</T>}
      {actionLabel && onAction && <AppButton title={actionLabel} onPress={onAction} fullWidth={false} style={{ marginTop: 18 }} size="sm" icon="add" />}
    </View>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { colors } = useTheme();
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return (
    <View style={styles.center} accessibilityRole="alert">
      <View style={[styles.emptyIcon, { backgroundColor: colors.dangerBg }]}><Ionicons name="alert-circle-outline" size={30} color={colors.danger} /></View>
      <T variant="h3" style={{ textAlign: "center", marginTop: 14 }}>Couldn't load this</T>
      <T variant="small" style={{ textAlign: "center", marginTop: 6, maxWidth: 300 }}>{message}</T>
      {onRetry && <AppButton title="Try again" variant="secondary" onPress={onRetry} fullWidth={false} size="sm" icon="refresh" style={{ marginTop: 18 }} />}
    </View>
  );
}

export function ConfirmationModal({ visible, title, message, confirmLabel = "Confirm", destructive, loading, onConfirm, onCancel, children, confirmDisabled }: {
  visible: boolean; title: string; message: string; confirmLabel?: string; destructive?: boolean; loading?: boolean;
  onConfirm: () => void; onCancel: () => void; children?: React.ReactNode; confirmDisabled?: boolean;
}) {
  const { colors, radius } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <Pressable style={[styles.overlay, { backgroundColor: colors.overlay }]} onPress={onCancel} accessibilityLabel="Close dialog">
        <Pressable style={[styles.dialog, { backgroundColor: colors.surface, borderRadius: radius.xl }]} onPress={() => {}} accessibilityViewIsModal>
          <T variant="h2">{title}</T>
          <T variant="body" color="textMuted" style={{ marginTop: 8 }}>{message}</T>
          {children ? <View style={{ marginTop: 14 }}>{children}</View> : null}
          <View style={{ flexDirection: "row", gap: 10, marginTop: children ? 8 : 22 }}>
            <AppButton title="Cancel" variant="secondary" onPress={onCancel} style={{ flex: 1 }} disabled={loading} testID="confirm-cancel" />
            <AppButton title={confirmLabel} variant={destructive ? "danger" : "primary"} onPress={onConfirm} loading={loading} disabled={confirmDisabled} style={{ flex: 1 }} testID="confirm-ok" />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function BottomSheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const { colors, radius } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={[styles.sheetOverlay, { backgroundColor: colors.overlay }]} onPress={onClose} accessibilityLabel="Close">
        <Pressable onPress={() => {}} style={[styles.sheet, { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingBottom: insets.bottom + 12 }]}>
          <View style={[styles.grabber, { backgroundColor: colors.border }]} />
          <T variant="h2" style={{ paddingHorizontal: 16, marginBottom: 8 }}>{title}</T>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 8 },
  center: { alignItems: "center", justifyContent: "center", paddingVertical: 48, paddingHorizontal: 24 },
  emptyIcon: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center" },
  overlay: { flex: 1, justifyContent: "center", padding: 24 },
  dialog: { padding: 22 },
  sheetOverlay: { flex: 1, justifyContent: "flex-end" },
  sheet: { maxHeight: "85%", paddingTop: 8 },
  grabber: { width: 40, height: 5, borderRadius: 3, alignSelf: "center", marginBottom: 12 },
});
