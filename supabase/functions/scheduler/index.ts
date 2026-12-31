// POST /functions/v1/scheduler — invoked every minute by pg_cron (public.invoke_scheduler()).
// All birthday automation and delivery runs here, server-side; the phone is never relied on.
import { describeError, handler, HttpError, json, safeEqual } from "../_shared/http.ts";
import { adminClient } from "../_shared/supabase.ts";
import { generateWishes, WishRequest } from "../_shared/ai.ts";
import { deliver, sendPush, type PushMessage, type SendResult } from "../_shared/providers.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.119.0";

const TIME_BUDGET_MS = 45_000;

Deno.serve(handler(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || !safeEqual(req.headers.get("x-cron-secret") ?? "", secret)) {
    throw new HttpError(401, "unauthorized", "Invalid scheduler secret.");
  }
  const db = adminClient();
  const started = Date.now();
  const timeLeft = () => TIME_BUDGET_MS - (Date.now() - started);

  // Each phase is isolated: a failure in one (e.g. a row deleted mid-run) must not stop the others.
  const errors: Record<string, string> = {};
  const phase = async <T>(name: string, fn: () => Promise<T>): Promise<T | null> => {
    try { return await fn(); } catch (e) { errors[name] = describeError(e); console.error(`scheduler ${name} failed:`, errors[name]); return null; }
  };
  const automations = await phase("automations", () => runAutomations(db, timeLeft));
  const reminders = await phase("reminders", async () => {
    const { data, error } = await db.rpc("enqueue_birthday_reminders");
    if (error) throw error;
    return data ?? 0;
  });
  const dispatch = await phase("dispatch", () => dispatchDueMessages(db, timeLeft));
  const pushed = await phase("push", () => pushPendingNotifications(db));

  return json({ automations, reminders, dispatch, pushed, errors, ms: Date.now() - started });
}));

// ---------------------------------------------------------------------------
async function notify(db: SupabaseClient, userId: string, type: string, title: string, body: string,
  data: Record<string, unknown>, dedupeKey?: string) {
  const { data: profile } = await db.from("profiles").select("notification_prefs").eq("id", userId).single();
  if (profile?.notification_prefs?.[type] === false) return;
  await db.from("notifications").upsert(
    { user_id: userId, type, title, body, data, dedupe_key: dedupeKey ?? null },
    { onConflict: "user_id,dedupe_key", ignoreDuplicates: true },
  );
}

async function runAutomations(db: SupabaseClient, timeLeft: () => number) {
  const { data: targets, error } = await db.rpc("due_automation_targets");
  if (error) throw error;
  let created = 0, failed = 0, skipped = 0;

  for (const t of targets ?? []) {
    if (timeLeft() < 15_000) break; // leave time for dispatch; remaining targets run next minute
    try { await runOneAutomation(db, t) ? created++ : skipped++; } catch (e) {
      failed++; console.error("automation target failed", t.automation_id, describeError(e));
    }
  }
  return { due: targets?.length ?? 0, created, failed, skipped };
}

