// Pure planner for on-device reminders (used when remote push isn't available). Unit-tested.
import { addDays, nextBirthday, turningAge, type Contact, type LocalDate, type NotificationPrefs } from "@wishflow/shared";

export interface PlannedReminder {
  id: string;            // stable key so re-planning is idempotent
  fireAt: Date;          // device-local wall clock
  title: string;
  body: string;
  url: string;
  channelId: "birthdays" | "deliveries";
}

export interface PlanInput {
  contacts: Pick<Contact, "id" | "name" | "birth_month" | "birth_day" | "birth_year" | "reminder_days">[];
  remindMessages: { id: string; scheduled_for: string | null; contactName: string | null }[];
  today: LocalDate;               // "today" in the user's profile time zone
  now: Date;
  prefs: Partial<NotificationPrefs>;
  hour?: number;                  // local hour for birthday reminders
  horizonDays?: number;
  max?: number;                   // Android caps scheduled alarms per app; stay well below
}

export function planReminders(p: PlanInput): PlannedReminder[] {
  const hour = p.hour ?? 9;
  const horizon = p.horizonDays ?? 35;
  const out: PlannedReminder[] = [];
  if (p.prefs.push_enabled === false) return out;

  for (const c of p.contacts) {
    if (!c.birth_month || !c.birth_day) continue;
    const b = { month: c.birth_month, day: c.birth_day, year: c.birth_year };
    // consider this and next occurrence so reminders like "7 days before" a Jan 2 birthday still plan in late Dec
    const first = nextBirthday(b, p.today);
    const second = nextBirthday(b, addDays(first, 1));
    for (const occ of [first, second]) {
      for (const d of c.reminder_days ?? []) {
        const pref = d === 0 ? p.prefs.birthday_today : d === 1 ? p.prefs.birthday_tomorrow : p.prefs.birthday_upcoming;
        if (pref === false) continue;
        const day = addDays(occ, -d);
        const fireAt = new Date(day.year, day.month - 1, day.day, hour, 0, 0);
        if (fireAt <= p.now || fireAt.getTime() - p.now.getTime() > horizon * 86_400_000) continue;
        const age = turningAge(b, day);
        out.push({
          id: `bday:${c.id}:${occ.year}-${occ.month}-${occ.day}:${d}`,
          fireAt,
          title: d === 0 ? `🎂 ${c.name}'s birthday is today` : d === 1 ? `${c.name}'s birthday is tomorrow` : `${c.name}'s birthday is in ${d} days`,
          body: `${age ? `They turn ${age}. ` : ""}Tap to write a wish.`,
          url: `/contacts/${c.id}`,
          channelId: "birthdays",
        });
      }
    }
  }

  if (p.prefs.message_scheduled !== false) {
    for (const m of p.remindMessages) {
      if (!m.scheduled_for) continue;
      const fireAt = new Date(m.scheduled_for);
      if (fireAt <= p.now) continue;
      out.push({
        id: `remind:${m.id}:${m.scheduled_for}`, fireAt, channelId: "deliveries", url: `/messages/${m.id}`,
        title: `Time to send ${m.contactName ?? "your"}${m.contactName ? "'s" : ""} wish`,
        body: "Tap to open it and share it from your phone.",
      });
    }
  }

  const seen = new Set<string>();
  return out
    .filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)))
    .sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime())
    .slice(0, p.max ?? 60);
}
