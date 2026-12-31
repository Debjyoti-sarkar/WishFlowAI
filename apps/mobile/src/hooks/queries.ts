import { useMemo } from "react";
import { QueryClient, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import * as Localization from "expo-localization";
import { daysUntilBirthday, todayInTimeZone, turningAge, type Contact } from "@wishflow/shared";
import { getDashboard, getProfile } from "@/lib/api/profile";
import { listContacts } from "@/lib/api/contacts";
import { getMessage, listMessages, PAGE_SIZE, type MessageFilter } from "@/lib/api/messages";
import { listAutomations, listRuns } from "@/lib/api/automations";
import { listNotifications, NOTIF_PAGE } from "@/lib/api/notifications";
import { ApiError } from "@/lib/api/errors";
import { usePrefsStore } from "@/stores/prefs-store";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 10 * 60_000,
      // Retry only transient failures, and only for reads (mutations never auto-retry).
      retry: (count, err) => count < 2 && (!(err instanceof ApiError) || (err.retryable && err.code !== "offline")),
      networkMode: "always", // our query functions fall back to the offline cache themselves
    },
    mutations: { retry: false, networkMode: "always" },
  },
});

export const qk = {
  profile: ["profile"] as const,
  dashboard: ["dashboard"] as const,
  contacts: ["contacts"] as const,
  messages: (f: MessageFilter) => ["messages", f] as const,
  message: (id: string) => ["message", id] as const,
  attempts: (id: string) => ["attempts", id] as const,
  automations: ["automations"] as const,
  runs: (id?: string) => ["runs", id ?? "all"] as const,
  notifications: ["notifications"] as const,
};

export const useProfile = () => useQuery({ queryKey: qk.profile, queryFn: getProfile });
export const useDashboard = () => useQuery({ queryKey: qk.dashboard, queryFn: getDashboard });
export const useContacts = () => useQuery({ queryKey: qk.contacts, queryFn: listContacts });
export const useAutomations = () => useQuery({ queryKey: qk.automations, queryFn: listAutomations });
// Runs are created by the server scheduler (every minute); poll while the history is on screen.
export const useRuns = (id?: string) => useQuery({ queryKey: qk.runs(id), queryFn: () => listRuns(id), refetchInterval: 15_000 });
export const useMessage = (id: string | undefined) =>
  useQuery({ queryKey: qk.message(id ?? ""), queryFn: () => getMessage(id!), enabled: !!id });

export const useMessages = (filter: MessageFilter) => useInfiniteQuery({
  queryKey: qk.messages(filter),
  queryFn: ({ pageParam }) => listMessages(filter, pageParam),
  initialPageParam: 0,
  getNextPageParam: (last, all) => (last.length >= PAGE_SIZE ? all.length : undefined),
});

export const useNotifications = () => useInfiniteQuery({
  queryKey: qk.notifications,
  queryFn: ({ pageParam }) => listNotifications(pageParam),
  initialPageParam: 0,
  getNextPageParam: (last, all) => (last.length >= NOTIF_PAGE ? all.length : undefined),
});

/** The user's time zone: profile → onboarding choice → device. */
export function useTimeZone(): string {
  const { data: profile } = useProfile();
  const local = usePrefsStore((s) => s.timezone);
  return profile?.timezone ?? local ?? Localization.getCalendars()[0]?.timeZone ?? "UTC";
}

export function useToday() {
  const tz = useTimeZone();
  // recompute at most once per minute-ish render; cheap
  return useMemo(() => todayInTimeZone(tz), [tz, Math.floor(Date.now() / 60_000)]);
}

export interface UpcomingBirthday { contact: Contact; daysUntil: number; turning: number | null }

export function useUpcomingBirthdays(withinDays = 366) {
  const contacts = useContacts();
  const today = useToday();
  const list = useMemo<UpcomingBirthday[]>(() => (contacts.data ?? [])
    .filter((c) => c.birth_month && c.birth_day)
    .map((c) => {
      const b = { month: c.birth_month!, day: c.birth_day!, year: c.birth_year };
      return { contact: c, daysUntil: daysUntilBirthday(b, today), turning: turningAge(b, today) };
    })
    .filter((x) => x.daysUntil <= withinDays)
    .sort((a, b) => a.daysUntil - b.daysUntil || a.contact.name.localeCompare(b.contact.name)), [contacts.data, today, withinDays]);
  return { ...contacts, upcoming: list, today };
}
