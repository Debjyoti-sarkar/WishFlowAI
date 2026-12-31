#!/usr/bin/env bash
# Verifies the on-device reminder fallback (used when remote push isn't configured) on an EMULATOR.
#   scripts/verify-local-reminders.sh [emulator-serial]
set -uo pipefail
DEVICE="${1:-emulator-5554}"
[[ "$DEVICE" == emulator-* ]] || { echo "emulator only"; exit 2; }
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MAESTRO="${MAESTRO:-$HOME/.maestro/maestro/bin/maestro}"; export MAESTRO_CLI_NO_ANALYTICS=1
EMAIL="${E2E_EMAIL:-e2e@wishflow.test}"; PASS="${E2E_PASSWORD:-E2e-Passw0rd!}"
q() { docker exec supabase_db_wishflowai psql -U postgres -tAc "$1"; }
adb -s "$DEVICE" reverse tcp:55321 tcp:55321 >/dev/null
node "$ROOT/scripts/seed-e2e-user.mjs" >/dev/null
"$MAESTRO" --device "$DEVICE" test "$ROOT/.maestro/subflows/ensure_signed_in.yaml" -e E2E_EMAIL="$EMAIL" -e E2E_PASSWORD="$PASS" >/dev/null 2>&1 \
  || { echo "FAIL: could not sign in"; exit 1; }
UID_=$(q "select id from auth.users where email='$EMAIL'")
q "insert into contacts (user_id, name, birth_month, birth_day, reminder_days)
   select '$UID_', 'Local Reminder Lina', extract(month from d)::int, extract(day from d)::int, '{1,0}'
   from (select (now() at time zone 'Asia/Kolkata')::date + 3 as d) x" >/dev/null
q "insert into messages (user_id, content, channel, status, scheduled_for)
   values ('$UID_', 'Local reminder check', 'in_app', 'scheduled', now() + interval '2 minutes')" >/dev/null
adb -s "$DEVICE" shell am force-stop com.wishflowai.app
adb -s "$DEVICE" shell monkey -p com.wishflowai.app -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
sleep 25
alarms=$(adb -s "$DEVICE" shell dumpsys alarm | grep -c "com.wishflowai.app")
echo "scheduled alarms for app: $alarms (expect >= 3: birthday day-before + day-of + Remind-me)"
adb -s "$DEVICE" shell input keyevent KEYCODE_HOME    # background the app: the reminder must still appear
ok=0
for i in $(seq 1 30); do
  if adb -s "$DEVICE" shell dumpsys notification --noredact | grep -q "Time to send"; then ok=1; break; fi
  sleep 10
done
# the server tick runs once a minute, so it may dispatch shortly after the on-device alarm fires
for i in $(seq 1 12); do
  srv=$(q "select status from messages where content='Local reminder check' and user_id='$UID_'")
  [ "$srv" = "sent" ] && break; sleep 10
done
echo "server status of Remind-me message: $srv (expect sent)"
[ "$ok" = 1 ] && echo "PASS: 'Time to send' notification posted on device" || echo "FAIL: no reminder notification within 5 min"
[ "$alarms" -ge 3 ] && [ "$ok" = 1 ] && [ "$srv" = "sent" ]
