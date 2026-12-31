# WishFlow AI — Mobile setup

Monorepo layout:

```
apps/web/          Next.js web app (restored from the original repo, unchanged)
apps/mobile/       Android app — Expo SDK 58, React Native 0.88, Expo Router, TypeScript
packages/shared/   Shared TS: birthday/time-zone math, validation (Zod), CSV, types, constants
supabase/          Postgres schema + RLS, Edge Functions (AI, scheduler, delivery), tests
docs/BACKEND.md    Backend architecture & production setup
```

## Prerequisites
- Node 20+ (tested with 22), npm
- JDK 17 or 21 (`JAVA_HOME`), Android SDK (platform 36, build-tools 36), `adb`
- Docker + Supabase CLI for the local backend
- For cloud builds: `npm i -g eas-cli` and an Expo account

## 1. Backend
See `docs/BACKEND.md`. For local development: `supabase start` then `supabase functions serve --env-file supabase/functions/.env`.

## 2. App configuration
`apps/mobile/.env.example` lists the only client config. Both values are public by design (RLS protects data):

| Variable | Example |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` (prod) · `http://10.0.2.2:55321` (emulator → local stack) · `http://<LAN-IP>:55321` (device → local stack) |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable key |
| `EAS_PROJECT_ID` | set by `eas init`; required for remote push tokens |

Never put service-role keys, the Anthropic key or provider credentials in the app — they live only in Supabase secrets.
Production builds refuse to start with an `http://` API URL; cleartext HTTP is only enabled for non-production builds that point at an `http://` backend.

## 3. Run in development
```bash
cd apps/mobile
npm install
cp .env.example .env.local    # fill in
npx expo run:android          # builds a dev client and installs it on the emulator/device
```

## 4. Tests
```bash
cd apps/mobile
npm run typecheck
npm test                      # Jest + React Native Testing Library + expo-router route tests
npx expo-doctor
# UI automation (emulator/device with the app installed, local backend running):
node scripts/seed-e2e-user.mjs                    # LOCAL ONLY — creates a confirmed test user
scripts/run-e2e.sh emulator-5554            # all 13 flows + logcat/function-log monitoring (seeds the test user)
scripts/verify-local-reminders.sh          # on-device reminder fallback check (emulator)
```

## 5. Push notifications on a physical device
1. `eas init` (writes the project id) and set `EAS_PROJECT_ID`.
2. Create a Firebase project, add Android app `com.wishflowai.app`, download `google-services.json`; set `GOOGLE_SERVICES_JSON=./google-services.json` (gitignored) or upload it as an EAS file secret.
3. Upload the FCM V1 service-account key to Expo: `eas credentials` › Android › Push Notifications.
Without these, the app still works and the in-app notification center shows everything; the settings screen explains why push isn't active.

## 6. Before public release
- Have counsel review the in-app Privacy Policy and Terms (`app/(app)/help/privacy.tsx`, `terms.tsx`) — they describe actual data handling but are not legal advice.
- Configure custom SMTP in Supabase Auth, Google OAuth, Resend/Twilio, and the Vault secrets for the scheduler.
