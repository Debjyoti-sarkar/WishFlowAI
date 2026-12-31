// Core UI primitives: text, buttons, inputs, cards, chips, badges, rows.
import React, { forwardRef, useState } from "react";
import {
  ActivityIndicator, Image, Pressable, StyleSheet, Switch, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { AVATAR_COLORS, useTheme, type Colors } from "@/theme";

export type IconName = React.ComponentProps<typeof Ionicons>["name"];

// ---------------- Text ----------------
type Variant = "display" | "h1" | "h2" | "h3" | "body" | "bodyStrong" | "small" | "caption";
export function T({ variant = "body", color, style, ...rest }: TextProps & { variant?: Variant; color?: keyof Colors }) {
  const { colors, type } = useTheme();
  const base: TextStyle = { ...type[variant], color: colors[color ?? (variant === "small" || variant === "caption" ? "textMuted" : "text")] as string };
  return <Text {...rest} style={[base, style]} maxFontSizeMultiplier={1.6} />;
}

// ---------------- Button ----------------
interface ButtonProps extends Omit<PressableProps, "style" | "children" | "onPress"> {
  onPress?: (...args: any[]) => unknown;
  title: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  icon?: IconName;
  loading?: boolean;
  size?: "md" | "sm";
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
}
export function AppButton({ title, variant = "primary", icon, loading, size = "md", disabled, style, fullWidth = true, onPress, ...rest }: ButtonProps) {
  const { colors, radius } = useTheme();
  const isDisabled = disabled || loading;
  const height = size === "sm" ? 40 : 52;
  const fg = variant === "primary" || variant === "danger" ? colors.onPrimary : variant === "secondary" ? colors.text : colors.primary;
  const content = (
    <View style={[styles.btnInner, { height, paddingHorizontal: size === "sm" ? 14 : 20 }]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon && <Ionicons name={icon} size={size === "sm" ? 16 : 19} color={fg} style={{ marginRight: 8 }} />}
          <Text style={{ color: fg, fontSize: size === "sm" ? 14 : 16, fontWeight: "700" }} numberOfLines={1}>{title}</Text>
        </>
      )}
    </View>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress?.(); }}
      android_ripple={{ color: "rgba(255,255,255,0.18)" }}
      style={({ pressed }) => [
        { borderRadius: radius.md, overflow: "hidden", opacity: isDisabled ? 0.55 : pressed ? 0.9 : 1, alignSelf: fullWidth ? "stretch" : "flex-start" },
        variant === "secondary" && { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
        variant === "danger" && { backgroundColor: colors.danger },
        style,
      ]}
      {...rest}
    >
      {variant === "primary"
        ? <LinearGradient colors={colors.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>{content}</LinearGradient>
        : content}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, color, badge, testID }: { icon: IconName; onPress: () => void; label: string; color?: string; badge?: number; testID?: string }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={8} testID={testID}
      android_ripple={{ color: colors.border, borderless: true, radius: 24 }} style={styles.iconBtn}>
      <Ionicons name={icon} size={24} color={color ?? colors.text} />
      {!!badge && badge > 0 && (
        <View style={[styles.badgeDot, { backgroundColor: colors.pink }]}>
          <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>{badge > 99 ? "99+" : badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

// ---------------- Input ----------------
interface InputProps extends TextInputProps { label?: string; error?: string; helper?: string; icon?: IconName }
export type TextInputRef = React.ComponentRef<typeof TextInput>;
export const AppInput = forwardRef<TextInputRef, InputProps>(function AppInput({ label, error, helper, icon, secureTextEntry, style, multiline, ...rest }, ref) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secureTextEntry);
  return (
    <View style={{ marginBottom: 14 }}>
      {label && <T variant="small" style={{ marginBottom: 6, fontWeight: "600" }} color="text">{label}</T>}
      <View style={[styles.inputWrap, {
        borderColor: error ? colors.danger : focused ? colors.primary : colors.border,
        backgroundColor: colors.surface, borderRadius: radius.md, minHeight: multiline ? 96 : 52,
        alignItems: multiline ? "flex-start" : "center",
      }]}>
        {icon && <Ionicons name={icon} size={18} color={colors.textFaint} style={{ marginRight: 8, marginTop: multiline ? 14 : 0 }} />}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.textFaint}
          secureTextEntry={hidden}
          multiline={multiline}
          onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
          accessibilityLabel={label ?? rest.placeholder}
          accessibilityHint={error}
          style={[{ flex: 1, color: colors.text, fontSize: 15, paddingVertical: multiline ? 12 : 0, textAlignVertical: multiline ? "top" : "center" }, style]}
          maxFontSizeMultiplier={1.5}
          {...rest}
        />
        {secureTextEntry && (
          <Pressable onPress={() => setHidden((h) => !h)} accessibilityRole="button" accessibilityLabel={hidden ? "Show password" : "Hide password"} hitSlop={10}>
            <Ionicons name={hidden ? "eye-outline" : "eye-off-outline"} size={20} color={colors.textFaint} />
          </Pressable>
        )}
      </View>
      {error ? <T variant="caption" style={{ color: colors.danger, marginTop: 5 }} accessibilityLiveRegion="polite">{error}</T>
        : helper ? <T variant="caption" style={{ marginTop: 5 }}>{helper}</T> : null}
    </View>
  );
});

// ---------------- Card ----------------
export function AppCard({ children, style, onPress, padded = true, accessibilityLabel }: {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; padded?: boolean; accessibilityLabel?: string;
}) {
  const { colors, radius, scheme } = useTheme();
  const cardStyle: ViewStyle = {
    backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border,
    padding: padded ? 16 : 0, overflow: "hidden",
    ...(scheme === "light" ? { shadowColor: "#2A1B5C", shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 } : {}),
  };
  if (!onPress) return <View style={[cardStyle, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel}
      android_ripple={{ color: colors.border }} style={({ pressed }) => [cardStyle, { opacity: pressed ? 0.92 : 1 }, style]}>
      {children}
    </Pressable>
  );
}

// ---------------- Avatar ----------------
export function Avatar({ name, color = "violet", size = 44, uri }: { name: string; color?: string; size?: number; uri?: string | null }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "?";
  const grad = AVATAR_COLORS[color] ?? AVATAR_COLORS.violet;
  if (uri) {
    return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityIgnoresInvertColors />;
  }
  return (
    <LinearGradient colors={grad} style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: "#fff", fontWeight: "800", fontSize: size * 0.38 }} accessibilityElementsHidden>{initials}</Text>
    </LinearGradient>
  );
}

