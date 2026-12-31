// POST /functions/v1/ai-wish — generate / rewrite / translate a wish for the signed-in user.
import { handler, HttpError, json } from "../_shared/http.ts";
import { adminClient, requireUser } from "../_shared/supabase.ts";
import { generateWishes, WishRequest } from "../_shared/ai.ts";

const PER_MINUTE_LIMIT = 10;

Deno.serve(handler(async (req) => {
  const { user } = await requireUser(req);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new HttpError(400, "invalid_json", "Request body must be JSON.");
  }
  const parsed = WishRequest.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new HttpError(400, "invalid_input", `${issue.path.join(".") || "input"}: ${issue.message}`);
  }
  const input = parsed.data;
  const db = adminClient();

  // ---- quota + rate limit -------------------------------------------------
  const { data: profile } = await db.from("profiles")
    .select("ai_daily_limit, privacy_prefs").eq("id", user.id).single();
  const dailyLimit = profile?.ai_daily_limit ?? 50;
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const minuteAgo = new Date(Date.now() - 60_000).toISOString();
  const [{ count: dayCount }, { count: minuteCount }] = await Promise.all([
    db.from("ai_usage").select("id", { count: "exact", head: true })
      .eq("user_id", user.id).eq("success", true).gte("created_at", since),
    db.from("ai_usage").select("id", { count: "exact", head: true })
      .eq("user_id", user.id).gte("created_at", minuteAgo),
  ]);
  if ((minuteCount ?? 0) >= PER_MINUTE_LIMIT) {
    throw new HttpError(429, "rate_limited", "You're generating very quickly. Please wait a minute.");
  }
  if ((dayCount ?? 0) >= dailyLimit) {
    throw new HttpError(429, "quota_exceeded", `You've used all ${dailyLimit} AI generations for today.`);
  }

  // ---- enrich from the user's own contact (ownership enforced by user_id filter) ----
  if (input.contact_id) {
    const { data: contact } = await db.from("contacts")
      .select("name, relationship, personality, interests, memories, notes")
      .eq("id", input.contact_id).eq("user_id", user.id).maybeSingle();
    if (!contact) throw new HttpError(404, "contact_not_found", "Contact not found.");
    const useNotes = profile?.privacy_prefs?.ai_use_notes !== false;
    input.personality ??= contact.personality ?? undefined;
    if (!input.interests.length) input.interests = contact.interests ?? [];
    if (useNotes) input.memories ??= contact.memories ?? undefined;
  }

  try {
    const result = await generateWishes(input);
    await db.from("ai_usage").insert({
      user_id: user.id, action: input.action, success: true,
      input_tokens: result.usage.input_tokens, output_tokens: result.usage.output_tokens,
    });
    return json({
      variations: result.variations,
      model: result.model,
      remaining_today: Math.max(0, dailyLimit - (dayCount ?? 0) - 1),
    });
  } catch (e) {
    // failed attempts count toward the per-minute limit but not the daily quota
    await db.from("ai_usage").insert({ user_id: user.id, action: input.action, success: false });
    throw e;
  }
}));
