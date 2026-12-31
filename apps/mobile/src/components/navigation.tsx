import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme";
import { T, IconButton, type IconName } from "./ui";

export function AppHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <T variant="h1" accessibilityRole="header" numberOfLines={1}>{title}</T>
        {subtitle ? <T variant="small" numberOfLines={1}>{subtitle}</T> : null}
      </View>
      <View style={{ flexDirection: "row" }}>{right}</View>
    </View>
  );
}

export { IconButton };

const ICONS: Record<string, [IconName, IconName]> = {
  home: ["home-outline", "home"], contacts: ["people-outline", "people"], calendar: ["calendar-outline", "calendar"],
  messages: ["chatbubbles-outline", "chatbubbles"], more: ["grid-outline", "grid"],
};

/** Custom bottom tab bar (used by the (tabs) layout). */
export function BottomNavigation({ state, descriptors, emitter, navigateToTab }: any) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { backgroundColor: colors.tabBar, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 8) }]} accessibilityRole="tablist">
      {state.routes.map((route: any, index: number) => {
        const focused = state.index === index;
        const { options } = descriptors[route.key];
        const label = options.title ?? route.name;
        const [off, on] = ICONS[route.name] ?? ["ellipse-outline", "ellipse"];
        const badge = options.tabBarBadge as number | undefined;
        return (
          <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={`${label}${badge ? `, ${badge} new` : ""}`}
            testID={`tab-${route.name}`}
            onPress={() => {
              const event = emitter?.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!focused && !event?.defaultPrevented) { Haptics.selectionAsync().catch(() => {}); navigateToTab(route.key); }
            }}
            style={styles.tab}>
            <View style={[styles.pill, focused && { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name={focused ? on : off} size={22} color={focused ? colors.primary : colors.textFaint} />
              {!!badge && <View style={[styles.badge, { backgroundColor: colors.pink }]}><T variant="caption" style={{ color: "#fff", fontSize: 10 }}>{badge}</T></View>}
            </View>
            <T variant="caption" style={{ color: focused ? colors.primary : colors.textFaint, fontWeight: focused ? "700" : "500" }}>{label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  bar: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 52 },
  pill: { paddingHorizontal: 16, paddingVertical: 4, borderRadius: 16 },
  badge: { position: "absolute", top: -2, right: 6, minWidth: 16, height: 16, borderRadius: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
});
