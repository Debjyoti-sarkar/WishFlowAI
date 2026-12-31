import { z } from "zod";
import { isValidBirthday } from "./birthday";

const optionalText = (max: number) =>
  z.string().trim().max(max, `Must be ${max} characters or fewer`).optional().or(z.literal(""));

/** Normalise a phone number to E.164. Accepts spaces, dashes, brackets. Requires a leading + country code. */
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/[\s\-().]/g, "");
  const withPlus = digits.startsWith("00") ? "+" + digits.slice(2) : digits;
  return /^\+[1-9]\d{6,14}$/.test(withPlus) ? withPlus : null;
}

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");
export const passwordSchema = z.string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use 72 characters or fewer")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");

export const signInSchema = z.object({ email: emailSchema, password: z.string().min(1, "Enter your password") });
export const signUpSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name").max(120),
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
}).refine((v) => v.password === v.confirmPassword, { message: "Passwords don't match", path: ["confirmPassword"] });
export const resetPasswordSchema = z.object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { message: "Passwords don't match", path: ["confirmPassword"] });

export const contactFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").optional().or(z.literal("")),
  phone: z.string().trim().optional().or(z.literal(""))
    .refine((v) => !v || normalizePhone(v) !== null, "Use international format, e.g. +91 98765 43210"),
  birth_month: z.number().int().min(1).max(12).nullable(),
  birth_day: z.number().int().min(1).max(31).nullable(),
  birth_year: z.number().int().min(1900).max(new Date().getFullYear()).nullable(),
  relationship: z.enum(["family", "friend", "partner", "colleague", "client", "other"]),
  interests: z.array(z.string().trim().min(1).max(60)).max(30),
  personality: optionalText(500),
  memories: optionalText(2000),
  language: z.string().min(2).max(10),
  notes: optionalText(4000),
  preferred_channel: z.enum(["email", "sms", "whatsapp", "in_app"]),
  timezone: z.string().nullable(),
  reminder_days: z.array(z.number().int()).max(5),
}).superRefine((v, ctx) => {
  if ((v.birth_month == null) !== (v.birth_day == null)) {
    ctx.addIssue({ code: "custom", path: ["birth_day"], message: "Pick both month and day" });
  } else if (v.birth_month != null && !isValidBirthday(v.birth_month, v.birth_day!, v.birth_year)) {
    ctx.addIssue({ code: "custom", path: ["birth_day"], message: "That date doesn't exist" });
  }
  if (v.preferred_channel === "email" && !v.email) {
    ctx.addIssue({ code: "custom", path: ["email"], message: "Email is needed for the email channel" });
  }
  if ((v.preferred_channel === "sms" || v.preferred_channel === "whatsapp") && !v.phone) {
    ctx.addIssue({ code: "custom", path: ["phone"], message: "Phone is needed for SMS / WhatsApp" });
  }
});
export type ContactForm = z.infer<typeof contactFormSchema>;

/** Convert validated form values to a DB row payload. */
export function contactFormToRow(v: ContactForm) {
  return {
    name: v.name.trim(),
    email: v.email ? v.email : null,
    phone: v.phone ? normalizePhone(v.phone) : null,
    birth_month: v.birth_month, birth_day: v.birth_day, birth_year: v.birth_year,
    relationship: v.relationship,
    interests: [...new Set(v.interests.map((i) => i.trim()).filter(Boolean))],
    personality: v.personality || null, memories: v.memories || null, notes: v.notes || null,
    language: v.language, preferred_channel: v.preferred_channel,
    allowed_channels: [v.preferred_channel], timezone: v.timezone, reminder_days: v.reminder_days,
  };
}

export const automationFormSchema = z.object({
  name: z.string().trim().min(1, "Give the automation a name").max(80),
  enabled: z.boolean(),
  all_contacts: z.boolean(),
  contact_ids: z.array(z.string().uuid()),
  relationships: z.array(z.enum(["family", "friend", "partner", "colleague", "client", "other"])),
  channel: z.enum(["email", "sms", "whatsapp", "in_app"]),
  tone: z.enum(["funny", "emotional", "romantic", "professional", "friendly", "heartfelt", "creative"]),
  length: z.enum(["short", "medium", "long"]),
  language: z.string().nullable(),
  template: optionalText(2000),
  days_before: z.number().int().min(0).max(30),
  send_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM (24h)"),
  require_approval: z.boolean(),
}).refine((v) => v.all_contacts || v.contact_ids.length > 0 || v.relationships.length > 0, {
  message: "Choose who this applies to", path: ["contact_ids"],
});
export type AutomationForm = z.infer<typeof automationFormSchema>;

export const supportSchema = z.object({
  kind: z.enum(["question", "bug", "feedback", "privacy"]),
  subject: z.string().trim().min(3, "Add a short subject").max(140),
  body: z.string().trim().min(10, "Tell us a bit more (10+ characters)").max(5000),
});
export type SupportForm = z.infer<typeof supportSchema>;
