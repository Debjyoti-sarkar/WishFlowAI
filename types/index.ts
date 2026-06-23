export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  plan: 'free' | 'pro' | 'team';
  defaultTone: string;
  defaultLanguage: string;
  defaultSendTime: string; // e.g. "09:00"
  defaultChannel: 'email' | 'telegram' | 'whatsapp';
  approvalRequired: boolean;
  autoSendEnabled: boolean;
}

export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  relationship: 'friend' | 'family' | 'colleague' | 'client' | 'other';
  language: string; // e.g. "English", "Hindi", "Spanish"
  tags: string[];
  notes: string;
  avatarColor: string; // Tailwind color class or hex for placeholder
}

export interface Birthday {
  id: string;
  contactId: string;
  contactName: string;
  birthDate: string; // YYYY-MM-DD
  preferredChannel: 'email' | 'telegram' | 'whatsapp';
  isAutomated: boolean;
  status: 'active' | 'inactive';
  daysRemaining: number;
  age: number;
}

export type MessageStatus = 'draft' | 'pending_approval' | 'scheduled' | 'sent' | 'failed';

export interface Message {
  id: string;
  birthdayId: string;
  contactId: string;
  contactName: string;
  content: string;
  tone: string; // "warm", "funny", "professional", "poetic", "casual"
  language: string;
  status: MessageStatus;
  deliveryChannel: 'email' | 'telegram' | 'whatsapp';
  scheduledFor: string; // ISO DateTime
  sentAt?: string; // ISO DateTime
  lastUpdated: string; // ISO DateTime
}

export interface CalendarStatus {
  isConnected: boolean;
  lastSyncedAt?: string;
  email?: string;
}

export interface DeliveryLog {
  id: string;
  messageId: string;
  contactName: string;
  channel: 'email' | 'telegram' | 'whatsapp';
  status: 'scheduled' | 'sent' | 'delivered' | 'failed' | 'retrying';
  timestamp: string; // ISO DateTime
  errorMessage?: string;
}

export interface AnalyticsMetrics {
  totalSavedHours: number;
  deliverySuccessRate: number;
  totalMessagesSent: number;
  scheduledMessagesCount: number;
  channelDistribution: {
    email: number;
    telegram: number;
    whatsapp: number;
  };
  monthlyBirthdays: {
    month: string;
    count: number;
  }[];
  successHistory: {
    date: string;
    rate: number;
  }[];
  timeSavedHistory: {
    date: string;
    hours: number;
  }[];
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string; // ISO DateTime
  isRead: boolean;
  type: 'info' | 'success' | 'warning' | 'alert';
}
