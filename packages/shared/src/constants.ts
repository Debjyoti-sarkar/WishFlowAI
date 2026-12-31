import type { Channel, MessageLength, MessageStatus, MessageTone, Relationship } from "./types";

export const TONES: { id: MessageTone; label: string; emoji: string }[] = [
  { id: "heartfelt", label: "Heartfelt", emoji: "💖" },
  { id: "friendly", label: "Friendly", emoji: "😊" },
  { id: "funny", label: "Funny", emoji: "😂" },
  { id: "emotional", label: "Emotional", emoji: "🥹" },
  { id: "romantic", label: "Romantic", emoji: "🌹" },
  { id: "professional", label: "Professional", emoji: "💼" },
  { id: "creative", label: "Creative", emoji: "🎨" },
];
export const LENGTHS: { id: MessageLength; label: string }[] = [
  { id: "short", label: "Short" }, { id: "medium", label: "Medium" }, { id: "long", label: "Long" },
];
export const RELATIONSHIPS: { id: Relationship; label: string }[] = [
  { id: "family", label: "Family" }, { id: "friend", label: "Friend" }, { id: "partner", label: "Partner" },
  { id: "colleague", label: "Colleague" }, { id: "client", label: "Client" }, { id: "other", label: "Other" },
];
export const CHANNELS: { id: Channel; label: string; needs: "email" | "phone" | null; description: string }[] = [
  { id: "email", label: "Email", needs: "email", description: "Sent by email from WishFlow" },
  { id: "sms", label: "SMS", needs: "phone", description: "Sent as a text message" },
  { id: "whatsapp", label: "WhatsApp", needs: "phone", description: "Sent via WhatsApp Business" },
  { id: "in_app", label: "Remind me", needs: null, description: "We remind you; you send it yourself" },
];
export const LANGUAGES: { code: string; label: string }[] = [
  { code: "en", label: "English" }, { code: "hi", label: "Hindi" }, { code: "bn", label: "Bengali" },
  { code: "es", label: "Spanish" }, { code: "fr", label: "French" }, { code: "de", label: "German" },
  { code: "it", label: "Italian" }, { code: "pt", label: "Portuguese" }, { code: "ja", label: "Japanese" },
  { code: "zh", label: "Chinese" }, { code: "ar", label: "Arabic" }, { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" }, { code: "mr", label: "Marathi" }, { code: "ru", label: "Russian" },
];
export const languageLabel = (code: string) => LANGUAGES.find((l) => l.code === code)?.label ?? code;

export const STATUS_META: Record<MessageStatus, { label: string; tone: "neutral" | "info" | "warning" | "success" | "danger" }> = {
  draft: { label: "Draft", tone: "neutral" },
  pending_approval: { label: "Needs approval", tone: "warning" },
  scheduled: { label: "Scheduled", tone: "info" },
  sending: { label: "Sending", tone: "info" },
  sent: { label: "Sent", tone: "success" },
  delivered: { label: "Delivered", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const REMINDER_OPTIONS = [0, 1, 2, 3, 5, 7, 14, 30] as const;

export const TIMEZONES = [
  "UTC", "Asia/Kolkata", "Asia/Dhaka", "Asia/Kathmandu", "Asia/Karachi", "Asia/Dubai", "Asia/Riyadh",
  "Asia/Singapore", "Asia/Shanghai", "Asia/Hong_Kong", "Asia/Tokyo", "Asia/Seoul", "Asia/Jakarta", "Asia/Manila",
  "Asia/Bangkok", "Australia/Sydney", "Australia/Melbourne", "Australia/Perth", "Pacific/Auckland",
  "Europe/London", "Europe/Dublin", "Europe/Paris", "Europe/Berlin", "Europe/Madrid", "Europe/Rome",
  "Europe/Amsterdam", "Europe/Stockholm", "Europe/Warsaw", "Europe/Athens", "Europe/Istanbul", "Europe/Moscow",
  "Africa/Cairo", "Africa/Lagos", "Africa/Nairobi", "Africa/Johannesburg",
  "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Phoenix",
  "America/Anchorage", "Pacific/Honolulu", "America/Toronto", "America/Vancouver", "America/Mexico_City",
  "America/Bogota", "America/Lima", "America/Sao_Paulo", "America/Buenos_Aires", "America/Santiago",
] as const;
