// Row types mirroring supabase/migrations (public schema).
export type Relationship = "family" | "friend" | "partner" | "colleague" | "client" | "other";
export type Channel = "email" | "sms" | "whatsapp" | "in_app";
export type MessageTone = "funny" | "emotional" | "romantic" | "professional" | "friendly" | "heartfelt" | "creative";
export type MessageLength = "short" | "medium" | "long";
export type MessageStatus =
  | "draft" | "pending_approval" | "scheduled" | "sending" | "sent" | "delivered" | "failed" | "cancelled";
export type NotificationType =
  | "birthday_today" | "birthday_tomorrow" | "birthday_upcoming" | "approval_needed" | "message_scheduled"
  | "message_delivered" | "delivery_failed" | "automation_failed" | "system";

export interface NotificationPrefs {
  birthday_today: boolean; birthday_tomorrow: boolean; birthday_upcoming: boolean; upcoming_days: number;
  approval_needed: boolean; message_scheduled: boolean; message_delivered: boolean; delivery_failed: boolean;
  automation_failed: boolean; push_enabled: boolean;
}
export interface AutomationPrefs {
  default_tone: MessageTone; default_channel: Channel; default_send_time: string; require_approval: boolean;
}

export interface Profile {
  id: string; full_name: string; avatar_url: string | null; timezone: string; language: string;
  theme: "system" | "light" | "dark"; onboarded_at: string | null;
  notification_prefs: NotificationPrefs; automation_prefs: AutomationPrefs;
  privacy_prefs: { ai_use_notes: boolean }; ai_daily_limit: number; created_at: string; updated_at: string;
}

export interface Contact {
  id: string; user_id: string; client_id: string | null; name: string; email: string | null; phone: string | null;
  birth_month: number | null; birth_day: number | null; birth_year: number | null;
  relationship: Relationship; interests: string[]; personality: string | null; memories: string | null;
  language: string; notes: string | null; preferred_channel: Channel; allowed_channels: Channel[];
  timezone: string | null; reminder_days: number[]; avatar_color: string; created_at: string; updated_at: string;
}

export interface Message {
  id: string; user_id: string; client_id: string | null; contact_id: string | null; automation_id: string | null;
  occasion: string; content: string; tone: MessageTone | null; length: MessageLength | null; language: string;
  channel: Channel; status: MessageStatus; scheduled_for: string | null; ai_generated: boolean; attempts: number;
  max_attempts: number; next_attempt_at: string | null; provider: string | null; provider_message_id: string | null;
  last_error: string | null; sent_at: string | null; delivered_at: string | null; created_at: string; updated_at: string;
  contact?: Pick<Contact, "id" | "name" | "avatar_color"> | null;
}

export interface DeliveryAttempt {
  id: number; message_id: string; attempt: number; provider: string;
  outcome: "accepted" | "delivered" | "failed" | "not_configured" | "unknown";
  provider_message_id: string | null; error: string | null; created_at: string;
}

export interface Automation {
  id: string; user_id: string; name: string; enabled: boolean; all_contacts: boolean; contact_ids: string[];
  relationships: Relationship[]; channel: Channel; tone: MessageTone; length: MessageLength; language: string | null;
  template: string | null; days_before: number; send_time: string; require_approval: boolean;
  last_run_at: string | null; created_at: string; updated_at: string;
}

export interface AutomationRun {
  id: number; automation_id: string; contact_id: string; occurrence_date: string;
  status: "running" | "created" | "failed" | "skipped"; message_id: string | null; error: string | null; created_at: string;
}

export interface AppNotification {
  id: string; user_id: string; type: NotificationType; title: string; body: string;
  data: { url?: string; contact_id?: string; message_id?: string; automation_id?: string };
  read_at: string | null; created_at: string;
}

export interface DashboardSummary {
  total_contacts: number; birthdays_today: number; birthdays_this_week: number; scheduled_messages: number;
  pending_approval: number; failed_messages: number; sent_this_month: number; unread_notifications: number;
  active_automations: number;
}

export interface WishResponse { variations: string[]; model: string; remaining_today: number }
