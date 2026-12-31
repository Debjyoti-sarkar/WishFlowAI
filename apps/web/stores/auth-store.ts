import { create } from 'zustand';
import { UserProfile } from '@/types';
import { supabase } from '@/lib/api/supabase-client';

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, password: string, name: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<UserProfile>) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true, // Start as true to check current session on startup

  login: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      return true;
    } catch (err: any) {
      set({ isLoading: false });
      throw err;
    }
  },

  signup: async (email: string, password: string, name: string) => {
    set({ isLoading: true });
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name },
        },
      });

      if (error) throw error;
      return true;
    } catch (err: any) {
      set({ isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Error logging out from Supabase Auth:', err);
    } finally {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  updateUser: async (updates: Partial<UserProfile>) => {
    const user = get().user;
    if (!user) return;

    try {
      // Map frontend updates to Supabase profiles schema
      const mappedUpdates: Record<string, any> = {};
      if (updates.name !== undefined) mappedUpdates.name = updates.name;
      if (updates.defaultTone !== undefined) mappedUpdates.default_tone = updates.defaultTone;
      if (updates.defaultLanguage !== undefined) mappedUpdates.default_language = updates.defaultLanguage;
      if (updates.defaultSendTime !== undefined) mappedUpdates.default_send_time = updates.defaultSendTime;
      if (updates.defaultChannel !== undefined) mappedUpdates.default_channel = updates.defaultChannel;
      if (updates.approvalRequired !== undefined) mappedUpdates.approval_required = updates.approvalRequired;
      if (updates.autoSendEnabled !== undefined) mappedUpdates.auto_send = updates.autoSendEnabled;

      if (Object.keys(mappedUpdates).length > 0) {
        const { error } = await supabase
          .from('profiles')
          .update(mappedUpdates)
          .eq('id', user.id);

        if (error) throw error;
      }

      set({
        user: { ...user, ...updates },
      });
    } catch (err) {
      console.error('Error updating user profile in Supabase:', err);
      throw err;
    }
  },
}));

// Set up automatic Supabase auth listener on client load
if (typeof window !== 'undefined') {
  supabase.auth.onAuthStateChange(async (event, session) => {
    if (session?.user) {
      try {
        // Fetch or create profile
        let { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        // Fallback: If profile table trigger hasn't fired yet or returned error, insert manually
        if (error || !profile) {
          const newProfile = {
            id: session.user.id,
            email: session.user.email || '',
            name: session.user.user_metadata?.name || 'User',
          };
          const { data } = await supabase
            .from('profiles')
            .upsert(newProfile)
            .select()
            .single();
          if (data) profile = data;
        }

        useAuthStore.setState({
          user: {
            id: session.user.id,
            name: profile?.name || session.user.user_metadata?.name || 'User',
            email: session.user.email || '',
            plan: 'pro', // Default plan, mock-up
            defaultTone: profile?.default_tone || 'warm',
            defaultLanguage: profile?.default_language || 'English',
            defaultSendTime: profile?.default_send_time || '09:00',
            defaultChannel: profile?.default_channel || 'telegram',
            approvalRequired: profile?.approval_required ?? true,
            autoSendEnabled: profile?.auto_send ?? false,
          },
          isAuthenticated: true,
          isLoading: false,
        });
      } catch (err) {
        console.error('Error syncing auth user state:', err);
        useAuthStore.setState({ isLoading: false });
      }
    } else {
      useAuthStore.setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  });
}
