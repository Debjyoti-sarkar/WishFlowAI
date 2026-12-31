# WishFlow AI — Mobile Test Report

## Latest run — 2026-11-18 (round 3: full feature coverage + new features)

| Suite | Result |
|---|---|
| Database (pgTAP) | **42 / 42** |
| Edge Function units (Deno), all 4 functions type-checked | **13 / 13** |
| Backend integration (live local stack) | **21 / 21** (adds: "Remind me" reminder is created with default prefs) |
| Mobile Jest (unit, component, route, reminder planner, session validation) | **69 / 69** |
| Maestro on emulator, release APK, 13 flows (`scripts/run-e2e.sh`) | **13 / 13**: 12 passed in the full run (`e2e-emu-4`); flow 10 failed there on a timing issue and passed after the fix (re-run of 08 + 10) |
| On-device reminder fallback (`scripts/verify-local-reminders.sh`) | **Pass**: 6 alarms scheduled; "Time to send" notification posted with the app in the background; server dispatched `sent` |
| JS errors (logcat) / Edge Function errors during runs | 0 / 0 (the only server errors are the expected "AI writing is not configured") |
| Physical phone (OnePlus CPH2569, Android 15) | Installed and running over a USB tunnel. Maestro **can't run on ColorOS** (it kills the instrumentation process), so the automated suite runs on the emulator using the same APK |

New flows: `08` birthday today → Home hero → calendar, `09a` schedule → reschedule → cancel → schedule, `09b` real server dispatch + live status + notification center, `10` automation create/pause/enable/edit + server run in history, `11` dark mode, notification and privacy settings, FAQ, support ticket, `12` account deletion.

### New features
- **On-device reminder fallback:** when remote push isn't configured, birthday reminders (per contact's reminder days, 09:00 local) and "Remind me" messages are scheduled as local Android notifications, kept in sync and survive reboots.
- **Realtime updates:** message status changes and new notifications stream live (Supabase Realtime, RLS-filtered), with in-app banners.
- **Dead-session handling:** if the account was deleted elsewhere, the app signs out cleanly with an explanation instead of showing empty or endless-loading screens.
- **Automation history polls every 15 s** while open, so server runs appear without a manual refresh.

### Bugs found and fixed in this round
1. **"Remind me" reminded nobody:** the notification preference defaulted to off, so the scheduler skipped the reminder. Default fixed, existing untouched profiles migrated, integration test added.
2. **One bad row aborted the whole scheduler minute** for every user; errors were logged as `[object Object]`. Phases and items are now isolated, with readable error logs.
3. On-device alarms weren't re-planned after scheduling or rescheduling (missing refresh).
4. Settings screens showed an endless skeleton when the profile failed to load; they now have error states.
5. Raw route names ("settings/notifications") showed as screen titles while loading.
6. Raw "fetch failed: … canceled" errors; network failures now map to a plain message.
7. A type error in the scheduler (surfaced by type-checking every Edge Function).

### Incident (test tooling)
During the first attempt on the physical phone, the automated `12_delete_account` flow ran while the phone was signed in to the **owner's own account** and deleted it (local dev backend). Root cause: the flows assumed whoever was signed in was the test user. Fixes: every flow now asserts the test account's email before acting (and again right before deletion), and `run-e2e.sh` refuses to run on a physical device without `E2E_ALLOW_PHYSICAL_DEVICE=1`. The account was re-created and confirmed; its earlier local data (contacts/automation created during manual testing) could not be recovered.

---

Run date: 2026-11-18 · Branch: `main` (uncommitted working tree) · Build: `com.wishflowai.app` 1.0.0 (versionCode 1), release APK, preview profile, local backend.

## Summary

| Suite | Tool | Result |
|---|---|---|
| Database (RLS, birthday math, state machine, dedupe) | pgTAP — `supabase test db` | **42 / 42 passed** |
| Edge Function units (Claude client, providers) | Deno — `deno test` | **13 / 13 passed** |
| Backend integration (live local Supabase + Edge Functions) | Node `node:test` | **20 / 20 passed** |
| Mobile unit + component + route tests | Jest + RNTL + expo-router testing | **60 / 60 passed** (8 suites) |
| Android UI automation on emulator (release APK) | Maestro 2.12.1, API 36 x86_64 | **7 / 7 flows passed** (clean install) |
| Static | `tsc --noEmit`, `expo-doctor` | 0 errors · 20/20 checks |
| Bundle secret scan (TC082) | byte scan of `index.android.bundle` | no secrets found |

Nothing below is marked passed unless it ran and passed. **Not run** = no test executed; **Partial** = covered at one layer only.

## Test cases

Legend: DB = pgTAP · INT = backend integration · DENO = Edge Function unit · JEST = mobile Jest · E2E = Maestro on emulator · MAN = manual on emulator (screenshot)

