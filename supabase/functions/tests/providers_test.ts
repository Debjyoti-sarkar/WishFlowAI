import { assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import { deliver, sendPush } from "../_shared/providers.ts";

const msg = { id: "m1", channel: "email" as const, content: "Happy birthday!", recipientName: "Priya",
  email: "priya@example.com", phone: "+15551234567" };
const resp = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

function withEnv(vars: Record<string, string>, fn: () => Promise<void>) {
  return async () => {
    const keys = ["RESEND_API_KEY", "EMAIL_FROM", "TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_SMS_FROM", "TWILIO_WHATSAPP_FROM"];
    const saved = Object.fromEntries(keys.map((k) => [k, Deno.env.get(k)]));
    keys.forEach((k) => Deno.env.delete(k));
    Object.entries(vars).forEach(([k, v]) => Deno.env.set(k, v));
    try { await fn(); } finally { keys.forEach((k) => saved[k] ? Deno.env.set(k, saved[k]!) : Deno.env.delete(k)); }
  };
}

Deno.test("unconfigured providers never report success", withEnv({}, async () => {
  for (const channel of ["email", "sms", "whatsapp"] as const) {
    const r = await deliver({ ...msg, channel }, () => { throw new Error("must not call network"); });
    assertEquals(r.outcome, "not_configured");
  }
}));

Deno.test("email accepted only with provider id; idempotency key sent", withEnv({ RESEND_API_KEY: "k", EMAIL_FROM: "a@b.co" }, async () => {
  let headers: Headers | undefined;
  const ok = await deliver(msg, async (_u, init) => { headers = new Headers(init?.headers); return resp(200, { id: "re_1" }); });
  assertEquals(ok, { outcome: "accepted", provider: "resend", providerMessageId: "re_1", retryable: false });
  assertEquals(headers?.get("Idempotency-Key"), "wishflow-m1");
  const noId = await deliver(msg, async () => resp(200, {}));
  assertEquals(noId.outcome, "failed");
  const busy = await deliver(msg, async () => resp(503, { message: "down" }));
  assertEquals(busy.retryable, true);
  const bad = await deliver(msg, async () => resp(422, { message: "bad to priya@example.com" }));
  assertEquals(bad.retryable, false);
  assertStringIncludes(bad.error!, "<email>"); // PII redacted from stored errors
}));

Deno.test("missing recipient fails without calling provider", withEnv({ RESEND_API_KEY: "k", EMAIL_FROM: "a@b.co" }, async () => {
  const r = await deliver({ ...msg, email: null }, () => { throw new Error("no"); });
  assertEquals(r.outcome, "failed");
}));

Deno.test("whatsapp uses whatsapp: prefixes", withEnv({ TWILIO_ACCOUNT_SID: "AC1", TWILIO_AUTH_TOKEN: "t", TWILIO_WHATSAPP_FROM: "+15550000000" }, async () => {
  let body = "";
  const r = await deliver({ ...msg, channel: "whatsapp" }, async (_u, init) => { body = String(init?.body); return resp(201, { sid: "SM1" }); });
  assertEquals(r.outcome, "accepted");
  assertStringIncludes(decodeURIComponent(body), "To=whatsapp:+15551234567");
}));

Deno.test("TC060 push tickets returned per message (DeviceNotRegistered detectable)", async () => {
  const tickets = await sendPush([{ to: "ExponentPushToken[x]", title: "t", body: "b" }],
    async () => resp(200, { data: [{ status: "error", details: { error: "DeviceNotRegistered" } }] }));
  assertEquals(tickets[0].details?.error, "DeviceNotRegistered");
});
