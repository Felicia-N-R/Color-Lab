"use client";

import { PALETTES, type Swatch } from "@/lib/palettes";
import type { Season } from "@/lib/seasons";

export type Worn = { drape: string | null; lips: string | null; cheeks: string | null };

type SwatchesProps = {
  items: Swatch[];
  shape: string;
  grid: string;
  picked?: string | null;
  onPick?: (hex: string) => void;
};

function Swatches({ items, shape, grid, picked, onPick }: SwatchesProps) {
  return (
    <ul className={grid}>
      {items.map(([name, hex]) => {
        const chip = (
          <span className={`mb-1.5 block bg-ink/30 p-px ${shape}`}>
            <span className={`block h-full ${shape}`} style={{ background: hex }} />
          </span>
        );
        return (
          <li key={name} className="text-base leading-tight">
            {onPick ? (
              <button
                type="button"
                className="swatch"
                aria-pressed={picked === hex}
                onClick={() => onPick(hex)}
              >
                {chip}
                {name}
              </button>
            ) : (
              <>
                {chip}
                {name}
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const ROW = "flex flex-wrap gap-x-3 gap-y-3 *:w-20";

/** A season's colors. With `onWear`, tapping one tries it on. */
export function PaletteView({
  season,
  worn,
  onWear,
}: {
  season: Season;
  worn?: Worn;
  onWear?: (change: Partial<Worn>) => void;
}) {
  const palette = PALETTES[season];
  const pick = (part: keyof Worn) =>
    onWear && ((hex: string) => onWear({ [part]: worn?.[part] === hex ? null : hex }));

  return (
    <div className="space-y-8">
      <div>
        <h3 className="mb-3">Clothes near your face</h3>
        <Swatches
          items={palette.clothes}
          shape="ribbon"
          grid="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5 sm:gap-3"
          picked={worn?.drape}
          onPick={pick("drape")}
        />
      </div>
      <div className="grid gap-8 sm:grid-cols-2">
        <div>
          <h3 className="mb-3">Lips</h3>
          <Swatches items={palette.lips} shape="bullet w-9" grid={ROW} picked={worn?.lips} onPick={pick("lips")} />
        </div>
        <div>
          <h3 className="mb-3">Cheeks</h3>
          <Swatches
            items={palette.cheeks}
            shape="size-18 rounded-full"
            grid={ROW}
            picked={worn?.cheeks}
            onPick={pick("cheeks")}
          />
        </div>
        <div>
          <h3 className="mb-3">Eyes</h3>
          <Swatches items={palette.eyes} shape="size-14 rounded-lg" grid={ROW} />
        </div>
        <div>
          <h3 className="mb-3">Wear sparingly near your face</h3>
          <Swatches
            items={palette.sparing}
            shape="h-8 w-18 rounded-sm"
            grid={ROW}
            picked={worn?.drape}
            onPick={pick("drape")}
          />
        </div>
      </div>
      <div>
        <h3 className="mb-1">Jewelry</h3>
        <p>{palette.metal}</p>
      </div>
    </div>
  );
}
