import { offlineStore } from "../offline";
import { requireUserId } from "@/stores/auth-store";
import { toApiError } from "./errors";
import { useNetworkStore } from "@/stores/network-store";

/**
 * Network-first read with offline fallback. Successful results are cached per user in SQLite;
 * when the device is offline the last synced copy is returned instead.
 */
export async function cachedFetch<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const userId = requireUserId();
  if (!useNetworkStore.getState().isOnline) {
    // Known offline: answer from the device cache immediately instead of waiting for a network timeout.
    const cached = await offlineStore.getCache<T>(userId, key);
    if (cached) return cached.value;
  }
  try {
    const data = await fetcher();
    offlineStore.setCache(userId, key, data).catch(() => {});
    return data;
  } catch (e) {
    const err = toApiError(e);
    if (err.code === "offline") {
      const cached = await offlineStore.getCache<T>(userId, key);
      if (cached) return cached.value;
    }
    throw err;
  }
}
