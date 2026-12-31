// Birthday calendar with month / week / day views. Recurring annual birthdays; Feb 29 shows on Feb 28 in non-leap years.
import React, { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { addDays, birthdayFallsOn, compareDates, daysInMonth, MONTH_NAMES, type Contact, type LocalDate } from "@wishflow/shared";
import { useTheme } from "@/theme";
import { T } from "./ui";

export type CalendarMode = "month" | "week" | "day";
const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

const weekday = (d: LocalDate) => new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay();
export const startOfWeek = (d: LocalDate) => addDays(d, -weekday(d));

export function birthdaysOn(contacts: Contact[], date: LocalDate) {
  return contacts.filter((c) => c.birth_month && birthdayFallsOn({ month: c.birth_month, day: c.birth_day! }, date));
}

export function shiftAnchor(anchor: LocalDate, mode: CalendarMode, dir: 1 | -1): LocalDate {
  if (mode === "day") return addDays(anchor, dir);
  if (mode === "week") return addDays(anchor, 7 * dir);
  const m = anchor.month + dir;
  const year = anchor.year + (m < 1 ? -1 : m > 12 ? 1 : 0);
  const month = ((m + 11) % 12) + 1;
  return { year, month, day: Math.min(anchor.day, daysInMonth(year, month)) };
}

export function CalendarComponent({ mode, anchor, selected, today, contacts, onSelect, onNavigate }: {
  mode: CalendarMode; anchor: LocalDate; selected: LocalDate; today: LocalDate; contacts: Contact[];
  onSelect: (d: LocalDate) => void; onNavigate: (dir: 1 | -1) => void;
}) {
  const { colors, radius } = useTheme();

  const days: (LocalDate | null)[] = useMemo(() => {
    if (mode === "day") return [anchor];
    if (mode === "week") { const s = startOfWeek(anchor); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); }
    const first: LocalDate = { year: anchor.year, month: anchor.month, day: 1 };
    const lead = weekday(first);
    const n = daysInMonth(anchor.year, anchor.month);
    const cells: (LocalDate | null)[] = Array(lead).fill(null);
    for (let d = 1; d <= n; d++) cells.push({ year: anchor.year, month: anchor.month, day: d });
    while (cells.length % 7) cells.push(null);
    return cells;
  }, [mode, anchor]);

  const title = mode === "day"
    ? `${MONTH_NAMES[anchor.month - 1]} ${anchor.day}, ${anchor.year}`
    : mode === "week"
      ? (() => { const s = startOfWeek(anchor); const e = addDays(s, 6); return `${MONTH_NAMES[s.month - 1].slice(0, 3)} ${s.day} – ${MONTH_NAMES[e.month - 1].slice(0, 3)} ${e.day}`; })()
      : `${MONTH_NAMES[anchor.month - 1]} ${anchor.year}`;

  return (
    <View>
      <View style={styles.header}>
        <Pressable onPress={() => onNavigate(-1)} accessibilityRole="button" accessibilityLabel={`Previous ${mode}`} hitSlop={10} style={styles.nav}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <T variant="h3" accessibilityRole="header">{title}</T>
        <Pressable onPress={() => onNavigate(1)} accessibilityRole="button" accessibilityLabel={`Next ${mode}`} hitSlop={10} style={styles.nav}>
          <Ionicons name="chevron-forward" size={22} color={colors.text} />
        </Pressable>
      </View>
      {mode !== "day" && (
        <>
          <View style={styles.grid}>
            {WEEKDAYS.map((w, i) => <T key={i} variant="caption" style={[styles.cell, { textAlign: "center" }]}>{w}</T>)}
          </View>
          <View style={styles.grid}>
            {days.map((d, i) => {
              if (!d) return <View key={i} style={styles.cell} />;
              const count = birthdaysOn(contacts, d).length;
              const isSel = compareDates(d, selected) === 0;
              const isToday = compareDates(d, today) === 0;
              return (
                <Pressable key={i} onPress={() => onSelect(d)} style={styles.cell} accessibilityRole="button"
                  accessibilityState={{ selected: isSel }}
                  accessibilityLabel={`${MONTH_NAMES[d.month - 1]} ${d.day}${count ? `, ${count} birthday${count > 1 ? "s" : ""}` : ""}${isToday ? ", today" : ""}`}>
                  <View style={[styles.day, { borderRadius: radius.md, height: mode === "week" ? 56 : 44 },
                    isSel && { backgroundColor: colors.primary }, !isSel && isToday && { borderWidth: 1.5, borderColor: colors.primary }]}>
                    <T variant="bodyStrong" style={{ color: isSel ? "#fff" : colors.text }}>{d.day}</T>
                    {count > 0 && <View style={[styles.dot, { backgroundColor: isSel ? "#fff" : colors.pink }]} />}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  nav: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, padding: 2 },
  day: { alignItems: "center", justifyContent: "center" },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 3 },
});
