-- pgTAP tests: run with `supabase test db`
begin;
create extension if not exists pgtap with schema extensions;
select plan(42);

-- ---------- fixtures: two users ----------
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values ('11111111-1111-1111-1111-111111111111', 'alice@test.dev', '{"full_name":"Alice","timezone":"Asia/Kolkata"}', 'authenticated', 'authenticated'),
       ('22222222-2222-2222-2222-222222222222', 'bob@test.dev', '{"full_name":"Bob","timezone":"Not/AZone"}', 'authenticated', 'authenticated');

select is((select full_name from profiles where id = '11111111-1111-1111-1111-111111111111'), 'Alice', 'profile auto-created on signup');
select is((select timezone from profiles where id = '11111111-1111-1111-1111-111111111111'), 'Asia/Kolkata', 'valid signup timezone kept');
select is((select timezone from profiles where id = '22222222-2222-2222-2222-222222222222'), 'UTC', 'invalid signup timezone falls back to UTC');

-- ---------- birthday math (TC024, TC027) ----------
select is(next_birthday(3, 10, '2026-03-01'), '2026-03-10'::date, 'next birthday later this year');
select is(next_birthday(3, 10, '2026-03-10'), '2026-03-10'::date, 'birthday today counts as today');
select is(next_birthday(1, 5, '2026-03-01'), '2027-01-05'::date, 'passed birthday rolls to next year');
select is(next_birthday(2, 29, '2026-01-10'), '2026-02-28'::date, 'Feb 29 => Feb 28 in non-leap year');
select is(next_birthday(2, 29, '2027-12-01'), '2028-02-29'::date, 'Feb 29 kept in leap year');
select is(next_birthday(2, 29, '2026-03-01'), '2027-02-28'::date, 'Feb 29 after Feb 28 rolls to next year');
select is(birthday_in_year(2, 29, 2100), '2100-02-28'::date, '2100 is not a leap year');
select is(birthday_in_year(2, 29, 2000), '2000-02-29'::date, '2000 is a leap year');

-- ---------- as Alice ----------
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select lives_ok($$insert into contacts (id, name, email, phone, birth_month, birth_day, birth_year, relationship)
  values ('aaaaaaaa-0000-0000-0000-000000000001', 'Carol', 'carol@x.com', '+919876543210', 2, 29, 1996, 'friend')$$, 'TC011 add contact');
select throws_ok($$insert into contacts (name, birth_month, birth_day) values ('Bad', 4, 31)$$, null, null, 'TC020 invalid date rejected');
select throws_ok($$insert into contacts (name, email) values ('Bad', 'not-an-email')$$, '23514', null, 'TC020 invalid email rejected');
select throws_ok($$insert into contacts (name, phone) values ('Bad', '12345')$$, '23514', null, 'TC020 non E.164 phone rejected');
select throws_ok($$insert into contacts (name, birth_month) values ('Bad', 3)$$, '23514', null, 'TC020 half birthday rejected');
select throws_ok($$insert into contacts (name) values ('   ')$$, '23514', null, 'TC020 blank name rejected');
select lives_ok($$update contacts set notes = 'likes jazz' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, 'TC012 edit contact');
select throws_ok($$insert into contacts (user_id, name) values ('22222222-2222-2222-2222-222222222222', 'Spoof')$$,
  '42501', null, 'TC079 cannot create contact for another user');
select throws_ok($$update profiles set ai_daily_limit = 9999 where id = auth.uid()$$, '42501', null, 'TC042 cannot raise own AI quota');

-- messages state machine
select lives_ok($$insert into messages (id, contact_id, content, status) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'Happy birthday!', 'pending_approval')$$, 'create pending message');
select throws_ok($$insert into messages (content, status) values ('x', 'sent')$$, '42501', null, 'client cannot create a sent message');
select throws_ok($$update messages set status = 'delivered' where id = 'bbbbbbbb-0000-0000-0000-000000000001'$$,
  '42501', null, 'client cannot fake delivery');
select throws_ok($$update messages set provider_message_id = 'fake' where id = 'bbbbbbbb-0000-0000-0000-000000000001'$$,
  '42501', null, 'client cannot set provider id');
select lives_ok($$update messages set status = 'scheduled', scheduled_for = now() + interval '1 day' where id = 'bbbbbbbb-0000-0000-0000-000000000001'$$, 'TC047/048 approve + schedule');
select lives_ok($$update messages set scheduled_for = now() + interval '2 days' where id = 'bbbbbbbb-0000-0000-0000-000000000001'$$, 'TC050 reschedule');
select throws_ok($$update messages set scheduled_for = now() - interval '1 day' where id = 'bbbbbbbb-0000-0000-0000-000000000001'$$,
  '22023', null, 'cannot schedule in the past');
select lives_ok($$update messages set status = 'cancelled' where id = 'bbbbbbbb-0000-0000-0000-000000000001'$$, 'TC049 cancel');
select throws_ok($$select retry_message('bbbbbbbb-0000-0000-0000-000000000001')$$, 'P0002', null, 'retry only from failed');

select lives_ok($$insert into automations (id, name, all_contacts, days_before, send_time, require_approval)
  values ('cccccccc-0000-0000-0000-000000000001', 'Friends', true, 0, '00:00', true)$$, 'TC043 create automation');
select lives_ok($$update automations set enabled = false where id = 'cccccccc-0000-0000-0000-000000000001'$$, 'TC045 disable automation');
select throws_ok($$insert into automations (name) values ('No target')$$, '23514', null, 'automation needs a target');

select is((dashboard_summary() ->> 'total_contacts')::int, 1, 'dashboard counts own contacts');

-- ---------- as Bob: cross-user isolation (TC079, TC085) ----------
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
select is((select count(*)::int from contacts), 0, 'TC079 Bob sees no Alice contacts');
select is((select count(*)::int from messages), 0, 'TC085 Bob sees no Alice messages');
select is((select count(*)::int from upcoming_birthdays), 0, 'TC085 view respects RLS');
update contacts set name = 'hacked' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
delete from contacts where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select throws_ok($$insert into messages (contact_id, content) values ('aaaaaaaa-0000-0000-0000-000000000001', 'x')$$,
  '42501', null, 'TC079 cannot attach another user''s contact');

-- ---------- anon has nothing ----------
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is((select count(*)::int from contacts), 0, 'TC080 anon sees no contacts');

reset role;
select is((select name from contacts where id = 'aaaaaaaa-0000-0000-0000-000000000001'), 'Carol', 'Bob''s update/delete had no effect');

-- ---------- scheduler: duplicate execution guard (TC051) ----------
insert into automation_runs (automation_id, user_id, contact_id, occurrence_date)
values ('cccccccc-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', '2027-02-28');
select throws_ok($$insert into automation_runs (automation_id, user_id, contact_id, occurrence_date)
values ('cccccccc-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-0000-0000-0000-000000000001', '2027-02-28')$$,
  '23505', null, 'TC051 same occurrence cannot run twice');

-- trusted server function may reset delivery fields
reset role;
update messages set status = 'failed' where id = 'bbbbbbbb-0000-0000-0000-000000000001';
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select lives_ok($$select retry_message('bbbbbbbb-0000-0000-0000-000000000001')$$, 'TC052 retry from failed via trusted RPC');
select is((select status::text from messages where id = 'bbbbbbbb-0000-0000-0000-000000000001'), 'scheduled', 'retry re-queues');
reset role;

select * from finish();
rollback;
