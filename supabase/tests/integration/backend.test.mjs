// Backend integration tests against the local Supabase stack (`supabase start` + `supabase functions serve`).
// Env: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET (defaults = local dev stack).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const status = JSON.parse(execSync("supabase status -o json 2>/dev/null", { cwd: new URL("../../..", import.meta.url).pathname }).toString());
const URL_ = process.env.SUPABASE_URL ?? status.API_URL;
const ANON = process.env.SUPABASE_ANON_KEY ?? status.ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? status.SERVICE_ROLE_KEY;
const CRON = process.env.CRON_SECRET ?? "local-dev-cron-secret";
const MAILPIT = status.MAILPIT_URL ?? status.INBUCKET_URL;

const admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });
const run = Date.now();
const pw = "Str0ng-Passw0rd!";
const users = {};

async function makeUser(tag, meta = {}) {
  const email = `${tag}-${run}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: pw, email_confirm: true, user_metadata: meta });
  if (error) throw error;
  const client = createClient(URL_, ANON, { auth: { persistSession: false } });
  const { error: e2 } = await client.auth.signInWithPassword({ email, password: pw });
  if (e2) throw e2;
  return { id: data.user.id, email, client };
}
const fn = async (name, body, token, headers = {}) => {
  const res = await fetch(`${URL_}/functions/v1/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: ANON, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
};
const tokenOf = async (u) => (await u.client.auth.getSession()).data.session.access_token;
const scheduler = () => fn("scheduler", {}, null, { "x-cron-secret": CRON });

// local "today" for a timezone, as month/day
function todayIn(tz) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, month: "numeric", day: "numeric" }).formatToParts(new Date());
  return { m: +parts.find((p) => p.type === "month").value, d: +parts.find((p) => p.type === "day").value };
}

before(async () => {
  users.alice = await makeUser("alice", { full_name: "Alice", timezone: "Asia/Kolkata" });
  users.bob = await makeUser("bob", { full_name: "Bob" });
});
after(async () => {
  for (const u of Object.values(users)) await admin.auth.admin.deleteUser(u.id).catch(() => {});
});

// ---------------- Authentication ----------------
test("TC001 register (email confirmation required)", async () => {
  const c = createClient(URL_, ANON, { auth: { persistSession: false } });
  const { data, error } = await c.auth.signUp({ email: `new-${run}@example.com`, password: pw });
  assert.equal(error, null);
  assert.equal(data.session, null, "no session until email verified");
  users.newbie = { id: data.user.id };
});

test("TC002 register with existing email does not create a second account", async () => {
  const c = createClient(URL_, ANON, { auth: { persistSession: false } });
  const { data } = await c.auth.signUp({ email: users.alice.email, password: pw });
  // Supabase returns an obfuscated user (no identities) to prevent email enumeration.
  assert.equal(data.user?.identities?.length ?? 0, 0);
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  assert.equal(list.users.filter((u) => u.email === users.alice.email).length, 1);
});

test("TC003/TC004 login success and invalid credentials", async () => {
  const c = createClient(URL_, ANON, { auth: { persistSession: false } });
  const ok = await c.auth.signInWithPassword({ email: users.alice.email, password: pw });
  assert.ok(ok.data.session?.access_token);
  const bad = await c.auth.signInWithPassword({ email: users.alice.email, password: "wrong-password" });
  assert.equal(bad.data.session, null);
  assert.match(bad.error.message, /invalid/i);
});