// ---------------- Chips ----------------
export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: string }) {
  const { colors, radius } = useTheme();
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? "button" : "text"} accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      style={[styles.chip, { borderRadius: radius.pill, backgroundColor: selected ? colors.primary : colors.surfaceAlt, borderColor: selected ? colors.primary : colors.border }]}>
      {icon ? <Text style={{ marginRight: 4 }}>{icon}</Text> : null}
      <Text style={{ color: selected ? colors.onPrimary : colors.text, fontWeight: "600", fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

export function ChipGroup<V extends string | number>({ options, value, onChange, multi }: {
  options: { id: V; label: string; emoji?: string }[]; value: V | V[]; onChange: (v: any) => void; multi?: boolean;
}) {
  const isSel = (id: V) => (Array.isArray(value) ? value.includes(id) : value === id);
  return (
    <View style={styles.chipRow}>
      {options.map((o) => (
        <Chip key={String(o.id)} label={o.label} icon={o.emoji} selected={isSel(o.id)} onPress={() => {
          if (!multi) return onChange(o.id);
          const arr = value as V[];
          onChange(arr.includes(o.id) ? arr.filter((x) => x !== o.id) : [...arr, o.id]);
        }} />
      ))}
    </View>
  );
}

export function SegmentedControl<V extends string>({ options, value, onChange }: { options: { id: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  const { colors, radius } = useTheme();
  return (
    <View style={[styles.segment, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, borderColor: colors.border }]} accessibilityRole="tablist">
      {options.map((o) => {
        const sel = o.id === value;
        return (
          <Pressable key={o.id} onPress={() => onChange(o.id)} accessibilityRole="tab" accessibilityState={{ selected: sel }}
            style={[styles.segmentItem, { borderRadius: radius.sm, backgroundColor: sel ? colors.surface : "transparent" }]}>
            <Text style={{ color: sel ? colors.primary : colors.textMuted, fontWeight: "700", fontSize: 13 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Badge({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "info" | "warning" | "success" | "danger" }) {
  const { colors, radius } = useTheme();
  const map = { neutral: [colors.neutralBg, colors.textMuted], info: [colors.infoBg, colors.info], warning: [colors.warningBg, colors.warning],
    success: [colors.successBg, colors.success], danger: [colors.dangerBg, colors.danger] } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontSize: 11, fontWeight: "800", letterSpacing: 0.2 }}>{label.toUpperCase()}</Text>
    </View>
  );
}

// ---------------- Rows ----------------
export function ListRow({ icon, title, subtitle, onPress, right, danger, accessibilityHint }: {
  icon?: IconName; title: string; subtitle?: string; onPress?: () => void; right?: React.ReactNode; danger?: boolean; accessibilityHint?: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={title}
      accessibilityHint={accessibilityHint} android_ripple={{ color: colors.border }} style={styles.row}>
      {icon && (
        <View style={[styles.rowIcon, { backgroundColor: danger ? colors.dangerBg : colors.surfaceAlt }]}>
          <Ionicons name={icon} size={19} color={danger ? colors.danger : colors.primary} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <T variant="bodyStrong" style={danger ? { color: colors.danger } : undefined}>{title}</T>
        {subtitle ? <T variant="small" numberOfLines={2}>{subtitle}</T> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.textFaint} /> : null)}
    </Pressable>
  );
}

export function SwitchRow({ title, subtitle, value, onChange, disabled }: { title: string; subtitle?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <T variant="bodyStrong">{title}</T>
        {subtitle ? <T variant="small">{subtitle}</T> : null}
      </View>
      <Switch value={value} onValueChange={onChange} disabled={disabled} accessibilityLabel={title}
        trackColor={{ true: colors.primary, false: colors.border }} thumbColor="#fff" />
    </View>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.sectionTitle}>
      <T variant="h3">{title}</T>
      {action && onAction && (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={10}>
          <Text style={{ color: colors.primary, fontWeight: "700" }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export const Divider = () => {
  const { colors } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 16 }} />;
};

const styles = StyleSheet.create({
  btnInner: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  badgeDot: { position: "absolute", top: 4, right: 2, minWidth: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  inputWrap: { flexDirection: "row", borderWidth: 1.5, paddingHorizontal: 14 },
  chip: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, minHeight: 38, borderWidth: 1, marginRight: 8, marginBottom: 8 },
  chipRow: { flexDirection: "row", flexWrap: "wrap" },
  segment: { flexDirection: "row", padding: 4, borderWidth: 1 },
  segmentItem: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 38 },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, minHeight: 60, paddingVertical: 10, gap: 12 },
  rowIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  sectionTitle: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 22, marginBottom: 10 },
});
