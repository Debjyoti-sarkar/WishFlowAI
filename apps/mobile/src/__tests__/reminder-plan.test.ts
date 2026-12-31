import { planReminders } from "@/lib/reminder-plan";

const prefs = { push_enabled: true, birthday_today: true, birthday_tomorrow: true, birthday_upcoming: true, message_scheduled: true };
const c = (over: object = {}) => ({ id: "c1", name: "Priya", birth_month: 3, birth_day: 10, birth_year: 1990, reminder_days: [1, 0], ...over });

describe("on-device reminder planner", () => {
  const now = new Date(2026, 2, 1, 12, 0); // Mar 1 2026, noon local
  const today = { year: 2026, month: 3, day: 1 };

  it("plans day-before and on-the-day reminders at 09:00 local", () => {
    const plan = planReminders({ contacts: [c()], remindMessages: [], today, now, prefs });
    expect(plan.map((p) => [p.title, p.fireAt.getDate(), p.fireAt.getHours()])).toEqual([
      ["Priya's birthday is tomorrow", 9, 9],
      ["🎂 Priya's birthday is today", 10, 9],
    ]);
    expect(plan[1].body).toMatch(/turn 36/);
    expect(plan[0].url).toBe("/contacts/c1");
  });

  it("skips reminders in the past and outside the horizon", () => {
    const plan = planReminders({ contacts: [c({ birth_month: 3, birth_day: 1 }), c({ id: "c2", birth_month: 12, birth_day: 25 })], remindMessages: [], today, now, prefs });
    // Mar 1 09:00 already passed today (noon); Dec 25 is beyond 35 days
    expect(plan).toEqual([]);
  });

  it("handles reminders that fall before a new-year birthday", () => {
    const plan = planReminders({ contacts: [c({ birth_month: 1, birth_day: 2, reminder_days: [7] })], remindMessages: [],
      today: { year: 2026, month: 12, day: 20 }, now: new Date(2026, 11, 20, 12), prefs });
    expect(plan).toHaveLength(1);
    expect([plan[0].fireAt.getFullYear(), plan[0].fireAt.getMonth() + 1, plan[0].fireAt.getDate()]).toEqual([2026, 12, 26]);
  });

  it("honours notification preferences", () => {
    expect(planReminders({ contacts: [c()], remindMessages: [], today, now, prefs: { ...prefs, push_enabled: false } })).toEqual([]);
    const plan = planReminders({ contacts: [c()], remindMessages: [], today, now, prefs: { ...prefs, birthday_tomorrow: false } });
    expect(plan.map((p) => p.title)).toEqual(["🎂 Priya's birthday is today"]);
  });

  it("schedules 'Remind me' messages at their time and re-keys when rescheduled", () => {
    const at = new Date(2026, 2, 2, 8, 30).toISOString();
    const a = planReminders({ contacts: [], remindMessages: [{ id: "m1", scheduled_for: at, contactName: "Asha" }], today, now, prefs });
    expect(a[0]).toMatchObject({ title: "Time to send Asha's wish", url: "/messages/m1" });
    const b = planReminders({ contacts: [], remindMessages: [{ id: "m1", scheduled_for: new Date(2026, 2, 3).toISOString(), contactName: "Asha" }], today, now, prefs });
    expect(b[0].id).not.toBe(a[0].id);
  });

  it("caps the number of scheduled alarms", () => {
    const many = Array.from({ length: 100 }, (_, i) => c({ id: `c${i}`, birth_day: 5 + (i % 20) }));
    expect(planReminders({ contacts: many, remindMessages: [], today, now, prefs }).length).toBe(60);
  });
});
