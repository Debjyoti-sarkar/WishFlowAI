import { create } from "zustand";

export type RemotePush = "unknown" | "active" | "unavailable";
interface PushState {
  remote: RemotePush;
  reason: string | null;
  localScheduled: number;
  set: (p: Partial<Omit<PushState, "set">>) => void;
}
export const usePushStore = create<PushState>((set) => ({ remote: "unknown", reason: null, localScheduled: 0, set: (p) => set(p) }));
