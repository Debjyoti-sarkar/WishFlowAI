import React, { useCallback, useMemo } from "react";
import { FlatList, View } from "react-native";
import { Stack } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import type { AppNotification } from "@wishflow/shared";
import { EmptyState, ErrorState, IconButton, LoadingView, NotificationCard } from "@/components";
import { qk, useNotifications } from "@/hooks/queries";
import { deleteNotification, markAllRead } from "@/lib/api/notifications";
import { routeFromNotification } from "@/lib/notifications";
import { toApiError } from "@/lib/api/errors";
import { toast } from "@/stores/toast-store";
import { useTheme } from "@/theme";

export default function Notifications() {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const q = useNotifications();
  const items = useMemo(() => q.data?.pages.flat() ?? [], [q.data]);
  const unread = items.filter((n) => !n.read_at).length;
  const refresh = () => { qc.invalidateQueries({ queryKey: qk.notifications }); qc.invalidateQueries({ queryKey: qk.dashboard }); };

  const open = useCallback((n: AppNotification) => {
    routeFromNotification({ ...n.data, notification_id: n.id });
    setTimeout(refresh, 500);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ headerRight: () => unread ? <IconButton icon="checkmark-done-outline" label="Mark all as read" onPress={async () => {
        try { await markAllRead(); refresh(); toast.success("All caught up"); } catch (e) { toast.error(toApiError(e).message); }
      }} /> : null }} />
      {q.isLoading ? <View style={{ padding: 16 }}><LoadingView /></View>
        : q.error && !q.data ? <ErrorState error={q.error} onRetry={() => q.refetch()} />
        : (
          <FlatList data={items} keyExtractor={(n) => n.id} contentContainerStyle={{ padding: 16 }}
            renderItem={({ item }) => <NotificationCard n={item} onPress={() => open(item)}
              onLongPress={async () => { try { await deleteNotification(item.id); refresh(); toast.info("Notification removed"); } catch (e) { toast.error(toApiError(e).message); } }} />}
            onRefresh={() => q.refetch()} refreshing={q.isRefetching && !q.isFetchingNextPage}
            onEndReached={() => q.hasNextPage && !q.isFetchingNextPage && q.fetchNextPage()} onEndReachedThreshold={0.4}
            ListEmptyComponent={<EmptyState icon="notifications-outline" title="No notifications" message="Birthday reminders, approvals and delivery updates will appear here." />} />
        )}
    </View>
  );
}
