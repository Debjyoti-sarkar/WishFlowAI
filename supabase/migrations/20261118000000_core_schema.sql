-- WishFlow AI core schema
-- Every user-owned table is protected by RLS keyed on auth.uid().
-- Delivery state (sending/sent/delivered, provider ids) can only be written by the
-- service role (Edge Functions), never by clients — see guard_message_update().

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.message_status as enum (
  'draft', 'pending_approval', 'scheduled', 'sending', 'sent', 'delivered', 'failed', 'cancelled'
);
create type public.channel as enum ('email', 'sms', 'whatsapp', 'in_app');
create type public.message_tone as enum (
  'funny', 'emotional', 'romantic', 'professional', 'friendly', 'heartfelt', 'creative'
);
create type public.message_length as enum ('short', 'medium', 'long');
create type public.relationship as enum (
  'family', 'friend', 'partner', 'colleague', 'client', 'other'
);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- True when the statement executes as an end-user database role. Service role, direct DB access and
-- SECURITY DEFINER functions owned by postgres (e.g. retry_message) run as privileged roles.
create or replace function public.is_end_user() returns boolean
language sql stable as $$
  select current_user in ('authenticated', 'anon')
$$;

create or replace function public.is_valid_timezone(tz text) returns boolean
language sql stable as $$
  select exists (select 1 from pg_timezone_names where name = tz)
$$;

-- Birthday date in a given year. Feb 29 birthdays are celebrated on Feb 28 in non-leap years.
create or replace function public.birthday_in_year(p_month int, p_day int, p_year int) returns date
language sql immutable as $$
  select case
    when p_month = 2 and p_day = 29
         and not ((p_year % 4 = 0 and p_year % 100 <> 0) or p_year % 400 = 0)
      then make_date(p_year, 2, 28)
    else make_date(p_year, p_month, p_day)
  end
$$;

-- Next occurrence on or after p_from.
create or replace function public.next_birthday(p_month int, p_day int, p_from date) returns date
language sql immutable as $$
  select case
    when public.birthday_in_year(p_month, p_day, extract(year from p_from)::int) >= p_from
      then public.birthday_in_year(p_month, p_day, extract(year from p_from)::int)
    else public.birthday_in_year(p_month, p_day, extract(year from p_from)::int + 1)
  end
$$;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  avatar_url text,
  timezone text not null default 'UTC' check (public.is_valid_timezone(timezone)),
  language text not null default 'en' check (char_length(language) between 2 and 10),
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  onboarded_at timestamptz,
  notification_prefs jsonb not null default jsonb_build_object(
    'birthday_today', true, 'birthday_tomorrow', true, 'birthday_upcoming', true,
    'upcoming_days', 7, 'approval_needed', true, 'message_scheduled', false,
    'message_delivered', true, 'delivery_failed', true, 'automation_failed', true,
    'push_enabled', true
  ),
  automation_prefs jsonb not null default jsonb_build_object(
    'default_tone', 'heartfelt', 'default_channel', 'email', 'default_send_time', '09:00',
    'require_approval', true
  ),
  privacy_prefs jsonb not null default jsonb_build_object('ai_use_notes', true),
  ai_daily_limit int not null default 50 check (ai_daily_limit between 0 and 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Users cannot raise their own AI quota.
create or replace function public.guard_profile_update() returns trigger
language plpgsql as $$
begin
  if public.is_end_user() and new.ai_daily_limit is distinct from old.ai_daily_limit then
    raise exception 'ai_daily_limit is managed by the server' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, timezone, language)
  values (
    new.id,
    coalesce(left(new.raw_user_meta_data ->> 'full_name', 120), ''),
    case when public.is_valid_timezone(new.raw_user_meta_data ->> 'timezone')
      then new.raw_user_meta_data ->> 'timezone' else 'UTC' end,
    coalesce(nullif(left(new.raw_user_meta_data ->> 'language', 10), ''), 'en')
  )
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Contacts (a contact's birthday lives on the contact: one birthday per person)
-- ---------------------------------------------------------------------------
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid,                       -- offline-sync idempotency key
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (phone is null or phone ~ '^\+[1-9][0-9]{6,14}$'),   -- E.164
  birth_month smallint check (birth_month between 1 and 12),
  birth_day smallint check (birth_day between 1 and 31),
  birth_year smallint check (birth_year between 1900 and 2100),
  relationship public.relationship not null default 'friend',
  interests text[] not null default '{}' check (cardinality(interests) <= 30),
  personality text check (char_length(personality) <= 500),
  memories text check (char_length(memories) <= 2000),
  language text not null default 'en' check (char_length(language) between 2 and 10),
  notes text check (char_length(notes) <= 4000),
  preferred_channel public.channel not null default 'email',
  allowed_channels public.channel[] not null default '{email}',
  timezone text check (timezone is null or public.is_valid_timezone(timezone)),
  reminder_days int[] not null default '{1,0}'
    check (cardinality(reminder_days) <= 5 and reminder_days <@ array[0,1,2,3,5,7,14,30]),
  avatar_color text not null default 'violet',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint birthday_complete check ((birth_month is null) = (birth_day is null)),
  constraint birthday_valid check (
    birth_month is null
    or make_date(coalesce(birth_year, 2000), birth_month, birth_day) is not null
  ),
  unique (user_id, client_id)
);
-- make_date raises on invalid dates (e.g. Apr 31), so the check above rejects them.
create index contacts_user_idx on public.contacts (user_id, name);
create index contacts_birthday_idx on public.contacts (user_id, birth_month, birth_day);
create trigger contacts_updated_at before update on public.contacts
  for each row execute function public.set_updated_at();

