// Route-level tests: render the real app/ directory with the backend mocked.
import { renderRouter, screen, waitFor, fireEvent, act } from "expo-router/testing-library";
import { router } from "expo-router";

jest.mock("@/lib/local-reminders", () => ({ applyLocalReminders: jest.fn(), clearLocalReminders: jest.fn() }));
jest.mock("@/hooks/live", () => ({ useRealtime: jest.fn(), useLocalReminderFallback: jest.fn() }));
jest.mock("@/components/animated-splash", () => ({ AnimatedSplash: () => null }));
jest.mock("@/components/toast", () => ({ ToastHost: () => null }));
jest.mock("expo-splash-screen", () => ({ preventAutoHideAsync: jest.fn(async () => {}), hideAsync: jest.fn(async () => {}) }));
jest.mock("@/lib/env", () => ({ isConfigured: true, env: { supabaseUrl: "https://x.supabase.co", supabaseAnonKey: "anon", appVariant: "test", appVersion: "1.0.0" } }));

const mockSession = { user: { id: "user-1", email: "deb@example.com", identities: [{ provider: "email" }] }, access_token: "t" };
let mockSignedIn = false;
jest.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: jest.fn(async () => ({ data: { session: mockSignedIn ? mockSession : null } })),
      getUser: jest.fn(async () => ({ data: { user: mockSession.user }, error: null })),
      onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
      signInWithPassword: jest.fn(async () => ({ error: { message: "Invalid login credentials" } })),
    },
  },
}));
jest.mock("@/lib/notifications", () => ({
  attachNotificationListeners: jest.fn(() => () => {}), registerForPush: jest.fn(async () => ({ ok: false, reason: "emulator" })),
  routeFromNotification: jest.fn(), requestPermission: jest.fn(async () => "granted"), getPermission: jest.fn(async () => "granted"),
}));
jest.mock("@/lib/offline", () => ({
  offlineStore: { list: jest.fn(async () => []), listConflicts: jest.fn(async () => []) },
  syncEngine: { sync: jest.fn(async () => ({ synced: 0, failed: 0, conflicts: 0, remaining: 0, stoppedOffline: false })) },
}));
jest.mock("@/lib/auth", () => ({ isGoogleEnabled: jest.fn(async () => true), signInWithGoogle: jest.fn(), authRedirect: () => "wishflowai://auth-callback" }));

const contacts = [
  { id: "c1", user_id: "user-1", name: "Priya Sharma", email: "p@x.co", phone: null, birth_month: 1, birth_day: 1, birth_year: 1990, relationship: "friend",
    interests: ["jazz"], personality: null, memories: null, language: "en", notes: null, preferred_channel: "email", allowed_channels: ["email"],
    timezone: null, reminder_days: [0], avatar_color: "violet", created_at: "2026-01-01", updated_at: "2026-01-01", client_id: null },
];
jest.mock("@/lib/api/profile", () => ({
  getProfile: jest.fn(async () => ({ id: "user-1", full_name: "Deb Sarkar", timezone: "Asia/Kolkata", language: "en", theme: "system",
    notification_prefs: {}, automation_prefs: { default_tone: "heartfelt", default_channel: "email", default_send_time: "09:00", require_approval: true },
    privacy_prefs: { ai_use_notes: true }, avatar_url: null, created_at: "2026-01-01" })),
  getDashboard: jest.fn(async () => ({ total_contacts: 1, birthdays_today: 0, birthdays_this_week: 0, scheduled_messages: 2, pending_approval: 1,
    failed_messages: 0, sent_this_month: 0, unread_notifications: 3, active_automations: 1 })),
}));
jest.mock("@/lib/api/contacts", () => ({ listContacts: jest.fn(async () => contacts) }));
jest.mock("@/lib/api/messages", () => ({ listMessages: jest.fn(async () => []), PAGE_SIZE: 30, getMessage: jest.fn() }));
jest.mock("@/lib/api/notifications", () => ({ listNotifications: jest.fn(async () => []), NOTIF_PAGE: 30 }));

import { usePrefsStore } from "@/stores/prefs-store";
import { useAuthStore } from "@/stores/auth-store";
import { queryClient } from "@/hooks/queries";

beforeEach(() => {
  queryClient.clear();
  useAuthStore.setState({ session: null, initialized: false, recovering: false });
  usePrefsStore.setState({ onboardingDone: true, hydrated: true, timezone: "Asia/Kolkata", theme: "light" });
});

describe("navigation & access control", () => {
  it("TC010 signed-out users are redirected from protected routes to sign-in", async () => {
    mockSignedIn = false;
    await renderRouter("./app", { initialUrl: "/contacts/c1" });
    expect(await screen.findByText("Welcome back")).toBeTruthy();
    expect(screen.queryByText("Priya Sharma")).toBeNull();
  });

  it("first launch shows onboarding before auth", async () => {
    mockSignedIn = false;
    usePrefsStore.setState({ onboardingDone: false });
    await renderRouter("./app", { initialUrl: "/" });
    expect(await screen.findByText("Never miss a birthday again")).toBeTruthy();
  });

  it("TC004 sign-in shows an error for invalid credentials and validates the form", async () => {
    mockSignedIn = false;
    await renderRouter("./app", { initialUrl: "/sign-in" });
    await screen.findByText("Welcome back");
    await fireEvent.press(screen.getByTestId("signin-submit"));
    expect(await screen.findByText("Enter a valid email address")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId("signin-email"), "deb@example.com");
    await fireEvent.changeText(screen.getByTestId("signin-password"), "wrong-password");
    await fireEvent.press(screen.getByTestId("signin-submit"));
    expect(await screen.findByText("Email or password is incorrect.")).toBeTruthy();
  });

  it("TC009 restores a saved session straight into the app; TC068 all tabs navigate; TC069 back works", async () => {
    mockSignedIn = true;
    await renderRouter("./app", { initialUrl: "/" });
    expect(await screen.findByText(/Hi, Deb/)).toBeTruthy();
    for (const [tab, marker] of [["contacts", "1 people"], ["calendar", "Birthdays repeat every year"], ["messages", "Drafts, approvals and delivery"], ["more", "Sign out"], ["home", "Quick actions"]] as const) {
      await fireEvent.press(screen.getByTestId(`tab-${tab}`));
      expect(await screen.findByText(marker)).toBeTruthy();
    }
    await fireEvent.press(screen.getByTestId("tab-contacts"));
    await fireEvent.press(await screen.findByText("Priya Sharma"));
    expect(await screen.findByText("Write a wish with AI")).toBeTruthy();
    await act(async () => router.back());
    expect(await screen.findByText("1 people")).toBeTruthy();
  });

  it("TC078 deep link opens a contact directly when signed in", async () => {
    mockSignedIn = true;
    await renderRouter("./app", { initialUrl: "/contacts/c1" });
    expect(await screen.findByText("Write a wish with AI")).toBeTruthy();
    expect(screen.getByText("Priya Sharma")).toBeTruthy();
  });
});
