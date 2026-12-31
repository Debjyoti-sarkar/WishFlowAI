import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { AppHeader, Chip, EmptyState, ErrorState, IconButton, LoadingView, MessageCard, OfflineBanner } from "@/components";
import { useMessages } from "@/hooks/queries";
import type { MessageFilter, MessageRow } from "@/lib/api/messages";
import { useTheme } from "@/theme";

const FILTERS: { id: MessageFilter; label: string }[] = [
  { id: "all", label: "All" }, { id: "pending_approval", label: "Needs approval" }, { id: "scheduled", label: "Scheduled" },
  { id: "sent", label: "Sent" }, { id: "failed", label: "Failed" }, { id: "draft", label: "Drafts" },
];

export default function Messages() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ filter?: MessageFilter }>();
  const [filter, setFilter] = useState<MessageFilter>(params.filter ?? "all");
  useEffect(() => { if (params.filter) setFilter(params.filter); }, [params.filter]);
  const q = useMessages(filter);
  const items = useMemo(() => q.data?.pages.flat() ?? [], [q.data]);
  const renderItem = useCallback(({ item }: { item: MessageRow }) => <MessageCard message={item} onPress={() => router.push(`/messages/${item.id}`)} />, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <OfflineBanner />
      <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
        <AppHeader title="Messages" subtitle="Drafts, approvals and delivery"
          right={<IconButton icon="flash-outline" label="Automations" onPress={() => router.push("/automations")} />} />
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16 }}>
          {FILTERS.map((f) => <Chip key={f.id} label={f.label} selected={filter === f.id} onPress={() => setFilter(f.id)} />)}
        </ScrollView>
      </View>
      {q.isLoading ? <View style={{ padding: 16 }}><LoadingView /></View>
        : q.error && !q.data ? <ErrorState error={q.error} onRetry={() => q.refetch()} />
        : (
          <FlatList
            data={items} keyExtractor={(m) => m.id} renderItem={renderItem}
            contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
            onRefresh={() => q.refetch()} refreshing={q.isRefetching && !q.isFetchingNextPage}
            onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()} onEndReachedThreshold={0.4}
            ListFooterComponent={q.isFetchingNextPage ? <LoadingView rows={1} /> : undefined}
            initialNumToRender={10} windowSize={9}
            ListEmptyComponent={<EmptyState icon="chatbubbles-outline" title={filter === "all" ? "No messages yet" : "Nothing here"}
              message={filter === "all" ? "Write your first AI birthday wish — it takes seconds." : undefined}
              actionLabel={filter === "all" ? "Write a wish" : undefined} onAction={() => router.push("/compose")} />}
          />
        )}
      <Pressable onPress={() => router.push("/compose")} accessibilityRole="button" accessibilityLabel="Write a new wish"
        style={[styles.fab, { backgroundColor: colors.primary }]}>
        <Ionicons name="sparkles" size={24} color="#fff" />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fab: { position: "absolute", right: 20, bottom: 20, width: 58, height: 58, borderRadius: 29, alignItems: "center", justifyContent: "center", elevation: 6 },
});
