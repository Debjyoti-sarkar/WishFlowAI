import * as Crypto from "expo-crypto";
import type { Contact } from "@wishflow/shared";
import { supabase } from "../supabase";
import { offlineStore, enqueueChange, applyPending, syncEngine } from "../offline";
import { requireUserId } from "@/stores/auth-store";
import { cachedFetch } from "./cache";
import { assertOnline, toApiError, unwrap } from "./errors";
import { useNetworkStore } from "@/stores/network-store";
const online = () => assertOnline(useNetworkStore.getState().isOnline);

export type ContactRow = Contact & { _pending?: boolean };
export type ContactInput = Omit<Contact, "id" | "user_id" | "client_id" | "created_at" | "updated_at" | "avatar_color">;

const COLORS = ["violet", "pink", "blue", "amber", "emerald", "rose", "cyan", "indigo"];

export async function listContacts(): Promise<ContactRow[]> {
  const userId = requireUserId();
  const rows = await cachedFetch("contacts", async () =>
    unwrap(await supabase.from("contacts").select("*").order("name", { ascending: true })) as Contact[]);
  const pending = await offlineStore.list(userId);
  return applyPending(rows, pending, "contacts").sort((a, b) => a.name.localeCompare(b.name));
}

export async function getContact(id: string): Promise<ContactRow | null> {
  const all = await listContacts();
  return all.find((c) => c.id === id) ?? null;
}

/** Create — online: direct insert; offline: queued with the same client-generated id (idempotent). */
export async function createContact(input: ContactInput): Promise<{ contact: ContactRow; queued: boolean }> {
  const userId = requireUserId();
  const id = Crypto.randomUUID();
  const row = { ...input, id, client_id: id, avatar_color: COLORS[Math.floor(Math.random() * COLORS.length)] };
  try {
    online();
    const data = unwrap(await supabase.from("contacts").insert(row).select().single()) as Contact;
    return { contact: data, queued: false };
  } catch (e) {
    const err = toApiError(e);
    if (err.code !== "offline") throw err;
    await enqueueChange(offlineStore, { userId, entity: "contacts", kind: "create", entityId: id, payload: row, base: null });
    const now = new Date().toISOString();
    return { contact: { ...(row as unknown as Contact), user_id: userId, created_at: now, updated_at: now, _pending: true }, queued: true };
  }
}

export async function updateContact(base: Contact, patch: Partial<ContactInput>): Promise<{ queued: boolean }> {
  const userId = requireUserId();
  try {
    online();
    unwrap(await supabase.from("contacts").update(patch).eq("id", base.id).select("id").single());
    return { queued: false };
  } catch (e) {
    const err = toApiError(e);
    if (err.code !== "offline") throw err;
    await enqueueChange(offlineStore, { userId, entity: "contacts", kind: "update", entityId: base.id,
      payload: patch as Record<string, unknown>, base: base as unknown as Record<string, unknown> });
    return { queued: true };
  }
}

export async function deleteContact(id: string): Promise<{ queued: boolean }> {
  const userId = requireUserId();
  try {
    online();
    unwrap(await supabase.from("contacts").delete().eq("id", id));
    return { queued: false };
  } catch (e) {
    const err = toApiError(e);
    if (err.code !== "offline") throw err;
    await enqueueChange(offlineStore, { userId, entity: "contacts", kind: "delete", entityId: id, payload: {}, base: null });
    return { queued: true };
  }
}

/** Bulk import (online only) — chunked inserts, returns how many were created. */
export async function importContacts(rows: Omit<ContactInput, "personality" | "memories" | "preferred_channel" | "allowed_channels" | "reminder_days">[]): Promise<number> {
  let created = 0;
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200).map((r) => {
      const id = Crypto.randomUUID();
      return {
        ...r, id, client_id: id, avatar_color: COLORS[(i + created) % COLORS.length],
        preferred_channel: r.email ? "email" : r.phone ? "sms" : "in_app",
      };
    });
    unwrap(await supabase.from("contacts").insert(chunk));
    created += chunk.length;
  }
  return created;
}

export const triggerSync = () => syncEngine.sync(requireUserId());
