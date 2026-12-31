import type { AppNotification } from "@wishflow/shared";
import { supabase } from "../supabase";
import { cachedFetch } from "./cache";
import { unwrap } from "./errors";

export const NOTIF_PAGE = 30;

export async function listNotifications(page: number): Promise<AppNotification[]> {
  const fetcher = async () => unwrap(await supabase.from("notifications").select("*")
    .order("created_at", { ascending: false }).range(page * NOTIF_PAGE, page * NOTIF_PAGE + NOTIF_PAGE - 1)) as AppNotification[];
  return page === 0 ? cachedFetch("notifications", fetcher) : fetcher();
}
export const markRead = async (id: string) => {
  unwrap(await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).is("read_at", null));
};
export const markAllRead = async () => {
  unwrap(await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null));
};
export const deleteNotification = async (id: string) => { unwrap(await supabase.from("notifications").delete().eq("id", id)); };
