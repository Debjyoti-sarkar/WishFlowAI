// Birthday-wish generation with Claude. Called only from Edge Functions: the API key
// lives in Supabase secrets (ANTHROPIC_API_KEY) and never ships in the mobile bundle.
import Anthropic from "npm:@anthropic-ai/sdk@1.8.0";
import { z } from "npm:zod@4.6.7";
import { HttpError } from "./http.ts";

export const MODEL = Deno.env.get("ANTHROPIC_MODEL") ?? "claude-opus-5-5";
const TIMEOUT_MS = Number(Deno.env.get("AI_TIMEOUT_MS") ?? 45_000);

export const TONES = ["funny", "emotional", "romantic", "professional", "friendly", "heartfelt", "creative"] as const;
export const LENGTHS = ["short", "medium", "long"] as const;

export const WishRequest = z.object({
  action: z.enum(["generate", "rewrite", "translate"]).default("generate"),
  contact_id: z.string().uuid().optional(),
  recipient_name: z.string().trim().min(1).max(120),
  relationship: z.string().trim().max(40).default("friend"),
  personality: z.string().trim().max(500).optional(),
  interests: z.array(z.string().trim().max(60)).max(30).default([]),
  memories: z.string().trim().max(2000).optional(),
  language: z.string().trim().min(2).max(40).default("en"),
  tone: z.enum(TONES).default("heartfelt"),
  length: z.enum(LENGTHS).default("medium"),
  occasion: z.string().trim().min(1).max(60).default("birthday"),
  variations: z.number().int().min(1).max(3).default(3),
  source_text: z.string().trim().min(1).max(4000).optional(),
  instructions: z.string().trim().max(500).optional(),
  template: z.string().trim().max(2000).optional(),
}).refine((r) => r.action === "generate" || !!r.source_text, {
  message: "source_text is required to rewrite or translate",
  path: ["source_text"],
});
export type WishRequest = z.infer<typeof WishRequest>;

const LENGTH_GUIDE: Record<(typeof LENGTHS)[number], string> = {
  short: "1-2 sentences (under 40 words)",
  medium: "3-4 sentences (40-90 words)",
  long: "a short paragraph or two (90-180 words)",
};

const OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    variations: { type: "array", items: { type: "string" } },
  },
  required: ["variations"],
  additionalProperties: false,
};
const OutputSchema = z.object({ variations: z.array(z.string().trim().min(1).max(4000)).min(1) });

const SYSTEM = `You write personal messages that a real person will send to someone they know, for occasions like birthdays.
The sender will read every draft and may edit it before it is sent under their own name.

Write in the first person as the sender, addressed directly to the recipient. Make each message feel specific to this
recipient: use the details provided (interests, personality, shared memories) naturally, and never invent facts,
memories, names or events that were not given. If few details are provided, keep it warm and sincere rather than
fabricating specifics. Match the requested tone, length and language exactly; write the whole message in that language.
Do not add a subject line, signature placeholder, hashtags, quotation marks around the message, or commentary about the
message. Emoji are fine in casual tones if they fit, sparingly. When asked for several variations, make them genuinely
different in angle and wording, not paraphrases of one another.

Return JSON matching the schema: {"variations": [ ...message strings... ]}.`;

