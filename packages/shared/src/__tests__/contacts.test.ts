import { parseCsv, toCsv } from "../csv";
import { contactsToCsv, findDuplicates, parseBirthday, parseContactsCsv } from "../contacts";
import { contactFormSchema, normalizePhone, signUpSchema, automationFormSchema } from "../validation";
import type { Contact } from "../types";

const base: Contact = {
  id: "1", user_id: "u", client_id: null, name: "Priya Sharma", email: "priya@example.com", phone: "+919876543210",
  birth_month: 2, birth_day: 29, birth_year: 1996, relationship: "friend", interests: ["hiking", "jazz"], personality: null,
  memories: null, language: "en", notes: 'Says "hi", likes commas, and\nnewlines', preferred_channel: "email", allowed_channels: ["email"],
  timezone: "Asia/Kolkata", reminder_days: [1, 0], avatar_color: "violet", created_at: "", updated_at: "",
};

describe("CSV", () => {
  it("parses quotes, escaped quotes, CRLF and embedded newlines", () => {
    expect(parseCsv('a,b\r\n"x, y","he said ""hi""\nok"\r\n')).toEqual([["a", "b"], ["x, y", 'he said "hi"\nok']]);
  });
  it("neutralises formula injection but keeps phone numbers", () => {
    const out = toCsv(["v"], [["=HYPERLINK(1)"], ["+919876543210"], ["@cmd"]]);
    expect(out).toContain("'=HYPERLINK(1)");
    expect(out).toContain("\r\n+919876543210\r\n");
    expect(out).toContain("'@cmd");
  });
});

describe("TC017/TC018 import & export round-trip", () => {
  it("exports then re-imports the same contact", () => {
    const csv = contactsToCsv([base]);
    const rows = parseContactsCsv(csv, []);
    expect(rows).toHaveLength(1);
    expect(rows[0].errors).toEqual([]);
    expect(rows[0].value).toMatchObject({
      name: "Priya Sharma", email: "priya@example.com", phone: "+919876543210", birth_month: 2, birth_day: 29, birth_year: 1996,
      interests: ["hiking", "jazz"], notes: base.notes, timezone: "Asia/Kolkata",
    });
  });
  it("supports birthdays without a year", () => {
    expect(parseBirthday("--03-15")).toEqual({ month: 3, day: 15, year: null });
    expect(parseBirthday("03-15")).toEqual({ month: 3, day: 15, year: null });
    expect(parseBirthday("15/03/1990")).toEqual({ month: 3, day: 15, year: 1990 });
    expect(parseBirthday("2001-02-29")).toBeNull();
  });
  it("reports row errors with line numbers (TC020)", () => {
    const rows = parseContactsCsv("name,email,phone,birthday\n,a@b.co,,\nBob,bad-email,12345,2020-13-01\n", []);
    expect(rows[0]).toMatchObject({ line: 2, errors: ["Name is empty"] });
    expect(rows[1].errors).toHaveLength(3);
    expect(rows[1].value).toBeUndefined();
  });
  it("requires a name column", () => {
    expect(parseContactsCsv("email\na@b.co\n", [])[0].errors[0]).toMatch(/name/);
  });
});

describe("TC019 duplicate detection", () => {
  it("matches email (case-insensitive), phone (normalised) and name", () => {
    expect(findDuplicates({ name: "X", email: "PRIYA@example.com" }, [base])[0].reason).toBe("email");
    expect(findDuplicates({ name: "X", phone: "+91 98765-43210" }, [base])[0].reason).toBe("phone");
    expect(findDuplicates({ name: "  priya   sharma " }, [base])[0].reason).toBe("name");
    expect(findDuplicates({ name: "Someone Else" }, [base])).toEqual([]);
    expect(findDuplicates({ name: "Priya Sharma" }, [base], "1")).toEqual([]);
  });
  it("flags duplicates within the same CSV file", () => {
    const rows = parseContactsCsv("name,email\nA,a@x.co\nA2,a@x.co\n", []);
    expect(rows[0].duplicateOf).toBeUndefined();
    expect(rows[1].duplicateOf?.reason).toBe("email");
  });
});

describe("TC020/TC070 validation", () => {
  const valid = {
    name: "A", email: "", phone: "", birth_month: 4, birth_day: 30, birth_year: null, relationship: "friend" as const, interests: [],
    personality: "", memories: "", language: "en", notes: "", preferred_channel: "in_app" as const, timezone: null, reminder_days: [0],
  };
  it("accepts a minimal valid contact", () => expect(contactFormSchema.safeParse(valid).success).toBe(true));
  it("rejects impossible dates", () => expect(contactFormSchema.safeParse({ ...valid, birth_day: 31 }).success).toBe(false));
  it("rejects half a birthday", () => expect(contactFormSchema.safeParse({ ...valid, birth_day: null }).success).toBe(false));
  it("requires email for the email channel and phone for sms", () => {
    expect(contactFormSchema.safeParse({ ...valid, preferred_channel: "email" }).success).toBe(false);
    expect(contactFormSchema.safeParse({ ...valid, preferred_channel: "sms" }).success).toBe(false);
  });
  it("normalises phones to E.164", () => {
    expect(normalizePhone("+91 98765 43210")).toBe("+919876543210");
    expect(normalizePhone("0091-98765-43210")).toBe("+919876543210");
    expect(normalizePhone("9876543210")).toBeNull();
  });
  it("sign-up requires matching strong passwords", () => {
    expect(signUpSchema.safeParse({ fullName: "A", email: "a@b.co", password: "short", confirmPassword: "short" }).success).toBe(false);
    expect(signUpSchema.safeParse({ fullName: "A", email: "a@b.co", password: "Passw0rd!", confirmPassword: "Passw0rd?" }).success).toBe(false);
    expect(signUpSchema.safeParse({ fullName: "A", email: "a@b.co", password: "Passw0rd!", confirmPassword: "Passw0rd!" }).success).toBe(true);
  });
  it("automations need a target and a valid time", () => {
    const a = { name: "x", enabled: true, all_contacts: false, contact_ids: [], relationships: [], channel: "email" as const, tone: "funny" as const,
      length: "short" as const, language: null, template: "", days_before: 0, send_time: "09:00", require_approval: true };
    expect(automationFormSchema.safeParse(a).success).toBe(false);
    expect(automationFormSchema.safeParse({ ...a, all_contacts: true }).success).toBe(true);
    expect(automationFormSchema.safeParse({ ...a, all_contacts: true, send_time: "25:00" }).success).toBe(false);
  });
});