test("TC005 forgot password sends a recovery email", async () => {
  const c = createClient(URL_, ANON, { auth: { persistSession: false } });
  const { error } = await c.auth.resetPasswordForEmail(users.bob.email, { redirectTo: "wishflowai://reset-password" });
  assert.equal(error, null);
  await new Promise((r) => setTimeout(r, 1500));
  const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent("to:" + users.bob.email)}`);
  const mail = await res.json();
  assert.ok(mail.messages_count >= 1, "recovery email delivered to local mail server");
});

test("TC006 reset password (recovery session can update password)", async () => {
  const { data } = await admin.auth.admin.generateLink({ type: "recovery", email: users.bob.email });
  const c = createClient(URL_, ANON, { auth: { persistSession: false } });
  const { error } = await c.auth.verifyOtp({ type: "recovery", token_hash: data.properties.hashed_token });
  assert.equal(error, null);
  const upd = await c.auth.updateUser({ password: pw + "2" });
  assert.equal(upd.error, null);
  const relog = await createClient(URL_, ANON, { auth: { persistSession: false } })
    .auth.signInWithPassword({ email: users.bob.email, password: pw + "2" });
  assert.ok(relog.data.session);
  users.bob.client = createClient(URL_, ANON, { auth: { persistSession: false } });
  await users.bob.client.auth.signInWithPassword({ email: users.bob.email, password: pw + "2" });
});

test("TC008 logout revokes refresh token", async () => {
  const c = createClient(URL_, ANON, { auth: { persistSession: false } });
  const { data } = await c.auth.signInWithPassword({ email: users.alice.email, password: pw });
  const refresh = data.session.refresh_token;
  await c.auth.signOut({ scope: "local" }); // the app signs out this device only
  const c2 = createClient(URL_, ANON, { auth: { persistSession: false } });
  const { error } = await c2.auth.refreshSession({ refresh_token: refresh });
  assert.ok(error, "refresh token unusable after logout");
});

// ---------------- Security ----------------
test("TC080 unauthenticated API access is denied", async () => {
  const anon = createClient(URL_, ANON, { auth: { persistSession: false } });
  const { data } = await anon.from("contacts").select("*");
  assert.deepEqual(data, []);
  const r = await fn("ai-wish", { recipient_name: "x" });
  assert.equal(r.status, 401);
  const forged = await fn("ai-wish", { recipient_name: "x" }, "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.bad");
  assert.equal(forged.status, 401);
  const sched = await fn("scheduler", {}, null, { "x-cron-secret": "wrong" });
  assert.equal(sched.status, 401);
});

test("TC079 cross-user contact access is blocked through the API", async () => {
  const { data: c } = await users.alice.client.from("contacts")
    .insert({ name: "Secret Friend", email: "sf@example.com" }).select().single();
  const { data: peek } = await users.bob.client.from("contacts").select("*").eq("id", c.id);
  assert.deepEqual(peek, []);
  const { data: upd } = await users.bob.client.from("contacts").update({ name: "pwned" }).eq("id", c.id).select();
  assert.deepEqual(upd, []);
  const { data: still } = await users.alice.client.from("contacts").select("name").eq("id", c.id).single();
  assert.equal(still.name, "Secret Friend");
  // bob cannot request an AI wish using alice's contact
  const r = await fn("ai-wish", { recipient_name: "x", contact_id: c.id }, await tokenOf(users.bob));
  assert.ok([404, 503].includes(r.status));
  if (r.status === 404) assert.equal(r.body.error.code, "contact_not_found");
});

test("TC083 API input validation", async () => {
  const t = await tokenOf(users.alice);
  for (const bad of [{}, { recipient_name: "" }, { recipient_name: "A", tone: "evil" }, { recipient_name: "A", variations: 50 },
    { recipient_name: "A", action: "translate" }]) {
    const r = await fn("ai-wish", bad, t);
    assert.equal(r.status, 400, JSON.stringify(bad));
    assert.equal(r.body.error.code, "invalid_input");
  }
  const { error } = await users.alice.client.from("contacts").insert({ name: "X", phone: "555" });
  assert.ok(error);
});

test("TC039 AI without server key reports ai_not_configured (no fake text)", async (t) => {
  const r = await fn("ai-wish", { recipient_name: "Priya", tone: "funny" }, await tokenOf(users.alice));
  if (r.status === 200) {
    t.diagnostic("ANTHROPIC_API_KEY is configured locally — real generation succeeded");
    assert.ok(Array.isArray(r.body.variations) && r.body.variations.length > 0);
  } else {
    assert.equal(r.status, 503);
    assert.equal(r.body.error.code, "ai_not_configured");
    assert.equal(r.body.variations, undefined);
  }
});

test("TC042/TC084 AI quota and per-minute rate limit enforced server-side", async () => {
  const u = await makeUser("quota");
  users.quota = u;
  await admin.from("profiles").update({ ai_daily_limit: 2 }).eq("id", u.id);
  await admin.from("ai_usage").insert([{ user_id: u.id, action: "generate" }, { user_id: u.id, action: "generate" }]);
  let r = await fn("ai-wish", { recipient_name: "A" }, await tokenOf(u));
  assert.equal(r.status, 429);
  assert.equal(r.body.error.code, "quota_exceeded");
  await admin.from("ai_usage").delete().eq("user_id", u.id);
  await admin.from("profiles").update({ ai_daily_limit: 100 }).eq("id", u.id);
  await admin.from("ai_usage").insert(Array.from({ length: 10 }, () => ({ user_id: u.id, action: "generate", success: false })));
  r = await fn("ai-wish", { recipient_name: "A" }, await tokenOf(u));
  assert.equal(r.status, 429);
  assert.equal(r.body.error.code, "rate_limited");
});

test("support ticket rate limit (5/hour)", async () => {
  for (let i = 0; i < 5; i++) {
    const { error } = await users.bob.client.from("support_tickets")
      .insert({ kind: "question", subject: `Question ${i}`, body: "How do I import contacts from CSV?" });
    assert.equal(error, null);
  }
  const { error } = await users.bob.client.from("support_tickets")
    .insert({ kind: "question", subject: "One more", body: "How do I import contacts from CSV?" });
  assert.match(error.message, /Too many/);
});

// ---------------- Scheduler / automation ----------------
test("TC053/TC051 automation runs server-side exactly once per occurrence; honest failure without AI key", async () => {
  const { m, d } = todayIn("Asia/Kolkata");
  const { data: c } = await users.alice.client.from("contacts")
    .insert({ name: "Birthday Today", email: "bt@example.com", birth_month: m, birth_day: d, birth_year: 1990, reminder_days: [0] })
    .select().single();
  const { data: a } = await users.alice.client.from("automations")
    .insert({ name: "Everyone", contact_ids: [c.id], send_time: "00:00", days_before: 0, channel: "email" }).select().single();

  // two overlapping scheduler invocations
  const [r1, r2] = await Promise.all([scheduler(), scheduler()]);
  assert.equal(r1.status, 200); assert.equal(r2.status, 200);
  const { data: runs } = await admin.from("automation_runs").select("*").eq("automation_id", a.id);
  assert.equal(runs.length, 1, "exactly one run for the occurrence");

  const run = runs[0];
  if (run.status === "failed") {
    // No ANTHROPIC_API_KEY locally: the run fails loudly and notifies the user.
    assert.match(run.error, /not configured/i);
    const { data: notes } = await users.alice.client.from("notifications").select("type").eq("type", "automation_failed");
    assert.ok(notes.length >= 1);
  } else {
    assert.equal(run.status, "created");
    const { data: msg } = await users.alice.client.from("messages").select("*").eq("id", run.message_id).single();
    assert.equal(msg.status, "pending_approval");
    assert.equal(msg.ai_generated, true);
  }

  // a third run does nothing new
  await scheduler();
  const { data: runs2 } = await admin.from("automation_runs").select("id").eq("automation_id", a.id);
  assert.equal(runs2.length, 1);

  // birthday reminder notification created once (dedupe)
  const { data: rem } = await users.alice.client.from("notifications").select("*").eq("type", "birthday_today")
    .contains("data", { contact_id: c.id });
  assert.equal(rem.length, 1);
});

test("TC045 disabled automation does not run", async () => {
  const { m, d } = todayIn("Asia/Kolkata");
  const { data: c } = await users.alice.client.from("contacts")
    .insert({ name: "Disabled Target", birth_month: m, birth_day: d }).select().single();
  const { data: a } = await users.alice.client.from("automations")
    .insert({ name: "Off", contact_ids: [c.id], send_time: "00:00", enabled: false }).select().single();
  await scheduler();
  const { data: runs } = await admin.from("automation_runs").select("id").eq("automation_id", a.id);
  assert.equal(runs.length, 0);
});

test("dispatch never claims delivery without a provider; TC052 retry re-queues", async () => {
  const { data: c } = await users.alice.client.from("contacts")
    .insert({ name: "Email Person", email: "ep@example.com" }).select().single();
  const { data: msg } = await users.alice.client.from("messages").insert({
    contact_id: c.id, content: "Happy birthday!", channel: "email", status: "scheduled",
    scheduled_for: new Date().toISOString(),
  }).select().single();
  await scheduler();
  const { data: after1 } = await users.alice.client.from("messages").select("*").eq("id", msg.id).single();
  if (after1.status === "sent") {
    assert.ok(after1.provider_message_id, "sent only with a provider id");
  } else {
    assert.equal(after1.status, "failed");
    assert.match(after1.last_error, /not configured/i);
    const { data: attempts } = await users.alice.client.from("delivery_attempts").select("*").eq("message_id", msg.id);
    assert.equal(attempts[0].outcome, "not_configured");
    const { error } = await users.alice.client.rpc("retry_message", { p_id: msg.id });
    assert.equal(error, null);
    const { data: requeued } = await users.alice.client.from("messages").select("status, attempts").eq("id", msg.id).single();
    assert.equal(requeued.status, "scheduled");
    assert.equal(requeued.attempts, 0);
  }
});

test("in_app (remind me) channel creates a reminder notification", async () => {
  const { data: msg } = await users.alice.client.from("messages").insert({
    content: "Happy birthday!", channel: "in_app", status: "scheduled", scheduled_for: new Date().toISOString(),
  }).select().single();
  await scheduler();
  const { data: m } = await users.alice.client.from("messages").select("status, provider").eq("id", msg.id).single();
  assert.equal(m.status, "sent");
  assert.equal(m.provider, "reminder");
  // The reminder IS the delivery for this channel: it must reach the user with default preferences.
  const { data: notes } = await users.alice.client.from("notifications").select("type, title, data")
    .eq("type", "message_scheduled").contains("data", { message_id: msg.id });
  assert.equal(notes.length, 1, "reminder notification created with default prefs");
  assert.match(notes[0].title, /^Time to send/);
});

test("new profiles get Remind-me notifications on by default", async () => {
  const { data } = await users.bob.client.from("profiles").select("notification_prefs").single();
  assert.equal(data.notification_prefs.message_scheduled, true);
});

test("TC054 push token registration moves token between accounts", async () => {
  const token = `ExponentPushToken[test-${run}]`;
  assert.equal((await users.alice.client.rpc("register_push_token", { p_token: token, p_platform: "android", p_device: "Pixel" })).error, null);
  assert.equal((await users.alice.client.from("push_tokens").select("id").eq("token", token)).data.length, 1);
  await users.bob.client.rpc("register_push_token", { p_token: token, p_platform: "android", p_device: "Pixel" });
  assert.equal((await users.alice.client.from("push_tokens").select("id").eq("token", token)).data.length, 0);
  assert.equal((await users.bob.client.from("push_tokens").select("id").eq("token", token)).data.length, 1);
  // logout handling: client deletes its own token
  await users.bob.client.from("push_tokens").delete().eq("token", token);
  assert.equal((await admin.from("push_tokens").select("id").eq("token", token)).data.length, 0);
});

test("TC057 mark notification read; cannot tamper with content", async () => {
  const { data: n } = await admin.from("notifications")
    .insert({ user_id: users.bob.id, type: "system", title: "Hi", body: "Welcome" }).select().single();
  const { error } = await users.bob.client.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", n.id);
  assert.equal(error, null);
  const { error: e2 } = await users.bob.client.from("notifications").update({ title: "changed" }).eq("id", n.id);
  assert.ok(e2);
});

test("cron job is registered", async () => {
  const out = execSync(`docker exec supabase_db_wishflowai psql -U postgres -tAc "select schedule from cron.job where jobname='wishflow-scheduler'"`).toString().trim();
  assert.equal(out, "* * * * *");
});

test("account deletion removes all user data", async () => {
  const u = await makeUser("deleteme");
  await u.client.from("contacts").insert({ name: "To be removed" });
  const t = await tokenOf(u);
  const noConfirm = await fn("delete-account", {}, t);
  assert.equal(noConfirm.status, 400);
  const r = await fn("delete-account", { confirm: "DELETE" }, t);
  assert.equal(r.status, 200);
  const { data } = await admin.from("contacts").select("id").eq("user_id", u.id);
  assert.deepEqual(data, []);
  const { data: prof } = await admin.from("profiles").select("id").eq("id", u.id);
  assert.deepEqual(prof, []);
});
