import {
  addDays, birthdayFallsOn, birthdayInYear, countdownLabel, currentAge, daysUntilBirthday, isValidBirthday, nextBirthday,
  todayInTimeZone, turningAge,
} from "../birthday";

const d = (year: number, month: number, day: number) => ({ year, month, day });

describe("TC024 birthday countdown", () => {
  it("counts days to a later birthday this year", () => expect(daysUntilBirthday({ month: 3, day: 10 }, d(2026, 3, 1))).toBe(9));
  it("is 0 on the day (TC025)", () => expect(daysUntilBirthday({ month: 3, day: 10 }, d(2026, 3, 10))).toBe(0));
  it("rolls past birthdays to next year", () => expect(daysUntilBirthday({ month: 1, day: 5 }, d(2026, 3, 1))).toBe(310));
  it("handles Dec 31 -> Jan 1 across the year boundary", () => expect(daysUntilBirthday({ month: 1, day: 1 }, d(2026, 12, 31))).toBe(1));
  it("labels", () => {
    expect(countdownLabel(0)).toBe("Today");
    expect(countdownLabel(1)).toBe("Tomorrow");
    expect(countdownLabel(5)).toBe("In 5 days");
  });
  it("ages", () => {
    expect(turningAge({ month: 3, day: 10, year: 1990 }, d(2026, 3, 1))).toBe(36);
    expect(currentAge({ month: 3, day: 10, year: 1990 }, d(2026, 3, 1))).toBe(35);
    expect(currentAge({ month: 3, day: 10, year: 1990 }, d(2026, 3, 10))).toBe(36);
    expect(turningAge({ month: 3, day: 10 }, d(2026, 3, 1))).toBeNull();
  });
});

describe("TC027 February 29", () => {
  it("is celebrated on Feb 28 in common years", () => {
    expect(birthdayInYear(2, 29, 2026)).toEqual(d(2026, 2, 28));
    expect(nextBirthday({ month: 2, day: 29 }, d(2026, 1, 10))).toEqual(d(2026, 2, 28));
  });
  it("is Feb 29 in leap years", () => expect(nextBirthday({ month: 2, day: 29 }, d(2027, 12, 1))).toEqual(d(2028, 2, 29)));
  it("century rules: 2100 not leap, 2000 leap", () => {
    expect(birthdayInYear(2, 29, 2100)).toEqual(d(2100, 2, 28));
    expect(birthdayInYear(2, 29, 2000)).toEqual(d(2000, 2, 29));
  });
  it("shows in the calendar on the right day", () => {
    expect(birthdayFallsOn({ month: 2, day: 29 }, d(2026, 2, 28))).toBe(true);
    expect(birthdayFallsOn({ month: 2, day: 29 }, d(2028, 2, 28))).toBe(false);
    expect(birthdayFallsOn({ month: 2, day: 29 }, d(2028, 2, 29))).toBe(true);
  });
  it("validation allows Feb 29 without a year, rejects it for a common year", () => {
    expect(isValidBirthday(2, 29)).toBe(true);
    expect(isValidBirthday(2, 29, 2001)).toBe(false);
    expect(isValidBirthday(4, 31)).toBe(false);
    expect(isValidBirthday(13, 1)).toBe(false);
  });
});

describe("TC028 time zone conversion", () => {
  const instant = new Date("2026-03-09T20:30:00Z"); // 02:00 Mar 10 in Kolkata, 13:30 Mar 9 in LA
  it("computes local 'today' per zone", () => {
    expect(todayInTimeZone("Asia/Kolkata", instant)).toEqual(d(2026, 3, 10));
    expect(todayInTimeZone("America/Los_Angeles", instant)).toEqual(d(2026, 3, 9));
    expect(todayInTimeZone("Pacific/Auckland", instant)).toEqual(d(2026, 3, 10));
  });
  it("the same instant can be birthday-today in one zone and tomorrow in another", () => {
    const b = { month: 3, day: 10 };
    expect(daysUntilBirthday(b, todayInTimeZone("Asia/Kolkata", instant))).toBe(0);
    expect(daysUntilBirthday(b, todayInTimeZone("America/Los_Angeles", instant))).toBe(1);
  });
  it("falls back to UTC for invalid zones", () => expect(todayInTimeZone("Not/AZone", instant)).toEqual(d(2026, 3, 9)));
  it("addDays crosses months and DST safely", () => {
    expect(addDays(d(2026, 3, 31), 1)).toEqual(d(2026, 4, 1));
    expect(addDays(d(2026, 3, 8), 1)).toEqual(d(2026, 3, 9));
    expect(addDays(d(2028, 2, 28), 1)).toEqual(d(2028, 2, 29));
  });
});
