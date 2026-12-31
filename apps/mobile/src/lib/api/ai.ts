import type { MessageLength, MessageTone, WishResponse } from "@wishflow/shared";
import { callFunction } from "./functions";

export interface WishParams {
  action?: "generate" | "rewrite" | "translate";
  contact_id?: string;
  recipient_name: string;
  relationship: string;
  personality?: string;
  interests?: string[];
  memories?: string;
  language: string;
  tone: MessageTone;
  length: MessageLength;
  occasion: string;
  variations?: number;
  source_text?: string;
  instructions?: string;
}

export const generateWish = (p: WishParams, signal?: AbortSignal) =>
  callFunction<WishResponse>("ai-wish", p, { signal, timeoutMs: 60_000 });