-- Upcoming birthdays relative to each owner's local "today" (security_invoker => RLS applies).
create view public.upcoming_birthdays with (security_invoker = true) as
select
  c.id as contact_id, c.user_id, c.name, c.relationship, c.birth_month, c.birth_day, c.birth_year,
  c.avatar_color, c.preferred_channel, c.reminder_days,
  t.today,
  public.next_birthday(c.birth_month, c.birth_day, t.today) as next_date,
  public.next_birthday(c.birth_month, c.birth_day, t.today) - t.today as days_until,
  case when c.birth_year is not null
    then extract(year from public.next_birthday(c.birth_month, c.birth_day, t.today))::int - c.birth_year
  end as turning_age
from public.contacts c
join public.profiles p on p.id = c.user_id
cross join lateral (select (now() at time zone p.timezone)::date as today) t
where c.birth_month is not null;

-- ---------------------------------------------------------------------------
-- Automations
-- ---------------------------------------------------------------------------
create table public.automations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  enabled boolean not null default true,
  all_contacts boolean not null default false,
  contact_ids uuid[] not null default '{}',
  relationships public.relationship[] not null default '{}',
  channel public.channel not null default 'email',
  tone public.message_tone not null default 'heartfelt',
  length public.message_length not null default 'medium',
  language text,                                  -- null => contact's language
  template text check (char_length(template) <= 2000), -- optional guidance for the AI
  days_before int not null default 0 check (days_before between 0 and 30),
  send_time time not null default '09:00',
  require_approval boolean not null default true,
  last_run_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint has_target check (all_contacts or cardinality(contact_ids) > 0 or cardinality(relationships) > 0)
);
create index automations_enabled_idx on public.automations (enabled) where enabled;
create trigger automations_updated_at before update on public.automations
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Messages & delivery
-- ---------------------------------------------------------------------------
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid,
  contact_id uuid references public.contacts (id) on delete set null,
  automation_id uuid references public.automations (id) on delete set null,
  occasion text not null default 'birthday' check (char_length(occasion) <= 60),
  content text not null check (char_length(content) between 1 and 4000),
  tone public.message_tone,
  length public.message_length,
  language text not null default 'en',
  channel public.channel not null default 'email',
  status public.message_status not null default 'draft',
  scheduled_for timestamptz,
  ai_generated boolean not null default false,
  attempts int not null default 0,
  max_attempts int not null default 3,
  next_attempt_at timestamptz,
  provider text,
  provider_message_id text,
  last_error text,
  sent_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, client_id),
  constraint scheduled_needs_time check (status <> 'scheduled' or scheduled_for is not null)
);
create index messages_user_idx on public.messages (user_id, created_at desc);
create index messages_due_idx on public.messages (status, scheduled_for) where status = 'scheduled';
create trigger messages_updated_at before update on public.messages
  for each row execute function public.set_updated_at();