### Authentication
| ID | Case | Status | Evidence |
|---|---|---|---|
| TC001 | Register | ✅ | INT (email confirmation required, no session until verified) |
| TC002 | Register existing email | ✅ | INT (no second account; app shows message) |
| TC003 | Login | ✅ | INT, E2E `02` |
| TC004 | Invalid credentials | ✅ | INT, JEST route test, E2E `02` |
| TC005 | Forgot password | ✅ | INT (recovery email received in local Mailpit) |
| TC006 | Reset password | ✅ Partial | INT (recovery token → new password → re-login). Device deep-link leg not automated |
| TC007 | Google OAuth | ❌ **Not run** | Google provider not configured. Verified on device that the button is disabled with an explanation |
| TC008 | Logout | ✅ | INT (refresh token revoked), E2E `07` |
| TC009 | Session restoration | ✅ | JEST, E2E `03` (app killed and relaunched → straight to Home) |
| TC010 | Unauthorized screen access | ✅ | JEST route test, E2E `07` (`wishflowai://contacts` while signed out → sign-in) |

### Contacts
| ID | Case | Status | Evidence |
|---|---|---|---|
| TC011 | Add | ✅ | DB, E2E `04` |
| TC012 | Edit | ✅ | DB, E2E `04` |
| TC013 | Delete | ✅ | E2E `04` (confirmation modal) |
| TC014 | Search | ✅ | E2E `04` (match + "No matches") |
| TC015 | Filter | ✅ Partial | E2E `04` exercises filters; filtered results not asserted |
| TC016 | Sort | ✅ Partial | E2E `04` switches sort; order not asserted |
| TC017 | Import CSV | ✅ Partial | JEST (parser, errors, dupes, round-trip). File picker on device not automated |
| TC018 | Export CSV | ✅ Partial | JEST (serializer, formula-injection guard). Share sheet not automated |
| TC019 | Duplicate detection | ✅ | JEST, E2E `04` (warning shown; a real email duplicate was caught during testing) |
| TC020 | Invalid contact info | ✅ | DB (constraints), JEST (schema), E2E `04` (name/email errors) |

### Birthdays
| ID | Case | Status | Evidence |
|---|---|---|---|
| TC021–TC023 | Create / edit / delete birthday | ✅ Partial | Birthday lives on the contact: DB (valid/invalid dates), JEST (form schema). Not set via picker in E2E |
| TC024 | Countdown | ✅ | JEST, DB |
| TC025 | Today's birthdays | ✅ | JEST, INT (today reminder created once) |
| TC026 | Upcoming | ✅ Partial | JEST (logic). Home list rendering not asserted |
| TC027 | Feb 29 | ✅ | JEST, DB (Feb 28 in common years; 2000/2100 rules; calendar placement) |
| TC028 | Time zones | ✅ | JEST (Kolkata/LA/Auckland same instant), server uses recipient-local time |
| TC029 | Calendar navigation | ✅ | JEST, E2E `03` (month/week/day) |
| TC030 | Reminder configuration | ✅ Partial | INT (server reminders + dedupe). UI chips not automated |

