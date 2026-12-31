import { Contact, Birthday, Message, DeliveryLog, CalendarStatus, AnalyticsMetrics, NotificationItem } from '@/types';
import { getDaysRemaining, getAge } from './utils';

export let mockContacts: Contact[] = [];
export let mockBirthdays: Birthday[] = [];
export let mockMessages: Message[] = [];
export let mockDeliveryLogs: DeliveryLog[] = [];

export let mockCalendarStatus: CalendarStatus = {
  isConnected: false,
};

export let mockNotifications: NotificationItem[] = [];

export let mockAnalyticsMetrics: AnalyticsMetrics = {
  totalSavedHours: 0,
  deliverySuccessRate: 100,
  totalMessagesSent: 0,
  scheduledMessagesCount: 0,
  channelDistribution: {
    email: 0,
    telegram: 0,
    whatsapp: 0,
  },
  monthlyBirthdays: [
    { month: 'Jan', count: 0 },
    { month: 'Feb', count: 0 },
    { month: 'Mar', count: 0 },
    { month: 'Apr', count: 0 },
    { month: 'May', count: 0 },
    { month: 'Jun', count: 0 },
    { month: 'Jul', count: 0 },
    { month: 'Aug', count: 0 },
    { month: 'Sep', count: 0 },
    { month: 'Oct', count: 0 },
    { month: 'Nov', count: 0 },
    { month: 'Dec', count: 0 },
  ],
  successHistory: [],
  timeSavedHistory: [],
};

// Simulation APIs
export const db = {
  getContacts: () => mockContacts,
  addContact: (contact: Contact) => {
    mockContacts = [contact, ...mockContacts];
    return contact;
  },
  updateContact: (id: string, updates: Partial<Contact>) => {
    mockContacts = mockContacts.map(c => c.id === id ? { ...c, ...updates } : c);
    return mockContacts.find(c => c.id === id);
  },
  deleteContact: (id: string) => {
    mockContacts = mockContacts.filter(c => c.id !== id);
    mockBirthdays = mockBirthdays.filter(b => b.contactId !== id);
    mockMessages = mockMessages.filter(m => m.contactId !== id);
  },
  
  getBirthdays: () => {
    return mockBirthdays.map(b => ({
      ...b,
      daysRemaining: getDaysRemaining(b.birthDate),
    })).sort((a, b) => a.daysRemaining - b.daysRemaining);
  },
  addBirthday: (birthday: Birthday) => {
    mockBirthdays = [...mockBirthdays, birthday];
    return birthday;
  },
  updateBirthday: (id: string, updates: Partial<Birthday>) => {
    mockBirthdays = mockBirthdays.map(b => b.id === id ? { ...b, ...updates } : b);
    return mockBirthdays.find(b => b.id === id);
  },
  deleteBirthday: (id: string) => {
    mockBirthdays = mockBirthdays.filter(b => b.id !== id);
  },
  
  getMessages: () => mockMessages,
  addMessage: (message: Message) => {
    mockMessages = [message, ...mockMessages];
    if (message.status === 'scheduled') {
      mockDeliveryLogs = [{
        id: `l-${Date.now()}`,
        messageId: message.id,
        contactName: message.contactName,
        channel: message.deliveryChannel,
        status: 'scheduled',
        timestamp: message.scheduledFor,
      }, ...mockDeliveryLogs];
    }
    return message;
  },
  updateMessage: (id: string, updates: Partial<Message>) => {
    mockMessages = mockMessages.map(m => m.id === id ? { ...m, ...updates } : m);
    
    const updated = mockMessages.find(m => m.id === id);
    if (updated) {
      if (updated.status === 'sent') {
        mockDeliveryLogs = mockDeliveryLogs.map(l => 
          l.messageId === id ? { ...l, status: 'delivered', timestamp: new Date().toISOString() } : l
        );
      } else if (updated.status === 'scheduled') {
        const hasLog = mockDeliveryLogs.some(l => l.messageId === id);
        if (!hasLog) {
          mockDeliveryLogs = [{
            id: `l-${Date.now()}`,
            messageId: id,
            contactName: updated.contactName,
            channel: updated.deliveryChannel,
            status: 'scheduled',
            timestamp: updated.scheduledFor,
          }, ...mockDeliveryLogs];
        }
      }
    }
    return updated;
  },
  
  getDeliveryLogs: () => mockDeliveryLogs,
  retryDelivery: (logId: string) => {
    mockDeliveryLogs = mockDeliveryLogs.map(l => {
      if (l.id === logId) {
        return { ...l, status: 'delivered', timestamp: new Date().toISOString(), errorMessage: undefined };
      }
      return l;
    });
    const log = mockDeliveryLogs.find(l => l.id === logId);
    if (log && log.messageId) {
      mockMessages = mockMessages.map(m => m.id === log.messageId ? { ...m, status: 'sent', sentAt: new Date().toISOString() } : m);
    }
    return true;
  },
  
  getCalendarStatus: () => mockCalendarStatus,
  syncCalendar: () => {
    mockCalendarStatus = {
      isConnected: true,
      lastSyncedAt: new Date().toISOString(),
      email: mockCalendarStatus.email || 'user@wishflow.ai',
    };
    return mockCalendarStatus;
  },
  disconnectCalendar: () => {
    mockCalendarStatus = {
      isConnected: false,
    };
    return mockCalendarStatus;
  },
  
  getNotifications: () => mockNotifications,
  markNotificationRead: (id: string) => {
    mockNotifications = mockNotifications.map(n => n.id === id ? { ...n, isRead: true } : n);
  },
  markAllNotificationsRead: () => {
    mockNotifications = mockNotifications.map(n => ({ ...n, isRead: true }));
  },
  
  getAnalytics: () => {
    const totalSent = mockMessages.filter(m => m.status === 'sent').length;
    const scheduled = mockMessages.filter(m => m.status === 'scheduled').length;
    const emailCount = mockMessages.filter(m => m.deliveryChannel === 'email').length;
    const telegramCount = mockMessages.filter(m => m.deliveryChannel === 'telegram').length;
    const whatsappCount = mockMessages.filter(m => m.deliveryChannel === 'whatsapp').length;
    
    return {
      ...mockAnalyticsMetrics,
      totalMessagesSent: totalSent,
      scheduledMessagesCount: scheduled,
      channelDistribution: {
        email: emailCount,
        telegram: telegramCount,
        whatsapp: whatsappCount,
      }
    };
  }
};
