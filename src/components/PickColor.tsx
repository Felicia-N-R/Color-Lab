"use client";

import { useState } from "react";
import { hexToLab } from "@/lib/color";
import { matchColor, type Verdict } from "@/lib/match";
import { SEASONS, type Season } from "@/lib/seasons";

export const HEADLINES: Record<Verdict, string> = {
  match: "Good match",
  maybe: "Worth trying on",
  away: "Better away from your face",
};

/** Checks any color against a season, without a photo. */
export function PickColor({ season: given }: { season?: Season }) {
  const [picked, setPicked] = useState<Season>("Soft Autumn");
  const [hex, setHex] = useState("#b9694c");
  const season = given ?? picked;
  const result = matchColor(hexToLab(hex), season);

  return (
    <div className="grid items-center gap-8 sm:grid-cols-[14rem_1fr]">
      <label className="garment">
        <span className="sr-only">Color to check</span>
        <svg viewBox="0 0 220 230" aria-hidden="true">
          <path
            fill={hex}
            d="M74 14C82 34 138 34 146 14L186 30C204 38 210 58 214 96L176 106L172 88V216H48V88L44 106L6 96C10 58 16 38 34 30Z"
          />
          <path fill="#000" opacity=".12" d="M74 14C82 34 138 34 146 14L154 17C142 48 78 48 66 17ZM48 88V216H60C54 170 54 130 58 96ZM172 88V216H160C166 170 166 130 162 96Z" />
        </svg>
        <span className="underline">Change the color</span>
        <input type="color" value={hex} onChange={(event) => setHex(event.target.value)} />
      </label>
      <div>
        {!given && (
          <div className="mb-5 max-w-xs">
            <label htmlFor="pick-season" className="font-medium">
              For someone who&apos;s a
            </label>
            <select
              id="pick-season"
              className="field"
              value={picked}
              onChange={(event) => setPicked(event.target.value as Season)}
            >
              {SEASONS.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
        )}
        <div aria-live="polite">
          <h3 className="text-3xl">{HEADLINES[result.verdict]}</h3>
          <p className="mt-1 max-w-prose">{result.reason}</p>
          <p className="mt-3 flex items-center gap-3">
            <span className="size-8 rounded-lg border border-ink/40" style={{ background: result.nearest.hex }} />
            Closest in the palette: {result.nearest.name.toLowerCase()}
          </p>
        </div>
      </div>
    </div>
  );
}
