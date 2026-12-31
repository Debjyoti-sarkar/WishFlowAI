#!/usr/bin/env bash
# Full end-to-end run on a device/emulator against the LOCAL Supabase stack.
#   scripts/run-e2e.sh [device-serial] [out-dir]
# Captures, per flow: Maestro log + JUnit, device logcat (JS errors/crashes), and Edge Function log lines.
set -uo pipefail
DEVICE="${1:-$(adb devices | awk 'NR==2{print $1}')}"
OUT="${2:-./e2e-results/$(date +%Y%m%d-%H%M%S)}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MAESTRO="${MAESTRO:-$HOME/.maestro/maestro/bin/maestro}"
export MAESTRO_CLI_NO_ANALYTICS=1 JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}"
EMAIL="${E2E_EMAIL:-e2e@wishflow.test}"; PASS="${E2E_PASSWORD:-E2e-Passw0rd!}"
FLOWS=(01_first_launch_onboarding 02_sign_in_invalid_then_valid 03_tabs_and_back 04_contacts_crud_search
       05_compose_wish_and_draft 06_offline_contact_sync 07_deep_link_and_logout 08_birthday_today_calendar
       09a_message_schedule_lifecycle 09b_message_server_dispatch 10_automations 11_settings_support 12_delete_account)
# SAFETY: the suite wipes app data (onboarding flow) and deletes the test account (flow 12). Never run it on a
# personal phone by accident; physical devices need an explicit opt-in.
if [[ "$DEVICE" != emulator-* && "${E2E_ALLOW_PHYSICAL_DEVICE:-}" != "1" ]]; then
  echo "Refusing to run on physical device $DEVICE: the suite clears the app's data on it."
  echo "Sign out of any personal account first, then re-run with E2E_ALLOW_PHYSICAL_DEVICE=1."
  exit 2
fi
mkdir -p "$OUT"
# Builds made with EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:55321 reach the local stack through a USB/adb tunnel.
adb -s "$DEVICE" reverse tcp:55321 tcp:55321 >/dev/null
psql_local() { docker exec supabase_db_wishflowai psql -U postgres -tAc "$1"; }

node "$ROOT/scripts/seed-e2e-user.mjs" >/dev/null || { echo "seed failed"; exit 1; }
pass=0; fail=0
for f in "${FLOWS[@]}"; do
  if [ "$f" = "09b_message_server_dispatch" ]; then
    # fast-forward: make the message scheduled in 09a due now so pg_cron dispatches it on its next tick
    psql_local "update messages m set scheduled_for = now() from auth.users u
                where u.id = m.user_id and u.email = '$EMAIL' and m.status = 'scheduled'" >/dev/null
  fi
  adb -s "$DEVICE" logcat -c
  since=$(date -u +%Y-%m-%dT%H:%M:%S)
  "$MAESTRO" --device "$DEVICE" test ${MAESTRO_FLAGS:---no-reinstall-driver} "$ROOT/.maestro/flows/$f.yaml" -e E2E_EMAIL="$EMAIL" -e E2E_PASSWORD="$PASS" \
    --format junit --output "$OUT/$f.xml" --test-output-dir "$OUT/$f" > "$OUT/$f.log" 2>&1
  adb -s "$DEVICE" logcat -d -s ReactNativeJS:V AndroidRuntime:E > "$OUT/$f.logcat" 2>/dev/null
  docker logs --since "$since" supabase_edge_runtime_wishflowai > "$OUT/$f.functions.log" 2>&1
  failures=$(grep -oE 'failures="[0-9]+"' "$OUT/$f.xml" 2>/dev/null | head -1 | grep -oE '[0-9]+'); failures=${failures:-1}
  jsErr=$(grep -cE " E ReactNativeJS| E AndroidRuntime|FATAL" "$OUT/$f.logcat")
  fnErr=$(grep -E "\[Error\]|unhandled" "$OUT/$f.functions.log" | grep -vc "not configured")
  if [ "$failures" = "0" ]; then pass=$((pass+1)); s=PASS; else fail=$((fail+1)); s=FAIL; fi
  printf '%-36s %s  js-errors:%s  fn-errors:%s  %s\n' "$f" "$s" "$jsErr" "$fnErr" \
    "$(grep -oE 'message="[^"]{0,100}' "$OUT/$f.xml" 2>/dev/null | head -1 | sed 's/message="//')"
done
node "$ROOT/scripts/seed-e2e-user.mjs" >/dev/null   # 12 deletes the account; leave a fresh one behind
echo "RESULT: $pass passed, $fail failed  (artifacts: $OUT)"
