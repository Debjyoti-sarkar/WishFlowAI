// Live updates (Supabase Realtime) + on-device reminder fallback.
import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { unwrap } from "@/lib/api/errors";
import { planReminders } from "@/lib/reminder-plan";
import { applyLocalReminders, clearLocalReminders } from "@/lib/local-reminders";
import { getPermission } from "@/lib/notifications";
import { useAuthStore } from "@/stores/auth-store";
import { usePushStore } from "@/stores/push-store";
import { toast } from "@/stores/toast-store";
import { queryClient, useContacts, useProfile, useToday } from "./queries";

/** Subscribes to this user's notifications and message status changes. RLS limits events to the owner. */
export function useRealtime() {
  const userId = useAuthStore((s) => s.session?.user.id);
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`user:${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, (payload) => {
        const n = payload.new as { title?: string; type?: string };
        if (n?.title) (n.type === "delivery_failed" || n.type === "automation_failed" ? toast.error : toast.info)(n.title);
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter: `user_id=eq.${userId}` }, (payload) => {
        const m = payload.new as { id: string };
        queryClient.invalidateQueries({ queryKey: ["messages"] });
        queryClient.invalidateQueries({ queryKey: ["message", m.id] });
        queryClient.invalidateQueries({ queryKey: ["attempts", m.id] });
        queryClient.invalidateQueries({ queryKey: ["remind-messages"] }); // re-plan on-device reminders
        queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `user_id=eq.${userId}` }, () => {
        queryClient.invalidateQueries({ queryKey: ["messages"] });
        queryClient.invalidateQueries({ queryKey: ["remind-messages"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId]);
}

/** When remote push isn't available, keep birthday + "Remind me" reminders scheduled on the device. */
export function useLocalReminderFallback() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const remote = usePushStore((s) => s.remote);
  const { data: contacts } = useContacts();
  const { data: profile } = useProfile();
  const today = useToday();
  const remind = useQuery({
    queryKey: ["remind-messages"], enabled: !!userId && remote === "unavailable",
    queryFn: async () => unwrap(await supabase.from("messages").select("id, scheduled_for, contact:contacts(name)")
      .eq("status", "scheduled").eq("channel", "in_app").limit(50)) as any[],
  });
  const last = useRef("");

  useEffect(() => {
    if (!userId) return;
    if (remote === "active") { clearLocalReminders().catch(() => {}); usePushStore.getState().set({ localScheduled: 0 }); return; }
    if (remote !== "unavailable" || !contacts || !profile) return;
    const plan = planReminders({
      contacts: contacts.filter((c) => !c._pending), today, now: new Date(), prefs: profile.notification_prefs,
      remindMessages: (remind.data ?? []).map((m) => ({ id: m.id, scheduled_for: m.scheduled_for, contactName: m.contact?.name ?? null })),
    });
    const sig = JSON.stringify(plan.map((p) => [p.id, +p.fireAt]));
    if (sig === last.current) return;
    last.current = sig;
    (async () => {
      if ((await getPermission()) !== "granted") return;
      const n = await applyLocalReminders(plan);
      usePushStore.getState().set({ localScheduled: n });
    })().catch(() => {});
  }, [userId, remote, contacts, profile, remind.data, today]);
}
