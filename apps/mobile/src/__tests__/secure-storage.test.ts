import * as SecureStore from "expo-secure-store";
import { secureStorage } from "@/lib/secure-storage";

describe("TC081 secure token storage", () => {
  it("stores sessions only in SecureStore (Android Keystore), chunking large values", async () => {
    const big = JSON.stringify({ access_token: "a".repeat(5000), refresh_token: "r" });
    await secureStorage.setItem("sb-auth-token", big);
    expect(SecureStore.setItemAsync).toHaveBeenCalled();
    const stored = (SecureStore as any).__store as Map<string, string>;
    for (const v of stored.values()) expect(v.length).toBeLessThanOrEqual(2048);
    expect(await secureStorage.getItem("sb-auth-token")).toBe(big);
    await secureStorage.removeItem("sb-auth-token");
    expect(await secureStorage.getItem("sb-auth-token")).toBeNull();
    expect(stored.size).toBe(0);
  });
  it("small values round-trip", async () => {
    await secureStorage.setItem("k", "v");
    expect(await secureStorage.getItem("k")).toBe("v");
  });
});