### AI
| ID | Case | Status | Evidence |
|---|---|---|---|
| TC031–TC033 | Generate / variations / tone | ⚠️ Partial | DENO with a **mocked** Claude client (request shape, prompt, parsing). **No real Claude call was made**: `ANTHROPIC_API_KEY` is not configured |
| TC034–TC035 | Translate / rewrite | ⚠️ Partial | DENO (mocked) |
| TC036 | Save | ✅ | E2E `05` (draft saved → message screen) |
| TC037 | Edit | ✅ | E2E `05` |
| TC038 | Copy | ✅ MAN | Screenshot shows the in-app "Copied" toast and Android's clipboard preview with the exact text. Maestro can't read the toast under the system clipboard overlay, so the E2E assertion is optional |
| TC039 | Missing API key | ✅ | DENO, INT, E2E `05` (clear error, no fake text) |
| TC040 | Provider timeout | ✅ | DENO |
| TC041 | Invalid AI response | ✅ | DENO (non-JSON, empty, wrong shape, refusal, truncation) |
| TC042 | Usage quota | ✅ | INT (daily quota + per-minute limit), DB (users can't raise quota) |

### Automation
| ID | Case | Status | Evidence |
|---|---|---|---|
| TC043 | Create | ✅ | DB, INT |
| TC044 | Edit | ❌ **Not run** | No automated test |
| TC045 | Disable | ✅ | DB, INT (disabled rule never runs) |
| TC046 | Enable | ❌ **Not run** separately | Enabled path covered by TC053 only |
| TC047–TC050 | Approve / schedule / cancel / reschedule | ✅ | DB (state machine, past-time rejection) |
| TC051 | Duplicate execution | ✅ | DB (unique), INT (two concurrent scheduler calls → one run) |
| TC052 | Retry failed | ✅ | DB, INT |
| TC053 | Server-side execution | ✅ Partial | INT + pg_cron observed calling the scheduler every minute. Only the **failure path** ran (no AI key → run failed + user notified). The success path with a real wish is untested |

### Notifications
| ID | Case | Status | Evidence |
|---|---|---|---|
| TC054 | Register token | ✅ | INT (RPC, token moves between accounts, deleted on logout), JEST |
| TC055 | Receive push | ❌ **Not run** | Needs EAS project + FCM credentials and a physical device |
| TC056 | Open notification | ✅ Partial | JEST (tap → screen, mark read, unsafe URLs rejected) |
| TC057 | Mark read | ✅ | INT (content can't be tampered with) |
| TC058 / TC059 | Permission denied / granted | ✅ | JEST, E2E `01` (Android 13+ dialog, shown only after the explanation) |
| TC060 | Expired token | ✅ Partial | DENO (DeviceNotRegistered detected). Server disable path not integration-tested |

### Offline
| ID | Case | Status | Evidence |
|---|---|---|---|
| TC061 / TC062 | Open offline, cached contacts | ✅ | E2E `06` (airplane mode, banner, cached list) |
| TC063 | Offline draft | ✅ Partial | JEST (queue/coalesce). E2E covers an offline **contact**, not a message draft |
| TC064 / TC065 | Reconnect + sync | ✅ | E2E `06` ("Pending sync" clears after reconnect) |
| TC066 | Conflict | ✅ | JEST (3-way merge, delete-elsewhere) |
| TC067 | No duplicate sync | ✅ | JEST (single in-flight run, idempotent creates) |

### Mobile UI
| ID | Case | Status | Evidence |
|---|---|---|---|
| TC068 / TC069 | Tabs / back button | ✅ | JEST, E2E `03` |
| TC070 | Forms | ✅ | JEST, E2E `02`, `04` |
| TC071 | Keyboard | ✅ Partial | Used throughout E2E; resize behaviour not asserted |
| TC072 | Modals | ✅ | JEST, E2E `04`, `07` |
| TC073 / TC074 | Dark / light | ✅ Partial | JEST (tokens switch). Dark mode not checked visually on device |
| TC075 / TC076 | Small / large screen | ❌ **Not run** | Only a Pixel 7-size AVD was tested |
| TC077 | Background / foreground | ✅ Partial | E2E `03` (kill + relaunch). Plain background → foreground not tested |
| TC078 | Deep links | ✅ | JEST, E2E `07` |

### Security
| ID | Case | Status | Evidence |
|---|---|---|---|
| TC079 | Cross-user contacts | ✅ | DB, INT (read/update/delete/attach blocked; AI endpoint rejects foreign contact) |
| TC080 | Unauthorized API | ✅ | INT (anon, forged JWT, wrong cron secret → 401) |
| TC081 | Secure token storage | ✅ | JEST (SecureStore only, chunked under 2 KB, cleared on removal) |
| TC082 | No bundled secrets | ✅ | Release bundle scan: no service-role key, Anthropic/Resend/Twilio keys or cron secret. Only the public anon key and API URL are present |
| TC083 | Input validation | ✅ | INT (Edge Function), DB constraints |
| TC084 | Rate limiting | ✅ | INT (AI per-minute + daily, support tickets 5/hour) |
| TC085 | RLS | ✅ | DB, INT |

## Bugs found by testing and fixed

1. **App stuck on splash.** Native splash was hidden in `onLayout`, which fires before the session is restored and never again. Moved to an effect on `ready`. Found only on the real APK.
2. **Splash logo clipped by the Android 12+ circular mask.** Replaced with the padded W mark.
3. **Toasts invisible in release builds.** Android draws by elevation, so the overlay sat under native-stack screens. Gave it elevation/zIndex.
4. **Signed-out deep links hit "Unmatched Route".** Added a root `index` redirect and moved Home to `/home`.
5. **Custom tab bar crashed on expo-router 58's new tab-bar API** (`navigateToTab` / `emitter`).
6. **New contacts defaulted to the Email channel**, so a name-only contact failed validation. Now defaults to "Remind me".
7. **Requests could hang forever on a stalled network** (RN `fetch` has no timeout). Added a 20 s timeout; reads/writes go straight to the offline cache/queue when NetInfo reports offline.
8. **Compose screen queried a message with an invalid UUID** when opened without `messageId`.
9. **`retry_message` was blocked by the message guard**, which checked the JWT role instead of the executing role. Fixed in the migration.
10. **Delete-account confirmation input rendered behind its modal.**
11. **Missing `expo-asset` peer dependency** (would break icons).
12. **Unneeded permissions merged from libraries** (biometric, launcher badges, install referrer, Wi-Fi state, boot receiver). Explicitly removed; the APK now declares 9 permissions.

## Known test-environment notes
- The emulator ran with software rendering on a 4-core host. System UI ANR dialogs were disabled (`hide_error_dialogs`) and animations turned off for stable automation.
- Maestro flows need a confirmed user: `node scripts/seed-e2e-user.mjs` (local only; it recreates the user, which clears earlier test data).
