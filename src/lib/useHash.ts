import { useSyncExternalStore } from "react";
import { onSavedSeasonChange, readSavedSeason, seasonFromSlug } from "./saved";
import type { Season } from "./seasons";

const onHashChange = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};

/** The part of the address after "#", so every choice can be linked to. */
export const useHash = () =>
  useSyncExternalStore(onHashChange, () => decodeURIComponent(location.hash.slice(1)), () => "");

export const useSavedSeason = () => useSyncExternalStore(onSavedSeasonChange, readSavedSeason, () => null);

/** The season in the address, or else the one kept on this device. */
export function useSeason(): Season | null {
  const linked = seasonFromSlug(useHash());
  const saved = useSavedSeason();
  return linked ?? saved;
}
