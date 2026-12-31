jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock("expo-notifications", () => ({
  setNotificationHandler: jest.fn(), getPermissionsAsync: jest.fn(), requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(), AndroidImportance: { HIGH: 4, DEFAULT: 3 }, getExpoPushTokenAsync: jest.fn(),
}));
jest.mock("expo-device", () => ({ isDevice: true, modelName: "Pixel" }));
jest.mock("@/lib/supabase", () => ({ supabase: { rpc: jest.fn(async () => ({ error: null })), from: jest.fn() } }));
jest.mock("@/lib/api/notifications", () => ({ markRead: jest.fn(async () => {}) }));
jest.mock("@/lib/env", () => ({ env: { easProjectId: "proj-123" } }));

import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { markRead } from "@/lib/api/notifications";
import { supabase } from "@/lib/supabase";
import { registerForPush, requestPermission, routeFromNotification } from "@/lib/notifications";

describe("notifications", () => {
  beforeEach(() => jest.clearAllMocks());

  it("TC056/TC078 tapping a notification deep-links to the screen and marks it read", () => {
    routeFromNotification({ url: "/messages/abc-123", notification_id: "n1" });
    expect(router.push).toHaveBeenCalledWith("/messages/abc-123");
    expect(markRead).toHaveBeenCalledWith("n1");
  });

  it("never navigates to arbitrary URLs from a payload", () => {
    for (const url of ["https://evil.example", "/settings/../../x?y=1", "javascript:alert(1)", 42]) {
      routeFromNotification({ url } as any);
    }
    expect((router.push as jest.Mock).mock.calls.every(([u]) => u === "/notifications")).toBe(true);
  });

  it("TC058 permission denied: does not register a token", async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: "denied", canAskAgain: false });
    expect(await requestPermission()).toBe("denied");
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(await registerForPush()).toEqual({ ok: false, reason: "no_permission" });
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("TC059/TC054 permission granted: creates Android channels and registers the Expo token", async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: "granted" });
    (Notifications.getExpoPushTokenAsync as jest.Mock).mockResolvedValue({ data: "ExponentPushToken[abc]" });
    const r = await registerForPush();
    expect(r).toEqual({ ok: true, token: "ExponentPushToken[abc]" });
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith("birthdays", expect.objectContaining({ importance: 4 }));
    expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: "proj-123" });
    expect(supabase.rpc).toHaveBeenCalledWith("register_push_token", expect.objectContaining({ p_token: "ExponentPushToken[abc]" }));
  });
});
