import { parseCsv, toCsv } from "./csv";
import { isValidBirthday } from "./birthday";
import { normalizePhone } from "./validation";
import type { Contact, Relationship } from "./types";

export interface DuplicateMatch { contact: Pick<Contact, "id" | "name" | "email" | "phone">; reason: "email" | "phone" | "name" }

const norm = (s?: string | null) => (s ?? "").trim().toLowerCase().replace(/\s+/g, " ");

export function findDuplicates(
  candidate: { name: string; email?: string | null; phone?: string | null },
  existing: Pick<Contact, "id" | "name" | "email" | "phone">[],
  excludeId?: string,
): DuplicateMatch[] {
  const email = norm(candidate.email);
  const phone = candidate.phone ? normalizePhone(candidate.phone) : null;
  const name = norm(candidate.name);
  const out: DuplicateMatch[] = [];
  for (const c of existing) {
    if (c.id === excludeId) continue;
    if (email && norm(c.email) === email) out.push({ contact: c, reason: "email" });
    else if (phone && c.phone === phone) out.push({ contact: c, reason: "phone" });
    else if (name && norm(c.name) === name) out.push({ contact: c, reason: "name" });
  }
  return out;
}

export const CSV_HEADER = ["name", "email", "phone", "birthday", "relationship", "interests", "language", "notes", "timezone"];

/** Birthday column formats: YYYY-MM-DD, --MM-DD, MM-DD, DD/MM/YYYY. */
export function parseBirthday(raw: string): { month: number; day: number; year: number | null } | null {
  const s = raw.trim();
  if (!s) return null;
  let m: RegExpMatchArray | null;
  let out: { month: number; day: number; year: number | null } | null = null;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) out = { year: +m[1], month: +m[2], day: +m[3] };
  else if ((m = s.match(/^-{0,2}(\d{1,2})-(\d{1,2})$/))) out = { year: null, month: +m[1], day: +m[2] };
  else if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) out = { year: +m[3], month: +m[2], day: +m[1] };
  if (!out || !isValidBirthday(out.month, out.day, out.year)) return null;
  return out;
}

const RELS: Relationship[] = ["family", "friend", "partner", "colleague", "client", "other"];

export interface ImportRow {
  line: number;
  value?: {
    name: string; email: string | null; phone: string | null; birth_month: number | null; birth_day: number | null;
    birth_year: number | null; relationship: Relationship; interests: string[]; language: string; notes: string | null;
    timezone: string | null;
  };
  errors: string[];
  duplicateOf?: DuplicateMatch;
}

export function parseContactsCsv(text: string, existing: Pick<Contact, "id" | "name" | "email" | "phone">[]): ImportRow[] {
  const rows = parseCsv(text);
  if (!rows.length) return [];
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => header.indexOf(name);
  if (col("name") < 0) return [{ line: 1, errors: ['Missing required "name" column'] }];
  const seen: Pick<Contact, "id" | "name" | "email" | "phone">[] = [...existing];
  const strip = (v: string | undefined) => (v ?? "").trim().replace(/^'(?=[=+\-@])/, "");

  return rows.slice(1).map((r, i) => {
    const get = (name: string) => (col(name) >= 0 ? strip(r[col(name)]) : "");
    const errors: string[] = [];
    const name = get("name");
    if (!name) errors.push("Name is empty");
    const emailRaw = get("email").toLowerCase();
    const email = emailRaw && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailRaw) ? emailRaw : null;
    if (emailRaw && !email) errors.push(`Invalid email "${emailRaw}"`);
    const phoneRaw = get("phone");
    const phone = phoneRaw ? normalizePhone(phoneRaw) : null;
    if (phoneRaw && !phone) errors.push(`Phone "${phoneRaw}" must include country code (+...)`);
    const bdayRaw = get("birthday");
    const bday = bdayRaw ? parseBirthday(bdayRaw) : null;
    if (bdayRaw && !bday) errors.push(`Unrecognised birthday "${bdayRaw}" (use YYYY-MM-DD or MM-DD)`);
    const relRaw = get("relationship").toLowerCase() as Relationship;
    const relationship = RELS.includes(relRaw) ? relRaw : "friend";
    const row: ImportRow = { line: i + 2, errors };
    if (!errors.length) {
      row.value = {
        name, email, phone,
        birth_month: bday?.month ?? null, birth_day: bday?.day ?? null, birth_year: bday?.year ?? null,
        relationship,
        interests: get("interests").split(/[;|]/).map((s) => s.trim()).filter(Boolean).slice(0, 30),
        language: get("language") || "en",
        notes: get("notes") || null,
        timezone: get("timezone") || null,
      };
      const dup = findDuplicates({ name, email, phone }, seen)[0];
      if (dup) row.duplicateOf = dup;
      seen.push({ id: `csv-${i}`, name, email, phone });
    }
    return row;
  });
}

export function contactsToCsv(contacts: Contact[]): string {
  return toCsv(CSV_HEADER, contacts.map((c) => [
    c.name, c.email ?? "", c.phone ?? "",
    c.birth_month ? (c.birth_year
      ? `${c.birth_year}-${String(c.birth_month).padStart(2, "0")}-${String(c.birth_day).padStart(2, "0")}`
      : `--${String(c.birth_month).padStart(2, "0")}-${String(c.birth_day).padStart(2, "0")}`) : "",
    c.relationship, c.interests.join(";"), c.language, c.notes ?? "", c.timezone ?? "",
  ]));
}
