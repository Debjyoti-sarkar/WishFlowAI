// POST /functions/v1/twilio-status — Twilio delivery status callback (SMS + WhatsApp).
// Only Twilio-signed requests are accepted. This is the only path that marks a message "delivered".
import { encodeBase64 } from "jsr:@std/encoding@1/base64";
import { handler, HttpError, safeEqual } from "../_shared/http.ts";
import { adminClient } from "../_shared/supabase.ts";

async function twilioSignature(authToken: string, url: string, params: URLSearchParams): Promise<string> {
  const data = url + [...params.keys()].sort().map((k) => k + params.get(k)).join("");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(authToken),
    { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return encodeBase64(new Uint8Array(sig));
}

Deno.serve(handler(async (req) => {
  const token = Deno.env.get("TWILIO_AUTH_TOKEN");
  const publicUrl = Deno.env.get("TWILIO_STATUS_CALLBACK_URL");
  if (!token || !publicUrl) throw new HttpError(503, "not_configured", "Twilio is not configured.");

  const params = new URLSearchParams(await req.text());
  const fullUrl = publicUrl + new URL(req.url).search; // must match the URL Twilio called
  const expected = await twilioSignature(token, fullUrl, params);
  if (!safeEqual(req.headers.get("X-Twilio-Signature") ?? "", expected)) {
    throw new HttpError(403, "bad_signature", "Invalid signature.");
  }

  const sid = params.get("MessageSid");
  const status = params.get("MessageStatus");
  if (!sid || !status) return new Response("ok");
  const db = adminClient();
  const { data: msg } = await db.from("messages").select("id, user_id, status, contact_id")
    .eq("provider_message_id", sid).maybeSingle();
  if (!msg) return new Response("ok");

  if (status === "delivered" || status === "read") {
    if (msg.status !== "delivered") {
      await db.from("messages").update({ status: "delivered", delivered_at: new Date().toISOString() }).eq("id", msg.id);
      await db.from("delivery_attempts").insert({ message_id: msg.id, user_id: msg.user_id, attempt: 0,
        provider: "twilio", outcome: "delivered", provider_message_id: sid });
    }
  } else if (status === "failed" || status === "undelivered") {
    const err = `Carrier reported ${status}${params.get("ErrorCode") ? ` (code ${params.get("ErrorCode")})` : ""}.`;
    await db.from("messages").update({ status: "failed", last_error: err }).eq("id", msg.id);
    await db.from("delivery_attempts").insert({ message_id: msg.id, user_id: msg.user_id, attempt: 0,
      provider: "twilio", outcome: "failed", provider_message_id: sid, error: err });
    await db.from("notifications").upsert({
      user_id: msg.user_id, type: "delivery_failed", title: "A message wasn't delivered", body: err,
      data: { url: `/messages/${msg.id}`, message_id: msg.id }, dedupe_key: `carrierfail:${msg.id}`,
    }, { onConflict: "user_id,dedupe_key", ignoreDuplicates: true });
  }
  return new Response("ok");
}));
