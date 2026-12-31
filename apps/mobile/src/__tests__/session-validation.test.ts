const mockSignOut = jest.fn(async () => {});
const mockGetUser = jest.fn();
jest.mock("@/lib/supabase", () => ({ supabase: { auth: {
  getSession: jest.fn(async () => ({ data: { session: { user: { id: "u1" } } } })),
  getUser: (...a: unknown[]) => mockGetUser(...a),
} } }));
jest.mock("@/lib/session", () => ({ signOut: () => mockSignOut() }));
jest.mock("@/lib/offline", () => ({ offlineStore: {}, syncEngine: {} }));
jest.mock("@/lib/notifications", () => ({ attachNotificationListeners: jest.fn(), registerForPush: jest.fn() }));

import { validateSession } from "@/hooks/bootstrap";
import { useToastStore } from "@/stores/toast-store";

describe("session validation", () => {
  beforeEach(() => { mockSignOut.mockClear(); useToastStore.setState({ toasts: [] }); });

  it("signs out when the account no longer exists (deleted on another device)", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: { code: "user_not_found", status: 403, message: "User from sub claim in JWT does not exist" } });
    expect(await validateSession()).toBe(false);
    expect(mockSignOut).toHaveBeenCalled();
    expect(useToastStore.getState().toasts[0].message).toMatch(/no longer exists/);
  });

  it("keeps the session on network errors (offline mode must keep working)", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: { name: "AuthRetryableFetchError", status: 0, message: "Network request failed" } });
    expect(await validateSession()).toBe(true);
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it("keeps a valid session", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
    expect(await validateSession()).toBe(true);
  });
});
