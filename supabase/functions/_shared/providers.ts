// Outbound delivery providers. Each returns what the provider actually told us — a message is only
// "accepted" when the provider returned an id. Missing credentials => "not_configured" (never fake success).

export type Outcome = "accepted" | "failed" | "not_configured";
export interface SendResult {
  outcome: Outcome;
  provider: string;
  providerMessageId?: string;
  error?: string;
  retryable: boolean;
}

export interface OutboundMessage {
  id: string;
  channel: "email" | "sms" | "whatsapp" | "in_app";
  content: string;
  recipientName: string;
  email?: string | null;
  phone?: string | null;
  senderName?: string;
}

type FetchFn = typeof fetch;

function redact(text: string): string {
  return text.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "<email>").replace(/\+?\d{7,15}/g, "<phone>").slice(0, 300);
}

export async function sendEmail(m: OutboundMessage, f: FetchFn = fetch): Promise<SendResult> {
  const key = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("EMAIL_FROM");
  if (!key || !from) {
    return { outcome: "not_configured", provider: "resend", retryable: false, error: "Email provider is not configured." };
  }
  if (!m.email) return { outcome: "failed", provider: "resend", retryable: false, error: "Contact has no email address." };
  const subject = m.senderName ? `A birthday message from ${m.senderName}` : "Happy birthday!";
  const res = await f("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `wishflow-${m.id}`,
    },
    body: JSON.stringify({
      from, to: [m.email], subject, text: m.content,
      ...(Deno.env.get("EMAIL_REPLY_TO") ? { reply_to: Deno.env.get("EMAIL_REPLY_TO") } : {}),
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (res.ok && body?.id) return { outcome: "accepted", provider: "resend", providerMessageId: body.id, retryable: false };
  return {
    outcome: "failed", provider: "resend",
    retryable: res.status === 429 || res.status >= 500,
    error: `Email provider error ${res.status}: ${redact(body?.message ?? "")}`,
  };
}

export async function sendTwilio(m: OutboundMessage, f: FetchFn = fetch): Promise<SendResult> {
  const sid = Deno.env.get("TWILIO_ACCOUNT_SID");
  const token = Deno.env.get("TWILIO_AUTH_TOKEN");
  const isWa = m.channel === "whatsapp";
  const from = isWa ? Deno.env.get("TWILIO_WHATSAPP_FROM") : Deno.env.get("TWILIO_SMS_FROM");
  const provider = isWa ? "twilio_whatsapp" : "twilio_sms";
  if (!sid || !token || !from) {
    return { outcome: "not_configured", provider, retryable: false,
      error: `${isWa ? "WhatsApp" : "SMS"} provider is not configured.` };
  }
  if (!m.phone) return { outcome: "failed", provider, retryable: false, error: "Contact has no phone number." };

  const form = new URLSearchParams({
    To: isWa ? `whatsapp:${m.phone}` : m.phone,
    From: isWa ? `whatsapp:${from}` : from,
    Body: m.content,
  });
  const cb = Deno.env.get("TWILIO_STATUS_CALLBACK_URL");
  if (cb) form.set("StatusCallback", `${cb}?message_id=${m.id}`);

  const res = await f(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${sid}:${token}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form,
  });
  const body = await res.json().catch(() => ({}));
  if (res.ok && body?.sid) return { outcome: "accepted", provider, providerMessageId: body.sid, retryable: false };
  return {
    outcome: "failed", provider,
    retryable: res.status === 429 || res.status >= 500,
    error: `${isWa ? "WhatsApp" : "SMS"} provider error ${res.status}: ${redact(body?.message ?? "")}`,
  };
}

export function deliver(m: OutboundMessage, f: FetchFn = fetch): Promise<SendResult> {
  switch (m.channel) {
    case "email": return sendEmail(m, f);
    case "sms":
    case "whatsapp": return sendTwilio(m, f);
    default:
      return Promise.resolve({ outcome: "failed", provider: "none", retryable: false, error: `Unsupported channel ${m.channel}` });
  }
}

// ---------------------------------------------------------------------------
// Expo push (FCM on Android via Expo's push service)
// ---------------------------------------------------------------------------
export interface PushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channelId?: string;
}
export interface PushTicket { status: "ok" | "error"; id?: string; message?: string; details?: { error?: string } }

export async function sendPush(messages: PushMessage[], f: FetchFn = fetch): Promise<PushTicket[]> {
  if (!messages.length) return [];
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  const accessToken = Deno.env.get("EXPO_ACCESS_TOKEN");
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const tickets: PushTicket[] = [];
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100).map((m) => ({ sound: "default", priority: "high", ...m }));
    const res = await f("https://exp.host/--/api/v2/push/send", { method: "POST", headers, body: JSON.stringify(chunk) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !Array.isArray(body?.data)) {
      tickets.push(...chunk.map(() => ({ status: "error" as const, message: `push http ${res.status}` })));
    } else {
      tickets.push(...body.data);
    }
  }
  return tickets;
}
