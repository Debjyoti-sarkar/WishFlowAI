-- "Remind me" messages are delivered *as* a notification to the user, so that notification must be on by default.
-- (It previously defaulted to off, which meant scheduled "Remind me" messages reminded nobody.)
alter table public.profiles alter column notification_prefs set default jsonb_build_object(
  'birthday_today', true, 'birthday_tomorrow', true, 'birthday_upcoming', true,
  'upcoming_days', 7, 'approval_needed', true, 'message_scheduled', true,
  'message_delivered', true, 'delivery_failed', true, 'automation_failed', true,
  'push_enabled', true
);
-- Existing profiles still carrying the old untouched default get the corrected value.
update public.profiles
   set notification_prefs = jsonb_set(notification_prefs, '{message_scheduled}', 'true')
 where notification_prefs ->> 'message_scheduled' = 'false'
   and updated_at = created_at;
