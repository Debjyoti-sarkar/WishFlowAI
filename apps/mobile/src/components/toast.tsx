import React, { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useToastStore, type ToastKind } from "@/stores/toast-store";
import { useTheme } from "@/theme";
import { T } from "./ui";

function ToastItem({ kind, message, onPress }: { kind: ToastKind; message: string; onPress: () => void }) {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start(); }, [opacity]);
  const tint = kind === "success" ? colors.success : kind === "error" ? colors.danger : colors.info;
  return (
    <Animated.View style={{ width: "92%", marginBottom: 8, opacity }}>
      <Pressable onPress={onPress} accessibilityRole="alert" accessibilityLiveRegion="assertive" testID="toast"
        style={[styles.toast, { backgroundColor: colors.surface, borderColor: colors.border, borderLeftColor: tint }]}>
        <Ionicons name={kind === "success" ? "checkmark-circle" : kind === "error" ? "alert-circle" : "information-circle"} size={20} color={tint} />
        <T variant="small" color="text" style={{ marginLeft: 10, flex: 1 }}>{message}</T>
      </Pressable>
    </Animated.View>
  );
}

export function ToastHost() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  const insets = useSafeAreaInsets();
  return (
    // Android draws by elevation: native-stack screens/headers are elevated, so the overlay must be too.
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.host, { paddingTop: insets.top + 8 }]}>
      {toasts.map((t) => <ToastItem key={t.id} kind={t.kind} message={t.message} onPress={() => dismiss(t.id)} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  host: { alignItems: "center", zIndex: 1000, elevation: 1000 },
  toast: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 12, borderWidth: 1, borderLeftWidth: 4, elevation: 6,
    shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
});