async function runOneAutomation(db: SupabaseClient, t: { automation_id: string; user_id: string; contact_id: string; occurrence_date: string }): Promise<boolean> {
  {
    // Claim the occurrence. The unique key makes duplicate execution impossible across overlapping runs.
    const { data: run, error: claimErr } = await db.from("automation_runs")
      .insert({ automation_id: t.automation_id, user_id: t.user_id, contact_id: t.contact_id,
                occurrence_date: t.occurrence_date, status: "running" })
      .select("id").single();
    if (claimErr) return false;

    const [{ data: a }, { data: c }] = await Promise.all([
      db.from("automations").select("*").eq("id", t.automation_id).single(),
      db.from("contacts").select("*").eq("id", t.contact_id).eq("user_id", t.user_id).single(),
    ]);
    if (!a || !c) {
      await db.from("automation_runs").update({ status: "skipped", error: "automation or contact removed" }).eq("id", run.id);
      return false;
    }

    try {
      const { data: profile } = await db.from("profiles").select("privacy_prefs").eq("id", t.user_id).single();
      const useNotes = profile?.privacy_prefs?.ai_use_notes !== false;
      const input = WishRequest.parse({
        action: "generate", recipient_name: c.name, relationship: c.relationship,
        personality: c.personality ?? undefined, interests: c.interests ?? [],
        memories: useNotes ? c.memories ?? undefined : undefined,
        language: a.language ?? c.language ?? "en", tone: a.tone, length: a.length,
        occasion: "birthday", variations: 1, template: a.template ?? undefined,
      });
      const result = await generateWishes(input);
      await db.from("ai_usage").insert({ user_id: t.user_id, action: "automation", success: true,
        input_tokens: result.usage.input_tokens, output_tokens: result.usage.output_tokens });

      const status = a.require_approval ? "pending_approval" : "scheduled";
      const { data: msg, error: msgErr } = await db.from("messages").insert({
        user_id: t.user_id, contact_id: c.id, automation_id: a.id, content: result.variations[0],
        tone: a.tone, length: a.length, language: input.language, channel: a.channel, status,
        scheduled_for: new Date().toISOString(), ai_generated: true, occasion: "birthday",
      }).select("id").single();
      if (msgErr) throw msgErr;

      await db.from("automation_runs").update({ status: "created", message_id: msg.id }).eq("id", run.id);
      await db.from("automations").update({ last_run_at: new Date().toISOString() }).eq("id", a.id);
      if (a.require_approval) {
        await notify(db, t.user_id, "approval_needed", `Approve ${c.name}'s birthday message`,
          `"${a.name}" drafted a wish. Review it before it's sent.`, { url: `/messages/${msg.id}`, message_id: msg.id },
          `approval:${msg.id}`);
      }
      return true;
    } catch (e) {
      const message = e instanceof HttpError ? e.message : "Unexpected error while drafting the message.";
      console.error("automation failed", t.automation_id, e instanceof Error ? e.message : e);
      await db.from("automation_runs").update({ status: "failed", error: message }).eq("id", run.id);
      await notify(db, t.user_id, "automation_failed", `Automation couldn't draft ${c.name}'s wish`, message,
        { url: `/automations/${a.id}`, automation_id: a.id }, `autofail:${run.id}`);
      throw e;
    }
  }
}

async function dispatchDueMessages(db: SupabaseClient, timeLeft: () => number) {
  const { data: claimed, error } = await db.rpc("claim_due_messages", { p_limit: 25 });
  if (error) throw error;
  let sent = 0, failed = 0, retrying = 0;

  for (const m of claimed ?? []) {
    try {
      const r = await dispatchOne(db, m, timeLeft);
      if (r === "sent") sent++; else if (r === "retrying") retrying++; else failed++;
    } catch (e) {
      // Crashed before/after the provider call: leave it for the stuck-"sending" sweep, which marks the outcome
      // unknown instead of risking a duplicate send.
      failed++; console.error("dispatch failed", m.id, describeError(e));
    }
  }
  return { claimed: claimed?.length ?? 0, sent, failed, retrying };
}

