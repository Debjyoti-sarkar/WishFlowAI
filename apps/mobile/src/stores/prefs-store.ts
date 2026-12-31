// Device-local preferences (non-sensitive) persisted in AsyncStorage.
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type ThemePref = "system" | "light" | "dark";

interface PrefsState {
  onboardingDone: boolean;
  theme: ThemePref;
  timezone: string | null;
  language: string;
  calendarSyncEnabled: boolean;
  calendarId: string | null;
  hydrated: boolean;
  set: (p: Partial<Omit<PrefsState, "set" | "hydrated">>) => void;
}

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set) => ({
      onboardingDone: false, theme: "system", timezone: null, language: "en",
      calendarSyncEnabled: false, calendarId: null, hydrated: false,
      set: (p) => set(p),
    }),
    {
      name: "wishflow-prefs",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hydrated, set, ...rest }) => rest,
      onRehydrateStorage: () => () => usePrefsStore.setState({ hydrated: true }),
    },
  ),
);