-- Clients may only perform user-level transitions; delivery state belongs to the server.
create or replace function public.guard_message_write() returns trigger
language plpgsql as $$
begin
  if not public.is_end_user() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'pending_approval', 'scheduled') then
      raise exception 'invalid initial status %', new.status using errcode = '42501';
    end if;
    new.attempts := 0; new.provider := null; new.provider_message_id := null;
    new.sent_at := null; new.delivered_at := null; new.last_error := null;
  else
    if new.provider is distinct from old.provider
       or new.provider_message_id is distinct from old.provider_message_id
       or new.sent_at is distinct from old.sent_at
       or new.delivered_at is distinct from old.delivered_at
       or new.attempts is distinct from old.attempts
       or new.max_attempts is distinct from old.max_attempts
       or new.user_id is distinct from old.user_id then
      raise exception 'delivery fields are managed by the server' using errcode = '42501';
    end if;
    if old.status in ('sending', 'sent', 'delivered') then
      raise exception 'message is already % and cannot be changed', old.status using errcode = '42501';
    end if;
    if new.status is distinct from old.status and not (
      (old.status = 'draft'            and new.status in ('pending_approval', 'scheduled', 'cancelled')) or
      (old.status = 'pending_approval' and new.status in ('scheduled', 'cancelled', 'draft')) or
      (old.status = 'scheduled'        and new.status in ('cancelled', 'draft', 'pending_approval')) or
      (old.status = 'failed'           and new.status in ('scheduled', 'cancelled', 'draft')) or
      (old.status = 'cancelled'        and new.status in ('draft', 'scheduled'))
    ) then
      raise exception 'invalid status transition % -> %', old.status, new.status using errcode = '42501';
    end if;
    if new.status = 'scheduled' and new.status is distinct from old.status then
      new.next_attempt_at := null;
      new.last_error := null;
    end if;
  end if;

  if new.status = 'scheduled' and new.scheduled_for < now() - interval '5 minutes'
     and (tg_op = 'INSERT' or new.scheduled_for is distinct from old.scheduled_for) then
    raise exception 'scheduled_for must not be in the past' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger messages_guard before insert or update on public.messages
  for each row execute function public.guard_message_write();

create table public.delivery_attempts (
  id bigint generated always as identity primary key,
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  attempt int not null,
  provider text not null,
  outcome text not null check (outcome in ('accepted', 'delivered', 'failed', 'not_configured', 'unknown')),
  provider_message_id text,
  error text,
  created_at timestamptz not null default now()
);
create index delivery_attempts_msg_idx on public.delivery_attempts (message_id, created_at desc);

create table public.automation_runs (
  id bigint generated always as identity primary key,
  automation_id uuid not null references public.automations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  occurrence_date date not null,
  status text not null default 'running' check (status in ('running', 'created', 'failed', 'skipped')),
  message_id uuid references public.messages (id) on delete set null,
  error text,
  created_at timestamptz not null default now(),
  unique (automation_id, contact_id, occurrence_date)   -- duplicate-execution guard
);
create index automation_runs_user_idx on public.automation_runs (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Notifications & push tokens
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in (
    'birthday_today', 'birthday_tomorrow', 'birthday_upcoming', 'approval_needed',
    'message_scheduled', 'message_delivered', 'delivery_failed', 'automation_failed', 'system'
  )),
  title text not null,
  body text not null,
  data jsonb not null default '{}',
  dedupe_key text,
  read_at timestamptz,
  pushed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unpushed_idx on public.notifications (created_at) where pushed_at is null;

-- Users may only toggle read_at.
create or replace function public.guard_notification_update() returns trigger
language plpgsql as $$
begin
  if public.is_end_user() and (
    new.type is distinct from old.type or new.title is distinct from old.title
    or new.body is distinct from old.body or new.data is distinct from old.data
    or new.user_id is distinct from old.user_id or new.pushed_at is distinct from old.pushed_at
  ) then
    raise exception 'only read_at can be changed' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger notifications_guard before update on public.notifications
  for each row execute function public.guard_notification_update();

create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  token text not null unique check (char_length(token) <= 255),
  platform text not null default 'android' check (platform in ('android', 'ios')),
  device_name text check (char_length(device_name) <= 120),
  disabled_at timestamptz,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- A device token moves to whoever is signed in on that device now.
create or replace function public.register_push_token(p_token text, p_platform text, p_device text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  insert into public.push_tokens (user_id, token, platform, device_name)
  values (auth.uid(), p_token, coalesce(p_platform, 'android'), left(p_device, 120))
  on conflict (token) do update
    set user_id = excluded.user_id, platform = excluded.platform, device_name = excluded.device_name,
        disabled_at = null, last_seen_at = now();
end $$;
revoke all on function public.register_push_token(text, text, text) from public, anon;
grant execute on function public.register_push_token(text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- AI usage (quota + rate limit), support tickets
-- ---------------------------------------------------------------------------
create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  action text not null,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  success boolean not null default true,
  created_at timestamptz not null default now()
);
create index ai_usage_user_idx on public.ai_usage (user_id, created_at desc);

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('question', 'bug', 'feedback', 'privacy')),
  subject text not null check (char_length(btrim(subject)) between 3 and 140),
  body text not null check (char_length(btrim(body)) between 10 and 5000),
  app_version text,
  device_info text,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create or replace function public.rate_limit_support() returns trigger
