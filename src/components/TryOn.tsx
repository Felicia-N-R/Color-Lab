"use client";

import { useState } from "react";
import { PALETTES } from "@/lib/palettes";
import type { Season } from "@/lib/seasons";
import type { HairKind, Shot } from "@/lib/shots";
import { DrapedFace } from "./DrapedFace";
import { PaletteView, type Worn } from "./PaletteView";

const PLAIN = "#bcbcbc";

/** The palette beside the user's own face, so each color can be tried on. */
export function TryOn({ season, shot, hair }: { season: Season; shot: Shot; hair: HairKind }) {
  const { clothes, lips, cheeks } = PALETTES[season];
  const [worn, setWorn] = useState<Worn>({ drape: clothes[2][1], lips: lips[0][1], cheeks: cheeks[0][1] });
  const nameOf = (items: [string, string][], hex: string | null) =>
    items.find((item) => item[1] === hex)?.[0].toLowerCase();
  const wearing = [
    nameOf(lips, worn.lips) && `${nameOf(lips, worn.lips)} lipstick`,
    nameOf(cheeks, worn.cheeks) && `${nameOf(cheeks, worn.cheeks)} blush`,
  ].filter(Boolean);

  return (
    <section aria-labelledby="palette">
      <h2 id="palette">Your {season} palette</h2>
      <p className="mt-2 mb-6 max-w-prose">
        Tap a color to try it on, and tap it again to take it off. We only tint your lips and
        cheeks. Your features stay as they are.
      </p>
      <div className="grid items-start gap-6 md:grid-cols-[20rem_1fr] md:gap-8">
        <div className="try-on-dock">
          <div className="hand-mirror">
            <div className="mirror">
              <DrapedFace
                shot={shot}
                hair={hair}
                drape={worn.drape ?? PLAIN}
                lips={worn.lips}
                cheeks={worn.cheeks}
                label={`Your face${wearing.length ? ` with ${wearing.join(" and ")}` : " without makeup"}`}
              />
              <button
                type="button"
                className="button-text block w-full"
                onClick={() => setWorn({ drape: null, lips: null, cheeks: null })}
              >
                Take everything off
              </button>
            </div>
          </div>
        </div>
        <PaletteView season={season} worn={worn} onWear={(change) => setWorn({ ...worn, ...change })} />
      </div>
    </section>
  );
}
