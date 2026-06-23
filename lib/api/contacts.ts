import { supabase } from './supabase-client';
import { Contact } from '@/types';
import { db } from './mock-data';

const isSupabaseConfigured = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  return url && key && !url.includes('your-project-id');
};

export const contactsApi = {
  getContacts: async (): Promise<Contact[]> => {
    if (!isSupabaseConfigured()) {
      return db.getContacts();
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('user_id', user.id)
      .order('name', { ascending: true });

    if (error) throw error;

    return (data || []).map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email || '',
      phone: row.phone || '',
      relationship: row.relationship as any,
      language: row.language || 'English',
      tags: row.tags || [],
      notes: row.notes || '',
      avatarColor: row.avatar_color || 'from-violet-500 to-indigo-500',
    }));
  },

  addContact: async (contact: Omit<Contact, 'id' | 'avatarColor'>): Promise<Contact> => {
    if (!isSupabaseConfigured()) {
      const colors = [
        'from-pink-500 to-rose-500',
        'from-purple-500 to-indigo-500',
        'from-blue-500 to-cyan-500',
        'from-amber-500 to-orange-500',
        'from-emerald-500 to-teal-500',
        'from-violet-500 to-fuchsia-500',
      ];
      const randomColor = colors[Math.floor(Math.random() * colors.length)];
      const newContact: Contact = {
        ...contact,
        id: `c-${Date.now()}`,
        avatarColor: randomColor,
      };
      return db.addContact(newContact);
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const colors = [
      'from-pink-500 to-rose-500',
      'from-purple-500 to-indigo-500',
      'from-blue-500 to-cyan-500',
      'from-amber-500 to-orange-500',
      'from-emerald-500 to-teal-500',
      'from-violet-500 to-fuchsia-500',
    ];
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];

    const { data, error } = await supabase
      .from('contacts')
      .insert({
        user_id: user.id,
        name: contact.name,
        email: contact.email,
        phone: contact.phone,
        relationship: contact.relationship,
        language: contact.language,
        tags: contact.tags,
        notes: contact.notes,
        avatar_color: avatarColor,
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      name: data.name,
      email: data.email || '',
      phone: data.phone || '',
      relationship: data.relationship as any,
      language: data.language || 'English',
      tags: data.tags || [],
      notes: data.notes || '',
      avatarColor: data.avatar_color || avatarColor,
    };
  },

  updateContact: async (id: string, updates: Partial<Contact>): Promise<Contact> => {
    if (!isSupabaseConfigured()) {
      const updated = db.updateContact(id, updates);
      if (!updated) throw new Error('Contact not found');
      return updated;
    }

    const mappedUpdates: Record<string, any> = {};
    if (updates.name !== undefined) mappedUpdates.name = updates.name;
    if (updates.email !== undefined) mappedUpdates.email = updates.email;
    if (updates.phone !== undefined) mappedUpdates.phone = updates.phone;
    if (updates.relationship !== undefined) mappedUpdates.relationship = updates.relationship;
    if (updates.language !== undefined) mappedUpdates.language = updates.language;
    if (updates.tags !== undefined) mappedUpdates.tags = updates.tags;
    if (updates.notes !== undefined) mappedUpdates.notes = updates.notes;

    const { data, error } = await supabase
      .from('contacts')
      .update(mappedUpdates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      name: data.name,
      email: data.email || '',
      phone: data.phone || '',
      relationship: data.relationship as any,
      language: data.language || 'English',
      tags: data.tags || [],
      notes: data.notes || '',
      avatarColor: data.avatar_color,
    };
  },

  deleteContact: async (id: string): Promise<void> => {
    if (!isSupabaseConfigured()) {
      db.deleteContact(id);
      return;
    }

    const { error } = await supabase
      .from('contacts')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },
};
