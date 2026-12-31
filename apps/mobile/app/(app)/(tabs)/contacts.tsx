import React, { useCallback, useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { daysUntilBirthday, RELATIONSHIPS, type Relationship } from "@wishflow/shared";
import {
  AppHeader, AppInput, BottomSheet, ChipGroup, ContactCard, EmptyState, ErrorState, IconButton, LoadingView, OfflineBanner, SegmentedControl, T,
} from "@/components";
import { useContacts, useToday } from "@/hooks/queries";
import type { ContactRow } from "@/lib/api/contacts";
import { useTheme } from "@/theme";

type Sort = "name" | "birthday" | "recent";

export default function Contacts() {
  const { colors } = useTheme();
  const { data, isLoading, error, refetch, isRefetching } = useContacts();
  const today = useToday();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("name");
  const [rels, setRels] = useState<Relationship[]>([]);
  const [birthdayOnly, setBirthdayOnly] = useState<"all" | "with" | "without">("all");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const withDays = (data ?? []).map((c) => ({
      c, days: c.birth_month ? daysUntilBirthday({ month: c.birth_month, day: c.birth_day! }, today) : null,
    }));
    const filtered = withDays.filter(({ c }) =>
      (!term || c.name.toLowerCase().includes(term) || c.email?.toLowerCase().includes(term) || c.phone?.includes(term)
        || c.interests.some((i) => i.toLowerCase().includes(term))) &&
      (!rels.length || rels.includes(c.relationship)) &&
      (birthdayOnly === "all" || (birthdayOnly === "with") === !!c.birth_month));
    return filtered.sort((a, b) =>
      sort === "name" ? a.c.name.localeCompare(b.c.name)
        : sort === "recent" ? b.c.created_at.localeCompare(a.c.created_at)
        : (a.days ?? 9999) - (b.days ?? 9999));
  }, [data, q, rels, birthdayOnly, sort, today]);

  const activeFilters = rels.length + (birthdayOnly !== "all" ? 1 : 0);
  const renderItem = useCallback(({ item }: { item: { c: ContactRow; days: number | null } }) => (
    <ContactCard contact={item.c} daysUntil={item.days} onPress={() => router.push(`/contacts/${item.c.id}`)} />
  ), []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <OfflineBanner />
      <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
        <AppHeader title="Contacts" subtitle={data ? `${data.length} people` : undefined}
          right={<IconButton icon="swap-vertical" label="Import or export CSV" onPress={() => router.push("/contacts/import")} />} />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <AppInput placeholder="Search name, email, interest…" value={q} onChangeText={setQ} icon="search" returnKeyType="search"
              accessibilityLabel="Search contacts" testID="contacts-search" />
          </View>
          <Pressable onPress={() => setFiltersOpen(true)} accessibilityRole="button" accessibilityLabel={`Filter and sort${activeFilters ? `, ${activeFilters} active` : ""}`}
            style={[styles.filterBtn, { borderColor: activeFilters ? colors.primary : colors.border, backgroundColor: colors.surface }]} testID="contacts-filter">
            <Ionicons name="options-outline" size={22} color={activeFilters ? colors.primary : colors.text} />
          </Pressable>
        </View>
      </View>
      {isLoading ? <View style={{ padding: 16 }}><LoadingView rows={6} /></View>
        : error && !data ? <ErrorState error={error} onRetry={refetch} />
        : (
          <FlatList
            data={rows}
            keyExtractor={(r) => r.c.id}
            renderItem={renderItem}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
            onRefresh={refetch} refreshing={isRefetching}
            initialNumToRender={15} windowSize={9} removeClippedSubviews
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={(data?.length ?? 0) === 0
              ? <EmptyState icon="people-outline" title="No contacts yet" message="Add the people whose birthdays you never want to miss, or import a CSV." actionLabel="Add contact" onAction={() => router.push("/contacts/new")} />
              : <EmptyState icon="search-outline" title="No matches" message="Try a different search or clear the filters." />}
          />
        )}
      <Pressable onPress={() => router.push("/contacts/new")} accessibilityRole="button" accessibilityLabel="Add contact" testID="contacts-add"
        style={[styles.fab, { backgroundColor: colors.primary }]}>
        <Ionicons name="add" size={28} color="#fff" />
      </Pressable>

      <BottomSheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filter & sort">
        <View style={{ paddingHorizontal: 16 }}>
          <T variant="small" color="text" style={styles.label}>Sort by</T>
          <SegmentedControl value={sort} onChange={setSort} options={[{ id: "name", label: "Name" }, { id: "birthday", label: "Next birthday" }, { id: "recent", label: "Recent" }]} />
          <T variant="small" color="text" style={styles.label}>Relationship</T>
          <ChipGroup multi options={RELATIONSHIPS} value={rels} onChange={setRels} />
          <T variant="small" color="text" style={styles.label}>Birthday</T>
          <SegmentedControl value={birthdayOnly} onChange={setBirthdayOnly} options={[{ id: "all", label: "All" }, { id: "with", label: "Has birthday" }, { id: "without", label: "Missing" }]} />
          <Pressable onPress={() => { setRels([]); setBirthdayOnly("all"); setSort("name"); }} accessibilityRole="button" style={{ marginTop: 18, alignSelf: "center", minHeight: 40, justifyContent: "center" }}>
            <T variant="bodyStrong" style={{ color: colors.primary }}>Reset</T>
          </Pressable>
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  filterBtn: { width: 52, height: 52, borderRadius: 12, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  fab: { position: "absolute", right: 20, bottom: 20, width: 58, height: 58, borderRadius: 29, alignItems: "center", justifyContent: "center", elevation: 6,
    shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  label: { fontWeight: "700", marginTop: 16, marginBottom: 8 },
});
