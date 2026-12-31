-- Live updates for the app: stream notification inserts and message status changes.
-- postgres_changes events are filtered by RLS, so a user only ever receives their own rows.
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.messages;
