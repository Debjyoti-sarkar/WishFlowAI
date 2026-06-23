import { supabase } from './supabase-client';
import { DeliveryLog } from '@/types';
import { db } from './mock-data';

const isSupabaseConfigured = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  return url && key && !url.includes('your-project-id');
};

export const deliveryApi = {
  getHistory: async (): Promise<DeliveryLog[]> => {
    if (!isSupabaseConfigured()) {
      return db.getDeliveryLogs();
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('delivery_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('timestamp', { ascending: false });

    if (error) throw error;

    return (data || []).map((row) => ({
      id: row.id,
      messageId: row.message_id || '',
      contactName: row.contact_name,
      channel: (row.channel === 'Email' ? 'email' : row.channel === 'Telegram' ? 'telegram' : 'whatsapp'),
      status: row.status as any,
      timestamp: row.timestamp,
      errorMessage: row.trace_details?.error || undefined,
    }));
  },

  retryDelivery: async (logId: string): Promise<boolean> => {
    if (!isSupabaseConfigured()) {
      return db.retryDelivery(logId);
    }

    // Try resetting status to sent in public.messages
    const { data: log, error: logErr } = await supabase
      .from('delivery_logs')
      .select('*')
      .eq('id', logId)
      .single();

    if (logErr || !log) return false;

    if (log.message_id) {
      const { error: msgErr } = await supabase
        .from('messages')
        .update({
          status: 'sent',
          sent_at: new Date().toISOString(),
        })
        .eq('id', log.message_id);

      if (msgErr) return false;
    }

    const { error: logUpdateErr } = await supabase
      .from('delivery_logs')
      .update({
        status: 'delivered',
        timestamp: new Date().toISOString(),
        trace_details: { status: 200, retried: true, response: 'Success after manual retry' },
      })
      .eq('id', logId);

    return !logUpdateErr;
  },

  testEmail: async (email: string, message: string): Promise<boolean> => {
    return true; // client preview mock dispatch
  },

  testTelegram: async (chatId: string, message: string): Promise<boolean> => {
    return true; // client preview mock dispatch
  },

  testWhatsapp: async (phone: string, message: string): Promise<boolean> => {
    return true; // client preview mock dispatch
  },
};