async function dispatchOne(db: SupabaseClient, m: any, timeLeft: () => number): Promise<"sent" | "retrying" | "failed"> {
  {
    const [{ data: c }, { data: p }] = await Promise.all([
      m.contact_id ? db.from("contacts").select("name, email, phone").eq("id", m.contact_id).eq("user_id", m.user_id).maybeSingle()
                   : Promise.resolve({ data: null }),
      db.from("profiles").select("full_name").eq("id", m.user_id).single(),
    ]);
    const name = c?.name ?? "your contact";

    // "in_app" = remind the user to send it themselves (share sheet). Not a delivery to the recipient.
    if (m.channel === "in_app") {
      await notify(db, m.user_id, "message_scheduled", `Time to send ${name}'s wish`,
        "Tap to open it and share it from your phone.", { url: `/messages/${m.id}`, message_id: m.id }, `remind:${m.id}`);
      await db.from("delivery_attempts").insert({ message_id: m.id, user_id: m.user_id, attempt: m.attempts,
        provider: "reminder", outcome: "accepted" });
      await db.from("messages").update({ status: "sent", provider: "reminder", sent_at: new Date().toISOString() }).eq("id", m.id);
      return "sent";
    }

    const result: SendResult = timeLeft() > 5_000
      ? await deliver({ id: m.id, channel: m.channel, content: m.content, recipientName: name,
          email: c?.email, phone: c?.phone, senderName: p?.full_name || undefined })
          .catch((e) => ({ outcome: "failed" as const, provider: m.channel, retryable: true,
            error: `Network error: ${e instanceof Error ? e.message.slice(0, 120) : "unknown"}` }))
      : { outcome: "failed" as const, provider: m.channel, retryable: true, error: "Scheduler time budget exhausted" };

    await db.from("delivery_attempts").insert({
      message_id: m.id, user_id: m.user_id, attempt: m.attempts, provider: result.provider,
      outcome: result.outcome, provider_message_id: result.providerMessageId ?? null, error: result.error ?? null,
    });

    if (result.outcome === "accepted") {
      await db.from("messages").update({
        status: "sent", provider: result.provider, provider_message_id: result.providerMessageId,
        sent_at: new Date().toISOString(), last_error: null,
      }).eq("id", m.id);
      await notify(db, m.user_id, "message_delivered", `Wish sent to ${name}`,
        `Your ${m.channel} message was accepted by the provider.`, { url: `/messages/${m.id}`, message_id: m.id }, `sent:${m.id}`);
      return "sent";
    } else if (result.retryable && m.attempts < m.max_attempts) {
      const backoffMin = 2 ** m.attempts; // 2, 4, 8 minutes
      await db.from("messages").update({
        status: "scheduled", last_error: result.error,
        next_attempt_at: new Date(Date.now() + backoffMin * 60_000).toISOString(),
      }).eq("id", m.id);
      return "retrying";
    } else {
      await db.from("messages").update({ status: "failed", provider: result.provider, last_error: result.error }).eq("id", m.id);
      await notify(db, m.user_id, "delivery_failed", `Couldn't send ${name}'s wish`,
        result.error ?? "Delivery failed.", { url: `/messages/${m.id}`, message_id: m.id }, `fail:${m.id}:${m.attempts}`);
      return "failed";
    }
  }
}

async function pushPendingNotifications(db: SupabaseClient) {
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { data: pending } = await db.from("notifications")
    .select("id, user_id, type, title, body, data")
    .is("pushed_at", null).gte("created_at", since).order("created_at").limit(200);
  if (!pending?.length) return 0;

  const userIds = [...new Set(pending.map((n) => n.user_id))];
  const [{ data: tokens }, { data: profiles }] = await Promise.all([
    db.from("push_tokens").select("token, user_id").in("user_id", userIds).is("disabled_at", null),
    db.from("profiles").select("id, notification_prefs").in("id", userIds),
  ]);
  const prefs = new Map((profiles ?? []).map((p) => [p.id, p.notification_prefs ?? {}]));

  const outgoing: PushMessage[] = [];
  for (const n of pending) {
    const pref = prefs.get(n.user_id) ?? {};
    if (pref.push_enabled === false || pref[n.type] === false) continue;
    for (const t of (tokens ?? []).filter((t) => t.user_id === n.user_id)) {
      outgoing.push({
        to: t.token, title: n.title, body: n.body,
        data: { ...n.data, notification_id: n.id },
        channelId: n.type.startsWith("birthday") ? "birthdays" : n.type === "approval_needed" ? "approvals" : "deliveries",
      });
    }
  }
  const tickets = await sendPush(outgoing);
  // Expired / uninstalled tokens: stop sending to them.
  const dead = outgoing.filter((_, i) => tickets[i]?.details?.error === "DeviceNotRegistered").map((m) => m.to);
  if (dead.length) await db.from("push_tokens").update({ disabled_at: new Date().toISOString() }).in("token", dead);

  await db.from("notifications").update({ pushed_at: new Date().toISOString() }).in("id", pending.map((n) => n.id));
  return outgoing.length;
}
