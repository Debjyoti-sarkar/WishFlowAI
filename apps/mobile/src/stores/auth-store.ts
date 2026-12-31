import { create } from "zustand";
import type { Session } from "@supabase/supabase-js";

interface AuthState {
  session: Session | null;
  initialized: boolean;
  /** true while handling a password-recovery deep link (user must set a new password) */
  recovering: boolean;
  setSession: (s: Session | null) => void;
  setInitialized: () => void;
  setRecovering: (v: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  initialized: false,
  recovering: false,
  setSession: (session) => set({ session }),
  setInitialized: () => set({ initialized: true }),
  setRecovering: (recovering) => set({ recovering }),
}));

export const currentUserId = () => useAuthStore.getState().session?.user.id ?? null;
export function requireUserId(): string {
  const id = currentUserId();
  if (!id) throw new Error("Not signed in");
  return id;
}
