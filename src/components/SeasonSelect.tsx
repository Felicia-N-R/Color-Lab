"use client";

import { seasonSlug } from "@/lib/saved";
import { SEASONS, type Season } from "@/lib/seasons";
import { useSavedSeason } from "@/lib/useHash";

/** Switches the season in the address, so the page can be shared or bookmarked. */
export function SeasonSelect({ id, label = "Season", value }: { id: string; label?: string; value: Season | null }) {
  const saved = useSavedSeason();
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <select
        id={id}
        className="field"
        value={value ?? ""}
        onChange={(event) => {
          location.hash = seasonSlug(event.target.value as Season);
        }}
      >
        {!value && (
          <option value="" disabled>
            Choose a season
          </option>
        )}
        {SEASONS.map((name) => (
          <option key={name} value={name}>
            {name === saved ? `${name} (saved)` : name}
          </option>
        ))}
      </select>
    </div>
  );
}
