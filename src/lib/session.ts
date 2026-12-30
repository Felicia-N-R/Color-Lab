import { useSyncExternalStore } from "react";
import type { Model } from "./model";
import type { Season } from "./seasons";

/** What the other pages may know about a finished scan. Numbers only, no photo. */
export type Mine = { season: Season; model: Model };

// Kept in this tab's memory. Closing or reloading the tab clears it.
let mine: Mine | null = null;
const listeners = new Set<() => void>();

export function shareScan(next: Mine | null) {
  mine = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The person's own coloring and proportions, once they've finished a scan. */
export const useMine = () => useSyncExternalStore(subscribe, () => mine, () => null);
