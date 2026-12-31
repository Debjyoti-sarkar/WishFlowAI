-- Local development only: wire pg_cron -> scheduler Edge Function.
-- Production: create these two Vault secrets by hand (see docs/BACKEND.md); never commit real values.
select vault.create_secret('http://supabase_kong_wishflowai:8000/functions/v1/scheduler', 'scheduler_url');
select vault.create_secret('local-dev-cron-secret', 'cron_secret');
