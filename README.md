# WishFlow AI

AI-powered birthday automation: remember every birthday, write personal wishes with Claude, and deliver them on time by email, SMS or WhatsApp — scheduled and sent from the server, so it works even when your phone is off.

| | |
|---|---|
| **Android app** | `apps/mobile` — Expo SDK 58 / React Native 0.88 / Expo Router / TypeScript, native UI (no WebView). See [MOBILE_SETUP.md](MOBILE_SETUP.md) and [ANDROID_BUILD.md](ANDROID_BUILD.md). |
| **Backend** | `supabase/` — Postgres + RLS, Auth, Edge Functions (Claude wish generation, scheduler, delivery, account deletion), pg_cron. See [docs/BACKEND.md](docs/BACKEND.md). |
| **Shared** | `packages/shared` — birthday & time-zone math, Zod validation, CSV import/export, types. |
| **Web** | `apps/web` — the original Next.js frontend (unchanged; still uses its own mock-data layer). |

Test results and open items: [MOBILE_TEST_REPORT.md](MOBILE_TEST_REPORT.md).

## Quick start (local)
```bash
supabase start
cp supabase/functions/.env.example supabase/functions/.env   # add ANTHROPIC_API_KEY to enable AI
supabase functions serve --env-file supabase/functions/.env
cd apps/mobile && npm install && cp .env.example .env.local && npx expo run:android
```

## Web app
```bash
cd apps/web && npm install && npm run dev
```
