import * as Crypto from "expo-crypto";
import type { DeliveryAttempt, Message, MessageStatus } from "@wishflow/shared";
import { supabase } from "../supabase";
import { offlineStore, enqueueChange, applyPending } from "../offline";
import { requireUserId } from "@/stores/auth-store";
import { cachedFetch } from "./cache";
import { assertOnline, toApiError, unwrap } from "./errors";
import { useNetworkStore } from "@/stores/network-store";

export const PAGE_SIZE = 30;
const SELECT = "*, contact:contacts(id, name, avatar_color)";
export type MessageRow = Message & { _pending?: boolean };
export type MessageFilter = "all" | "pending_approval" | "scheduled" | "sent" | "failed" | "draft";

const FILTER_STATUSES: Record<MessageFilter, MessageStatus[] | null> = {
  all: null, pending_approval: ["pending_approval"], scheduled: ["scheduled", "sending"],
  sent: ["sent", "delivered"], failed: ["failed"], draft: ["draft", "cancelled"],
};

export async function listMessages(filter: MessageFilter, page: number): Promise<MessageRow[]> {
  const userId = requireUserId();
  const fetcher = async () => {
    let q = supabase.from("messages").select(SELECT).order("created_at", { ascending: false })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
    const statuses = FILTER_STATUSES[filter];
    if (statuses) q = q.in("status", statuses);
    return unwrap(await q) as Message[];
  };
  const rows = page === 0 ? await cachedFetch(`messages:${filter}`, fetcher) : await fetcher();
  if (page > 0) return rows;
  const pending = await offlineStore.list(userId);
  const merged = applyPending(rows, pending, "messages");
  return filter === "all" || filter === "draft" ? merged : merged.filter((m) => !m._pending);
}

export async function getMessage(id: string): Promise<MessageRow | null> {
  const userId = requireUserId();
  const pendingCreate = (await offlineStore.list(userId)).find((o) => o.entity === "messages" && o.kind === "create" && o.entityId === id);
  if (pendingCreate) return { ...(pendingCreate.payload as unknown as Message), id, _pending: true };
  return cachedFetch(`message:${id}`, async () =>
    unwrap(await supabase.from("messages").select(SELECT).eq("id", id).maybeSingle()) as Message | null);
}

export async function listAttempts(messageId: string): Promise<DeliveryAttempt[]> {
  return unwrap(await supabase.from("delivery_attempts").select("*").eq("message_id", messageId)
    .order("created_at", { ascending: false })) as DeliveryAttempt[];
}

export interface NewMessage {
  contact_id: string | null; content: string; tone: Message["tone"]; length: Message["length"]; language: string;
  channel: Message["channel"]; occasion: string; ai_generated: boolean; status: "draft" | "scheduled" | "pending_approval";
  scheduled_for: string | null;
}

/** Drafts can be saved offline (queued). Scheduling requires a connection so the server confirms it. */
export async function createMessage(m: NewMessage): Promise<{ message: MessageRow; queued: boolean }> {
  const userId = requireUserId();
  const id = Crypto.randomUUID();
  const row = { ...m, id, client_id: id };
  try {
    assertOnline(useNetworkStore.getState().isOnline);
    const data = unwrap(await supabase.from("messages").insert(row).select(SELECT).single()) as Message;
    return { message: data, queued: false };
  } catch (e) {
    const err = toApiError(e);
    if (err.code !== "offline") throw err;
    if (m.status !== "draft") {
      throw Object.assign(err, { message: "You're offline. Save it as a draft now and schedule it once you're back online." });
    }
    await enqueueChange(offlineStore, { userId, entity: "messages", kind: "create", entityId: id, payload: row, base: null });
    const now = new Date().toISOString();
    return { message: { ...(row as unknown as Message), user_id: userId, created_at: now, updated_at: now, attempts: 0,
      max_attempts: 3, status: "draft", _pending: true } as MessageRow, queued: true };
  }
}

export async function updateMessage(id: string, patch: Partial<Pick<Message, "content" | "status" | "scheduled_for" | "channel" | "tone">>) {
  return unwrap(await supabase.from("messages").update(patch).eq("id", id).select(SELECT).single()) as Message;
}

export const approveAndSchedule = (id: string, when: Date) =>
  updateMessage(id, { status: "scheduled", scheduled_for: when.toISOString() });
export const cancelMessage = (id: string) => updateMessage(id, { status: "cancelled" });
export const backToDraft = (id: string) => updateMessage(id, { status: "draft" });
export async function retryMessage(id: string) {
  unwrap(await supabase.rpc("retry_message", { p_id: id }));
}
export async function deleteMessage(id: string) {
  unwrap(await supabase.from("messages").delete().eq("id", id));
}
