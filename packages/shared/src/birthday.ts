// Birthday date math shared by the mobile app (display) — mirrors the SQL functions
// public.birthday_in_year / public.next_birthday used server-side for scheduling.

export interface BirthdayParts { month: number; day: number; year?: number | null }

/** Calendar date without time; months are 1-12. */
export interface LocalDate { year: number; month: number; day: number }

export function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  return [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}

export function isValidBirthday(month: number, day: number, year?: number | null): boolean {
  if (!Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12 || day < 1) return false;
  // Without a year, Feb 29 is allowed (leap-year baby).
  return day <= daysInMonth(year ?? 2000, month);
}

/** Feb 29 birthdays are celebrated on Feb 28 in non-leap years. */
export function birthdayInYear(month: number, day: number, year: number): LocalDate {
  if (month === 2 && day === 29 && !isLeapYear(year)) return { year, month: 2, day: 28 };
  return { year, month, day };
}

export function compareDates(a: LocalDate, b: LocalDate): number {
  return a.year - b.year || a.month - b.month || a.day - b.day;
}

function toUtcMs(d: LocalDate): number {
  return Date.UTC(d.year, d.month - 1, d.day);
}

export function diffDays(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / 86_400_000);
}

export function addDays(d: LocalDate, n: number): LocalDate {
  const dt = new Date(toUtcMs(d) + n * 86_400_000);
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1, day: dt.getUTCDate() };
}

export function nextBirthday(b: BirthdayParts, today: LocalDate): LocalDate {
  const thisYear = birthdayInYear(b.month, b.day, today.year);
  return compareDates(thisYear, today) >= 0 ? thisYear : birthdayInYear(b.month, b.day, today.year + 1);
}

export function daysUntilBirthday(b: BirthdayParts, today: LocalDate): number {
  return diffDays(today, nextBirthday(b, today));
}

export function turningAge(b: BirthdayParts, today: LocalDate): number | null {
  if (!b.year) return null;
  return nextBirthday(b, today).year - b.year;
}

export function currentAge(b: BirthdayParts, today: LocalDate): number | null {
  if (!b.year) return null;
  const thisYear = birthdayInYear(b.month, b.day, today.year);
  return today.year - b.year - (compareDates(today, thisYear) < 0 ? 1 : 0);
}

/** "Today" in an IANA time zone (falls back to UTC for unknown zones). */
export function todayInTimeZone(timeZone: string, now: Date = new Date()): LocalDate {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
  }
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

/** Do two birthdays fall on a given date (taking Feb 29 -> Feb 28 into account)? */
export function birthdayFallsOn(b: BirthdayParts, date: LocalDate): boolean {
  const occ = birthdayInYear(b.month, b.day, date.year);
  return occ.month === date.month && occ.day === date.day;
}

export function countdownLabel(days: number): string {
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 7) return `In ${days} days`;
  if (days < 14) return "Next week";
  return `In ${days} days`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August",
  "September", "October", "November", "December"];

export function formatBirthday(b: BirthdayParts): string {
  return `${MONTHS[b.month - 1]} ${b.day}${b.year ? `, ${b.year}` : ""}`;
}

export function toISODate(d: LocalDate): string {
  return `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
}
