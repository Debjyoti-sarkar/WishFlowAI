import { supabase } from './supabase-client';
import { CalendarStatus } from '@/types';
import { db } from './mock-data';

const isSupabaseConfigured = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  return url && key && !url.includes('your-project-id');
};

export const calendarApi = {
  getStatus: async (): Promise<CalendarStatus> => {
    if (!isSupabaseConfigured()) {
      return db.getCalendarStatus();
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { isConnected: false };

    const { data, error } = await supabase
      .from('profiles')
      .select('google_calendar_connected, last_synced_at, email')
      .eq('id', user.id)
      .single();

    if (error || !data) return { isConnected: false };

    return {
      isConnected: data.google_calendar_connected || false,
      lastSyncedAt: data.last_synced_at || undefined,
      email: data.email || undefined,
    };
  },

  connect: async (): Promise<string> => {
    return 'https://accounts.google.com/o/oauth2/v2/auth?client_id=mock';
  },

  sync: async (): Promise<CalendarStatus> => {
    if (!isSupabaseConfigured()) {
      return db.syncCalendar();
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const lastSyncedAt = new Date().toISOString();
    const { data, error } = await supabase
      .from('profiles')
      .update({
        google_calendar_connected: true,
        last_synced_at: lastSyncedAt,
      })
      .eq('id', user.id)
      .select()
      .single();

    if (error) throw error;

    return {
      isConnected: true,
      lastSyncedAt,
      email: data.email,
    };
  },

  disconnect: async (): Promise<CalendarStatus> => {
    if (!isSupabaseConfigured()) {
      return db.disconnectCalendar();
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { error } = await supabase
      .from('profiles')
      .update({
        google_calendar_connected: false,
        last_synced_at: null,
      })
      .eq('id', user.id);

    if (error) throw error;

    return {
      isConnected: false,
    };
  },
};
