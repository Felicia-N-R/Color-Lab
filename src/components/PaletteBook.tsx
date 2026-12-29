"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { PALETTES } from "@/lib/palettes";
import { onSavedSeasonChange, readSavedSeason, seasonFromSlug, seasonSlug } from "@/lib/saved";
import { SEASONS, type Season } from "@/lib/seasons";
import { CheckColor } from "./CheckColor";
import { KeepPalette } from "./KeepPalette";
import { PaletteView } from "./PaletteView";
import { TopBar } from "./TopBar";

const onHashChange = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};

/** Any season's palette, for shopping or for people who know theirs. */
export function PaletteBook() {
  const linked = useSyncExternalStore(onHashChange, () => seasonFromSlug(location.hash), () => null);
  const saved = useSyncExternalStore(onSavedSeasonChange, readSavedSeason, () => null);
  const season = linked ?? saved;

  return (
    <div className="page">
      <TopBar>
        <Link href="/" className="button-text">
          Find my season
        </Link>
      </TopBar>
      <main className="mx-auto max-w-[66rem] space-y-14 px-2 pt-4 pb-6">
        <div className="max-w-2xl space-y-5">
          <h1>{season ? `${season} colors` : "Open a palette"}</h1>
          <p>
            {season
              ? PALETTES[season].summary
              : "Choose a season you already know, or find yours with two selfies."}
          </p>
          <div>
            <label htmlFor="season" className="font-bold">
              Season
            </label>
            <select
              id="season"
              className="field max-w-sm"
              value={season ?? ""}
              onChange={(event) => {
                location.hash = seasonSlug(event.target.value as Season);
              }}
            >
              <option value="" disabled>
                Choose a season
              </option>
              {SEASONS.map((name) => (
                <option key={name} value={name}>
                  {name === saved ? `${name} (saved)` : name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {season && (
          <>
            <CheckColor season={season} />
            <section aria-labelledby="colors" className="space-y-6">
              <h2 id="colors">The palette</h2>
              <PaletteView season={season} />
              <KeepPalette key={season} season={season} />
            </section>
          </>
        )}
      </main>
    </div>
  );
}
