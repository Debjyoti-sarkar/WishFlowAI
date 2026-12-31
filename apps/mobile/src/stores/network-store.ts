import { create } from "zustand";

interface NetworkState {
  isOnline: boolean;
  pendingChanges: number;
  failedChanges: number;
  lastSyncAt: number | null;
  syncing: boolean;
  set: (p: Partial<Omit<NetworkState, "set">>) => void;
}

export const useNetworkStore = create<NetworkState>((set) => ({
  isOnline: true, pendingChanges: 0, failedChanges: 0, lastSyncAt: null, syncing: false,
  set: (p) => set(p),
}));