export function buildPrompt(r: WishRequest): string {
  const lines: string[] = [];
  if (r.action === "generate") {
    lines.push(`Write ${r.variations} different ${r.occasion} message variation(s).`);
  } else if (r.action === "rewrite") {
    lines.push(`Rewrite the existing message below into ${r.variations} improved variation(s), keeping its intent.`);
  } else {
    lines.push(`Translate the existing message below into ${r.language}. Return ${r.variations} variation(s): ` +
      `the first a faithful natural translation, any others slightly freer adaptations that read idiomatically.`);
  }
  lines.push("", "<details>");
  lines.push(`Recipient: ${r.recipient_name}`);
  lines.push(`Relationship to sender: ${r.relationship}`);
  lines.push(`Occasion: ${r.occasion}`);
  lines.push(`Tone: ${r.tone}`);
  lines.push(`Length: ${LENGTH_GUIDE[r.length]}`);
  lines.push(`Language: ${r.language}`);
  if (r.personality) lines.push(`Recipient personality: ${r.personality}`);
  if (r.interests.length) lines.push(`Recipient interests: ${r.interests.join(", ")}`);
  if (r.memories) lines.push(`Shared memories / context: ${r.memories}`);
  if (r.template) lines.push(`Sender's guidance / template to follow: ${r.template}`);
  if (r.instructions) lines.push(`Extra instructions from sender: ${r.instructions}`);
  lines.push("</details>");
  if (r.source_text) lines.push("", "<existing_message>", r.source_text, "</existing_message>");
  return lines.join("\n");
}

export interface WishResult {
  variations: string[];
  usage: { input_tokens: number; output_tokens: number };
  model: string;
}

/** Minimal surface of the SDK we use — lets tests inject a fake client. */
export interface WishClient {
  beta: { messages: { create: (body: any, opts?: any) => Promise<any> } };
}

export function makeClient(): WishClient {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    throw new HttpError(503, "ai_not_configured", "AI writing is not configured on the server yet.");
  }
  return new Anthropic({ apiKey, timeout: TIMEOUT_MS, maxRetries: 1 });
}

export async function generateWishes(r: WishRequest, client: WishClient = makeClient()): Promise<WishResult> {
  let response: any;
  try {
    response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      // Short creative writing: low effort keeps latency down for an interactive screen.
      output_config: { effort: "low", format: { type: "json_schema", schema: OUTPUT_SCHEMA } },
      // If a safety classifier declines, re-run on Anthropic's recommended fallback model server-side.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [{ role: "user", content: buildPrompt(r) }],
    });
  } catch (e) {
    if (e instanceof Anthropic.APIConnectionTimeoutError) {
      throw new HttpError(504, "ai_timeout", "The AI took too long to respond. Please try again.");
    }
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
      console.error("anthropic auth error", e.status);
      throw new HttpError(503, "ai_not_configured", "AI writing is not configured correctly on the server.");
    }
    if (e instanceof Anthropic.RateLimitError) {
      throw new HttpError(503, "ai_busy", "The AI service is busy. Please try again in a minute.");
    }
    if (e instanceof Anthropic.BadRequestError) {
      console.error("anthropic bad request", e.message);
      throw new HttpError(502, "ai_error", "The AI could not process this request.");
    }
    if (e instanceof Anthropic.APIConnectionError) {
      throw new HttpError(504, "ai_timeout", "Could not reach the AI service. Please try again.");
    }
    if (e instanceof Anthropic.APIError) {
      console.error("anthropic api error", e.status);
      throw new HttpError(502, "ai_error", "The AI service returned an error. Please try again.");
    }
    throw e;
  }
  return parseWishResponse(response);
}

export function parseWishResponse(response: any): WishResult {
  if (response?.stop_reason === "refusal") {
    throw new HttpError(422, "ai_refused", "The AI declined to write this message. Try adjusting the details.");
  }
  if (response?.stop_reason === "max_tokens") {
    throw new HttpError(502, "ai_invalid_response", "The AI response was cut off. Try a shorter length.");
  }
  const text = (response?.content ?? [])
    .filter((b: any) => b?.type === "text")
    .map((b: any) => b.text)
    .join("");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new HttpError(502, "ai_invalid_response", "The AI returned an unreadable response. Please try again.");
  }
  const result = OutputSchema.safeParse(parsed);
  if (!result.success) {
    throw new HttpError(502, "ai_invalid_response", "The AI returned an unexpected response. Please try again.");
  }
  return {
    variations: result.data.variations,
    usage: {
      input_tokens: response?.usage?.input_tokens ?? 0,
      output_tokens: response?.usage?.output_tokens ?? 0,
    },
    model: response?.model ?? MODEL,
  };
}
