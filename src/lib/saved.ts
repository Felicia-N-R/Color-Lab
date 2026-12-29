import { SEASONS, type Season } from "./seasons";

// Only the season name is kept, and only after someone asks for it.
const KEY = "my-season";
const CHANGED = "my-season-changed";

export const seasonSlug = (season: Season) => season.toLowerCase().replace(" ", "-");
export const seasonFromSlug = (slug: string) =>
  SEASONS.find((season) => seasonSlug(season) === slug.replace(/^#/, "")) ?? null;

export function readSavedSeason(): Season | null {
  try {
    return seasonFromSlug(localStorage.getItem(KEY) ?? "");
  } catch {
    return null;
  }
}

/** Returns false when the browser doesn't allow saving. */
export function saveSeason(season: Season | null): boolean {
  try {
    if (season) localStorage.setItem(KEY, seasonSlug(season));
    else localStorage.removeItem(KEY);
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(CHANGED));
  return true;
}

export function onSavedSeasonChange(listener: () => void) {
  window.addEventListener(CHANGED, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    window.removeEventListener("storage", listener);
  };
}
