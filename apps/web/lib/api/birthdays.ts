import { supabase } from './supabase-client';
import { Birthday } from '@/types';
import { db } from './mock-data';
import { getDaysRemaining, getAge } from './utils';

const isSupabaseConfigured = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  return url && key && !url.includes('your-project-id');
};

export const birthdaysApi = {
  getUpcomingBirthdays: async (): Promise<Birthday[]> => {
    if (!isSupabaseConfigured()) {
      return db.getBirthdays();
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('birthdays')
      .select('*, contacts ( name )')
      .eq('user_id', user.id);

    if (error) throw error;

    return (data || [])
      .map((row: any) => {
        const contactName = row.contacts?.name || 'Unknown Contact';
        return {
          id: row.id,
          contactId: row.contact_id,
          contactName,
          birthDate: row.birth_date,
          preferredChannel: row.preferred_channel as any,
          isAutomated: row.is_automated,
          status: row.status as any,
          daysRemaining: getDaysRemaining(row.birth_date),
          age: getAge(row.birth_date),
        };
      })
      .sort((a, b) => a.daysRemaining - b.daysRemaining);
  },

  addBirthday: async (birthday: Omit<Birthday, 'id' | 'daysRemaining' | 'age'>): Promise<Birthday> => {
    if (!isSupabaseConfigured()) {
      const id = `b-${Date.now()}`;
      const newBirthday: Birthday = {
        ...birthday,
        id,
        daysRemaining: getDaysRemaining(birthday.birthDate),
        age: getAge(birthday.birthDate),
      };
      return db.addBirthday(newBirthday);
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('birthdays')
      .insert({
        user_id: user.id,
        contact_id: birthday.contactId,
        birth_date: birthday.birthDate,
        preferred_channel: birthday.preferredChannel,
        is_automated: birthday.isAutomated,
        status: birthday.status,
      })
      .select('*, contacts ( name )')
      .single();

    if (error) throw error;

    return {
      id: data.id,
      contactId: data.contact_id,
      contactName: data.contacts?.name || 'Unknown',
      birthDate: data.birth_date,
      preferredChannel: data.preferred_channel as any,
      isAutomated: data.is_automated,
      status: data.status as any,
      daysRemaining: getDaysRemaining(data.birth_date),
      age: getAge(data.birth_date),
    };
  },

  updateBirthday: async (id: string, updates: Partial<Birthday>): Promise<Birthday> => {
    if (!isSupabaseConfigured()) {
      const updated = db.updateBirthday(id, updates);
      if (!updated) throw new Error('Birthday entry not found');
      return updated;
    }

    const mappedUpdates: Record<string, any> = {};
    if (updates.birthDate !== undefined) mappedUpdates.birth_date = updates.birthDate;
    if (updates.preferredChannel !== undefined) mappedUpdates.preferred_channel = updates.preferredChannel;
    if (updates.isAutomated !== undefined) mappedUpdates.is_automated = updates.isAutomated;
    if (updates.status !== undefined) mappedUpdates.status = updates.status;

    const { data, error } = await supabase
      .from('birthdays')
      .update(mappedUpdates)
      .eq('id', id)
      .select('*, contacts ( name )')
      .single();

    if (error) throw error;

    return {
      id: data.id,
      contactId: data.contact_id,
      contactName: data.contacts?.name || 'Unknown',
      birthDate: data.birth_date,
      preferredChannel: data.preferred_channel as any,
      isAutomated: data.is_automated,
      status: data.status as any,
      daysRemaining: getDaysRemaining(data.birth_date),
      age: getAge(data.birth_date),
    };
  },

  deleteBirthday: async (id: string): Promise<void> => {
    if (!isSupabaseConfigured()) {
      db.deleteBirthday(id);
      return;
    }

    const { error } = await supabase
      .from('birthdays')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },
};
