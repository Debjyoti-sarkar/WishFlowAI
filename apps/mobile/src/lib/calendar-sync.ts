// Export birthdays to a dedicated device calendar ("WishFlow Birthdays").
// Re-running replaces the calendar's events, so it is idempotent.
import * as Calendar from "expo-calendar";
import { Platform } from "react-native";
import { birthdayInYear, type Contact } from "@wishflow/shared";

const TITLE = "WishFlow Birthdays";

export async function requestCalendarPermission(): Promise<boolean> {
  const { status } = await Calendar.requestCalendarPermissionsAsync();
  return status === "granted";
}

async function findOrCreateCalendar(): Promise<string> {
  const cals = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const existing = cals.find((c) => c.title === TITLE);
  if (existing) return existing.id;
  const source = Platform.OS === "ios"
    ? (await Calendar.getDefaultCalendarAsync()).source
    : { isLocalAccount: true, name: "WishFlow AI", type: Calendar.SourceType.LOCAL ?? "LOCAL" };
  return Calendar.createCalendarAsync({
    title: TITLE, color: "#7C3AED", entityType: Calendar.EntityTypes.EVENT, name: "wishflow_birthdays",
    source: source as Calendar.Source, sourceId: (source as Calendar.Source).id, ownerAccount: "WishFlow AI",
    accessLevel: Calendar.CalendarAccessLevel.OWNER,
  });
}

export async function syncBirthdaysToCalendar(contacts: Contact[]): Promise<{ calendarId: string; events: number }> {
  if (!(await requestCalendarPermission())) throw new Error("Calendar permission was not granted.");
  const old = (await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)).find((c) => c.title === TITLE);
  if (old) await Calendar.deleteCalendarAsync(old.id);
  const calendarId = await findOrCreateCalendar();
  const thisYear = new Date().getFullYear();
  let events = 0;
  for (const c of contacts) {
    if (!c.birth_month || !c.birth_day) continue;
    const title = `🎂 ${c.name}'s birthday`;
    if (c.birth_month === 2 && c.birth_day === 29) {
      // Yearly rules on Feb 29 only fire in leap years: add explicit dates (Feb 28 in common years).
      for (let y = thisYear; y < thisYear + 8; y++) {
        const d = birthdayInYear(2, 29, y);
        await Calendar.createEventAsync(calendarId, { title, allDay: true, startDate: new Date(y, d.month - 1, d.day),
          endDate: new Date(y, d.month - 1, d.day + 1), timeZone: "UTC" });
        events++;
      }
      continue;
    }
    await Calendar.createEventAsync(calendarId, {
      title, allDay: true, timeZone: "UTC",
      startDate: new Date(thisYear, c.birth_month - 1, c.birth_day),
      endDate: new Date(thisYear, c.birth_month - 1, c.birth_day + 1),
      recurrenceRule: { frequency: Calendar.Frequency.YEARLY },
      alarms: [{ relativeOffset: -24 * 60 }],
    });
    events++;
  }
  return { calendarId, events };
}

export async function removeCalendar() {
  const cal = (await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)).find((c) => c.title === TITLE);
  if (cal) await Calendar.deleteCalendarAsync(cal.id);
}