language plpgsql as $$
begin
  if (select count(*) from public.support_tickets
      where user_id = new.user_id and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many support requests. Please try again later.' using errcode = 'P0429';
  end if;
  return new;
end $$;
create trigger support_rate_limit before insert on public.support_tickets
  for each row execute function public.rate_limit_support();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.contacts enable row level security;
alter table public.automations enable row level security;
alter table public.messages enable row level security;
alter table public.delivery_attempts enable row level security;
alter table public.automation_runs enable row level security;
alter table public.notifications enable row level security;
alter table public.push_tokens enable row level security;
alter table public.ai_usage enable row level security;
alter table public.support_tickets enable row level security;

create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "own contacts" on public.contacts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own automations" on public.automations for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own messages" on public.messages for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own attempts read" on public.delivery_attempts for select to authenticated using (user_id = auth.uid());
create policy "own runs read" on public.automation_runs for select to authenticated using (user_id = auth.uid());

create policy "own notifications read" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "own notifications update" on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own notifications delete" on public.notifications for delete to authenticated using (user_id = auth.uid());

create policy "own tokens read" on public.push_tokens for select to authenticated using (user_id = auth.uid());
create policy "own tokens delete" on public.push_tokens for delete to authenticated using (user_id = auth.uid());

create policy "own ai usage read" on public.ai_usage for select to authenticated using (user_id = auth.uid());

create policy "own tickets" on public.support_tickets for select to authenticated using (user_id = auth.uid());
create policy "create own tickets" on public.support_tickets for insert to authenticated with check (user_id = auth.uid());

-- Contacts referenced by messages/automations must belong to the same user.
create or replace function public.guard_contact_ownership() returns trigger
language plpgsql as $$
begin
  if new.contact_id is not null and not exists (
    select 1 from public.contacts where id = new.contact_id and user_id = new.user_id
  ) then
    raise exception 'contact not found' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger messages_contact_owner before insert or update of contact_id on public.messages
  for each row execute function public.guard_contact_ownership();

create or replace function public.guard_automation_contacts() returns trigger
language plpgsql as $$
begin
  if exists (
    select 1 from unnest(new.contact_ids) cid
    where not exists (select 1 from public.contacts c where c.id = cid and c.user_id = new.user_id)
  ) then
    raise exception 'contact not found' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger automations_contact_owner before insert or update of contact_ids on public.automations
  for each row execute function public.guard_automation_contacts();

-- ---------------------------------------------------------------------------
-- RPCs used by the app
-- ---------------------------------------------------------------------------
create or replace function public.dashboard_summary() returns jsonb
language sql stable security invoker as $$
  select jsonb_build_object(
    'total_contacts', (select count(*) from public.contacts where user_id = auth.uid()),
    'birthdays_today', (select count(*) from public.upcoming_birthdays where user_id = auth.uid() and days_until = 0),
    'birthdays_this_week', (select count(*) from public.upcoming_birthdays where user_id = auth.uid() and days_until between 0 and 7),
    'scheduled_messages', (select count(*) from public.messages where user_id = auth.uid() and status = 'scheduled'),
    'pending_approval', (select count(*) from public.messages where user_id = auth.uid() and status = 'pending_approval'),
    'failed_messages', (select count(*) from public.messages where user_id = auth.uid() and status = 'failed'),
    'sent_this_month', (select count(*) from public.messages where user_id = auth.uid()
                          and status in ('sent', 'delivered') and sent_at >= date_trunc('month', now())),
    'unread_notifications', (select count(*) from public.notifications where user_id = auth.uid() and read_at is null),
    'active_automations', (select count(*) from public.automations where user_id = auth.uid() and enabled)
  )
$$;
grant execute on function public.dashboard_summary() to authenticated;

-- Retry: user puts a failed message back on the queue (server resets attempt counter).
create or replace function public.retry_message(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.messages
     set status = 'scheduled', scheduled_for = now(), attempts = 0, next_attempt_at = null, last_error = null
   where id = p_id and user_id = auth.uid() and status = 'failed';
  if not found then
    raise exception 'message not found or not in failed state' using errcode = 'P0002';
  end if;
end $$;
revoke all on function public.retry_message(uuid) from public, anon;
grant execute on function public.retry_message(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Scheduler support (service role only)
-- ---------------------------------------------------------------------------

-- Atomically claim due messages so concurrent scheduler runs never double-send.
create or replace function public.claim_due_messages(p_limit int default 25)
returns setof public.messages language plpgsql security definer set search_path = public as $$
begin
  -- A message stuck in "sending" means the worker died mid-send. The provider may or may not
  -- have accepted it, so mark it failed (never assume delivery, never blindly re-send).
  update public.messages
     set status = 'failed', last_error = 'Delivery outcome unknown (worker interrupted). Check with the recipient before retrying.'
   where status = 'sending' and updated_at < now() - interval '10 minutes';

  return query
  update public.messages m
     set status = 'sending', attempts = m.attempts + 1
   where m.id in (
     select id from public.messages
      where status = 'scheduled' and scheduled_for <= now()
        and (next_attempt_at is null or next_attempt_at <= now())
      order by scheduled_for
      limit p_limit
      for update skip locked
   )
  returning m.*;
end $$;
revoke all on function public.claim_due_messages(int) from public, anon, authenticated;

-- Birthday occurrences that an automation should act on right now.
create or replace function public.due_automation_targets()
returns table (
  automation_id uuid, user_id uuid, contact_id uuid, occurrence_date date
) language sql stable security definer set search_path = public as $$
  select a.id, a.user_id, c.id,
         public.next_birthday(c.birth_month, c.birth_day, (now() at time zone tz.zone)::date + a.days_before)
  from public.automations a
  join public.profiles p on p.id = a.user_id
  join public.contacts c on c.user_id = a.user_id and c.birth_month is not null
  cross join lateral (select coalesce(c.timezone, p.timezone) as zone) tz
  where a.enabled
    and (a.all_contacts or c.id = any (a.contact_ids) or c.relationship = any (a.relationships))
    -- birthday is exactly days_before days away in the recipient's local time zone
    and public.next_birthday(c.birth_month, c.birth_day, (now() at time zone tz.zone)::date)
        = (now() at time zone tz.zone)::date + a.days_before
    -- and the local send time has been reached
    and (now() at time zone tz.zone)::time >= a.send_time
    and not exists (
      select 1 from public.automation_runs r
       where r.automation_id = a.id and r.contact_id = c.id
         and r.occurrence_date = public.next_birthday(c.birth_month, c.birth_day, (now() at time zone tz.zone)::date)
    )
$$;
revoke all on function public.due_automation_targets() from public, anon, authenticated;

-- Birthday reminder notifications due now (idempotent via notifications.dedupe_key).
create or replace function public.enqueue_birthday_reminders() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.notifications (user_id, type, title, body, data, dedupe_key)
  select b.user_id,
         case when b.days_until = 0 then 'birthday_today'
              when b.days_until = 1 then 'birthday_tomorrow'
              else 'birthday_upcoming' end,
         case when b.days_until = 0 then '🎂 ' || b.name || '''s birthday is today'
              when b.days_until = 1 then b.name || '''s birthday is tomorrow'
              else b.name || '''s birthday is in ' || b.days_until || ' days' end,
         case when b.turning_age is not null then 'They turn ' || b.turning_age || '. ' else '' end
           || 'Tap to write a wish.',
         jsonb_build_object('url', '/contacts/' || b.contact_id, 'contact_id', b.contact_id),
         'bday:' || b.contact_id || ':' || b.next_date || ':' || b.days_until
  from public.upcoming_birthdays b
  join public.profiles p on p.id = b.user_id
  where b.days_until = any (b.reminder_days)
    and (now() at time zone p.timezone)::time >= time '08:00'
    and coalesce((p.notification_prefs ->> case when b.days_until = 0 then 'birthday_today'
                                               when b.days_until = 1 then 'birthday_tomorrow'
                                               else 'birthday_upcoming' end)::boolean, true)
  on conflict (user_id, dedupe_key) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.enqueue_birthday_reminders() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storage: avatars bucket, path = <uid>/<file>
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "avatar owner write" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar owner update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- Cron: invoke the scheduler Edge Function every minute.
-- URL and secret come from Vault (see supabase/seed.sql for local, docs/BACKEND.md for prod).
-- ---------------------------------------------------------------------------
create or replace function public.invoke_scheduler() returns void
language plpgsql security definer set search_path = public as $$
declare v_url text; v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'scheduler_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'cron_secret';
  if v_url is null or v_secret is null then
    raise warning 'scheduler not configured: set vault secrets scheduler_url and cron_secret';
    return;
  end if;
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
end $$;
revoke all on function public.invoke_scheduler() from public, anon, authenticated;

select cron.schedule('wishflow-scheduler', '* * * * *', $$select public.invoke_scheduler()$$);
