# WishFlow AI — Backend (Supabase)

Everything server-side lives in `supabase/`:

| Path | What |
|---|---|
| `migrations/20261118000000_core_schema.sql` | Tables, enums, RLS policies, triggers (state-machine guards), RPCs, storage bucket, pg_cron job |
| `functions/ai-wish` | `POST` — generate / rewrite / translate wishes with Claude. Auth required, daily quota + 10/min rate limit |
| `functions/scheduler` | `POST` — called every minute by pg_cron. Runs automations, enqueues birthday reminders, dispatches due messages, sends push |
| `functions/delete-account` | `POST {"confirm":"DELETE"}` — deletes the caller's account + all data |
| `functions/twilio-status` | Twilio delivery-status webhook (signature-verified). The only path that marks a message **delivered** |
| `functions/_shared` | Claude client, delivery providers (Resend, Twilio, Expo push), HTTP helpers |
| `tests/database.test.sql` | pgTAP: RLS isolation, birthday math, state machine, dedupe (`supabase test db`) |
| `tests/integration` | Node integration tests against a running local stack (`npm test`) |
| `functions/tests` | Deno unit tests for AI + providers (`deno test`) |

## Data model

- `profiles` — 1:1 with `auth.users`, created by trigger on signup. Holds time zone, language, theme, notification/automation/privacy prefs, `ai_daily_limit` (users can't raise it).
- `contacts` — birthday is stored as `birth_month`/`birth_day`/optional `birth_year` (recurring annual; Feb 29 celebrated Feb 28 in common years via `birthday_in_year()`), contact details (E.164 phone), relationship, interests, personality, memories, preferred channel, own time zone, reminder offsets.
- `upcoming_birthdays` — `security_invoker` view computing `next_date`, `days_until`, `turning_age` relative to each owner's local today.
- `messages` — status machine `draft → pending_approval → scheduled → sending → sent → delivered` (+ `failed`, `cancelled`). Trigger `guard_message_write` blocks clients from writing delivery state (`sent`, `delivered`, provider ids, attempts). Client-generated UUIDs make offline creates idempotent.
- `delivery_attempts` — every provider call and its real outcome (`accepted`, `delivered`, `failed`, `not_configured`, `unknown`).
- `automations` + `automation_runs` — `unique(automation_id, contact_id, occurrence_date)` makes duplicate execution impossible even with overlapping scheduler runs.
- `notifications` — in-app notification center + push source; `unique(user_id, dedupe_key)`; users may only change `read_at`.
- `push_tokens` — Expo push tokens; `register_push_token()` moves a token to whoever is signed in on that device; dead tokens disabled on `DeviceNotRegistered`.
- `ai_usage` — quota/rate-limit ledger. `support_tickets` — rate-limited to 5/hour.

## Scheduling (never relies on the phone)

`pg_cron` runs `public.invoke_scheduler()` every minute, which `net.http_post`s the `scheduler` function with a shared secret read from **Vault** (`scheduler_url`, `cron_secret`). The scheduler:

1. `due_automation_targets()` → for each birthday that is `days_before` away in the **recipient's** time zone and past `send_time`: claims an `automation_runs` row (unique), generates one wish with Claude, inserts a `pending_approval` (or `scheduled`) message, notifies the user.
2. `enqueue_birthday_reminders()` → today / tomorrow / upcoming notifications per contact `reminder_days`, after 08:00 local, deduped.
3. `claim_due_messages()` → `FOR UPDATE SKIP LOCKED` claim → provider send → `sent` only with a provider message id; transient failures retry with backoff (2/4/8 min, max 3); permanent failures → `failed` + notification. Messages stuck in `sending` > 10 min become `failed` with "outcome unknown" — never silently re-sent, never assumed delivered.
4. Push: unsent notifications → Expo push (Android channels `birthdays`, `approvals`, `deliveries`), respecting per-type prefs.

## Production setup

```bash
supabase link --project-ref <ref>
supabase db push                                  # applies migrations
supabase secrets set --env-file supabase/functions/.env.production   # see supabase/functions/.env.example
supabase functions deploy ai-wish scheduler delete-account twilio-status
```

Then in the SQL editor (once — values are secrets, don't commit them):

```sql
select vault.create_secret('https://<ref>.supabase.co/functions/v1/scheduler', 'scheduler_url');
select vault.create_secret('<same value as CRON_SECRET>', 'cron_secret');
```

Auth (Dashboard › Authentication):
- URL configuration: add redirect URLs `wishflowai://**`.
- Email: confirmations ON; set up custom SMTP for production volume.
- Google provider: create an OAuth **Web** client in Google Cloud, paste client id/secret, authorized redirect `https://<ref>.supabase.co/auth/v1/callback`.

Providers (all optional; unconfigured channels fail with a clear reason instead of pretending):
- Email: `RESEND_API_KEY`, `EMAIL_FROM` (verified domain).
- SMS/WhatsApp: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_SMS_FROM`, `TWILIO_WHATSAPP_FROM`, `TWILIO_STATUS_CALLBACK_URL`.
- AI: `ANTHROPIC_API_KEY` (model defaults to `claude-opus-5-5`; override with `ANTHROPIC_MODEL`).
- Push: optional `EXPO_ACCESS_TOKEN`.

## Local development

```bash
supabase start            # ports 553xx (see supabase/config.toml)
cp supabase/functions/.env.example supabase/functions/.env   # add ANTHROPIC_API_KEY etc.
supabase functions serve --env-file supabase/functions/.env
supabase test db                                  # pgTAP
(cd supabase/tests/integration && npm i && npm test)
npx deno test --node-modules-dir=none --allow-env --allow-net supabase/functions/tests
```
`supabase/seed.sql` wires pg_cron to the local functions server automatically.
