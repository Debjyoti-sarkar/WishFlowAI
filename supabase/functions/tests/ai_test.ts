// deno test --allow-env --allow-net supabase/functions/tests
import { assertEquals, assertRejects, assertStringIncludes } from "jsr:@std/assert@1";
import Anthropic from "npm:@anthropic-ai/sdk@1.8.0";
import { buildPrompt, generateWishes, makeClient, parseWishResponse, WishRequest } from "../_shared/ai.ts";
import { HttpError } from "../_shared/http.ts";

const base = WishRequest.parse({ recipient_name: "Priya", relationship: "friend", interests: ["hiking", "jazz"],
  tone: "funny", length: "short", language: "Spanish", variations: 3 });

const okResponse = (variations: string[]) => ({
  stop_reason: "end_turn", model: "claude-opus-5-5",
  content: [{ type: "text", text: JSON.stringify({ variations }) }],
  usage: { input_tokens: 100, output_tokens: 50 },
});
const fakeClient = (impl: (body: any) => Promise<any>) => ({ beta: { messages: { create: impl } } });

Deno.test("TC031/TC032 generate returns multiple variations and sends the right request", async () => {
  let sent: any;
  const r = await generateWishes(base, fakeClient(async (b) => { sent = b; return okResponse(["a", "b", "c"]); }));
  assertEquals(r.variations, ["a", "b", "c"]);
  assertEquals(sent.model, "claude-opus-5-5");
  assertEquals(sent.fallbacks, "default");
  assertEquals(sent.output_config.format.type, "json_schema");
  assertStringIncludes(sent.messages[0].content, "Priya");
  assertStringIncludes(sent.messages[0].content, "hiking, jazz");
});

Deno.test("TC033 tone/length/language reach the prompt", () => {
  const p = buildPrompt({ ...base, tone: "professional", length: "long" });
  assertStringIncludes(p, "Tone: professional");
  assertStringIncludes(p, "90-180 words");
  assertStringIncludes(p, "Language: Spanish");
});

Deno.test("TC034/TC035 rewrite & translate require source text and include it", () => {
  assertEquals(WishRequest.safeParse({ recipient_name: "A", action: "translate" }).success, false);
  const t = WishRequest.parse({ recipient_name: "A", action: "translate", language: "French", source_text: "Happy birthday!" });
  const p = buildPrompt(t);
  assertStringIncludes(p, "Translate the existing message below into French");
  assertStringIncludes(p, "<existing_message>\nHappy birthday!");
  const rw = buildPrompt(WishRequest.parse({ recipient_name: "A", action: "rewrite", source_text: "hb" }));
  assertStringIncludes(rw, "Rewrite the existing message");
});

Deno.test("TC039 missing API key => ai_not_configured", () => {
  const prev = Deno.env.get("ANTHROPIC_API_KEY");
  Deno.env.delete("ANTHROPIC_API_KEY");
  try {
    let err: unknown;
    try { makeClient(); } catch (e) { err = e; }
    assertEquals((err as HttpError).code, "ai_not_configured");
    assertEquals((err as HttpError).status, 503);
  } finally { if (prev) Deno.env.set("ANTHROPIC_API_KEY", prev); }
});

Deno.test("TC040 provider timeout => ai_timeout 504", async () => {
  const e = await assertRejects(() => generateWishes(base, fakeClient(async () => {
    throw new Anthropic.APIConnectionTimeoutError();
  })), HttpError);
  assertEquals(e.code, "ai_timeout");
  assertEquals(e.status, 504);
});

Deno.test("TC041 invalid AI responses are rejected, never passed through", () => {
  for (const bad of [
    { stop_reason: "end_turn", content: [{ type: "text", text: "not json" }] },
    { stop_reason: "end_turn", content: [{ type: "text", text: '{"variations": []}' }] },
    { stop_reason: "end_turn", content: [{ type: "text", text: '{"other": 1}' }] },
    { stop_reason: "end_turn", content: [] },
  ]) {
    let err: unknown;
    try { parseWishResponse(bad); } catch (e) { err = e; }
    assertEquals((err as HttpError).code, "ai_invalid_response");
  }
});

Deno.test("refusal and truncation surface as errors", () => {
  let err: any;
  try { parseWishResponse({ stop_reason: "refusal", content: [] }); } catch (e) { err = e; }
  assertEquals(err.code, "ai_refused");
  try { parseWishResponse({ stop_reason: "max_tokens", content: [] }); } catch (e) { err = e; }
  assertEquals(err.code, "ai_invalid_response");
});

Deno.test("input validation bounds", () => {
  assertEquals(WishRequest.safeParse({ recipient_name: "" }).success, false);
  assertEquals(WishRequest.safeParse({ recipient_name: "A", tone: "sarcastic" }).success, false);
  assertEquals(WishRequest.safeParse({ recipient_name: "A", variations: 9 }).success, false);
  assertEquals(WishRequest.safeParse({ recipient_name: "A", interests: Array(31).fill("x") }).success, false);
});
