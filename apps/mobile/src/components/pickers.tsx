import React, { useMemo, useState } from "react";
import { FlatList, Platform, Pressable, StyleSheet, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { format } from "date-fns";
import { useTheme } from "@/theme";
import { BottomSheet } from "./states";
import { AppInput, T } from "./ui";

/** Tappable field that opens a searchable bottom sheet list. */
export function SelectField<V extends string | number | null>({ label, value, options, onChange, placeholder = "Select", searchable, error, testID }: {
  label: string; value: V; options: { id: V; label: string; sub?: string }[]; onChange: (v: V) => void;
  placeholder?: string; searchable?: boolean; error?: string; testID?: string;
}) {
  const { colors, radius } = useTheme();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const filtered = useMemo(() => options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())), [options, q]);
  const current = options.find((o) => o.id === value);
  return (
    <View style={{ marginBottom: 14 }}>
      <T variant="small" color="text" style={{ marginBottom: 6, fontWeight: "600" }}>{label}</T>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label}: ${current?.label ?? placeholder}`} testID={testID}
        style={[styles.field, { borderColor: error ? colors.danger : colors.border, backgroundColor: colors.surface, borderRadius: radius.md }]}>
        <T variant="body" style={{ flex: 1, color: current ? colors.text : colors.textFaint }} numberOfLines={1}>{current?.label ?? placeholder}</T>
        <Ionicons name="chevron-down" size={18} color={colors.textFaint} />
      </Pressable>
      {error ? <T variant="caption" style={{ color: colors.danger, marginTop: 5 }}>{error}</T> : null}
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={label}>
        {searchable && <View style={{ paddingHorizontal: 16 }}><AppInput placeholder="Search" value={q} onChangeText={setQ} icon="search" autoFocus testID={testID ? `${testID}-search` : undefined} /></View>}
        <FlatList
          data={filtered}
          keyExtractor={(o) => String(o.id)}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={20}
          renderItem={({ item }) => (
            <Pressable onPress={() => { onChange(item.id); setOpen(false); setQ(""); }} android_ripple={{ color: colors.border }}
              accessibilityRole="button" accessibilityState={{ selected: item.id === value }} style={styles.option}
              testID={testID ? `${testID}-option-${item.id}` : undefined}>
              <View style={{ flex: 1 }}>
                <T variant="body">{item.label}</T>
                {item.sub ? <T variant="caption">{item.sub}</T> : null}
              </View>
              {item.id === value && <Ionicons name="checkmark" size={20} color={colors.primary} />}
            </Pressable>
          )}
        />
      </BottomSheet>
    </View>
  );
}

/** Native Android date + time picker (two-step on Android). */
export function DateTimeField({ label, value, onChange, minimumDate }: { label: string; value: Date; onChange: (d: Date) => void; minimumDate?: Date }) {
  const { colors, radius } = useTheme();
  const [mode, setMode] = useState<"date" | "time" | null>(null);
  return (
    <View style={{ marginBottom: 14 }}>
      <T variant="small" color="text" style={{ marginBottom: 6, fontWeight: "600" }}>{label}</T>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {(["date", "time"] as const).map((m) => (
          <Pressable key={m} onPress={() => setMode(m)} accessibilityRole="button" testID={`datetime-${m}`}
            accessibilityLabel={`${label} ${m}: ${m === "date" ? format(value, "PPP") : format(value, "p")}`}
            style={[styles.field, { flex: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: radius.md }]}>
            <Ionicons name={m === "date" ? "calendar-outline" : "time-outline"} size={18} color={colors.primary} style={{ marginRight: 8 }} />
            <T variant="body">{m === "date" ? format(value, "EEE, MMM d") : format(value, "h:mm a")}</T>
          </Pressable>
        ))}
      </View>
      {mode && (
        <DateTimePicker value={value} mode={mode} minimumDate={mode === "date" ? minimumDate : undefined}
          display={Platform.OS === "android" ? "default" : "spinner"}
          onChange={(e, d) => { setMode(null); if (e.type === "set" && d) onChange(d); }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: "row", alignItems: "center", borderWidth: 1.5, paddingHorizontal: 14, minHeight: 52 },
  option: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, minHeight: 52, paddingVertical: 10 },
});
