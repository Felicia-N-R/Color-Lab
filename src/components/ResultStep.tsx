"use client";

import type { ReactNode } from "react";
import { labToHex, type Lab } from "@/lib/color";
import type { FaceColors } from "@/lib/measure";
import { PALETTES, type Swatch } from "@/lib/palettes";
import { hairWarmth, ranked, skinWarmth, type AxisReading, type Odds } from "@/lib/seasons";
import type { HairKind, Shot } from "@/lib/shots";
import { Compact } from "./Compact";
import { DrapedFace } from "./DrapedFace";
import { StepHeading } from "./StepHeading";

type Props = {
  shot: Shot;
  hair: HairKind;
  colors: FaceColors;
  reading: AxisReading;
  odds: Odds;
  roundsDone: number;
  canContinue: boolean;
  usedPaper: boolean;
  difference: number | null;
  photosAgree: boolean;
  evenLight: boolean;
  onDuel: () => void;
  /** Shown right under the result. */
  children?: ReactNode;
};

const PLAIN_CAPE = "#bcbcbc";

const percent = (chance: number) => `${Math.round(chance * 100)}%`;

function describe(value: number, low: string, middle: string, high: string) {
  if (value > 0.25) return high;
  if (value < -0.25) return low;
  return middle;
}

function Swatches({ items, shape }: { items: Swatch[]; shape: string }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-3">
      {items.map(([name, hex]) => (
        <li key={name} className="w-20 text-base leading-tight">
          <span
            className={`mb-1.5 block border border-black/25 ${shape}`}
            style={{ background: hex }}
          />
          {name}
        </li>
      ))}
    </ul>
  );
}

function AxisRow({ label, low, high, reading, summary }: {
  label: string;
  low: string;
  high: string;
  reading: { value: number; sigma: number };
  summary: string;
}) {
  const position = (value: number) => `${((Math.max(-1, Math.min(1, value)) + 1) / 2) * 100}%`;
  const from = position(reading.value - reading.sigma / 2);
  const to = position(reading.value + reading.sigma / 2);
  return (
    <div>
      <dt className="font-bold">
        {label}: {summary}
      </dt>
      <dd>
        <div className="relative my-2 h-3 rounded-sm bg-white outline outline-ink" aria-hidden="true">
          <span
            className="absolute inset-y-0 bg-powder"
            style={{ left: from, right: `calc(100% - ${to})` }}
          />
          <span
            className="absolute -inset-y-1 w-1 -translate-x-1/2 bg-ink"
            style={{ left: position(reading.value) }}
          />
        </div>
        <div className="flex justify-between text-base">
          <span>{low}</span>
          <span>{high}</span>
        </div>
      </dd>
    </div>
  );
}

export function ResultStep(props: Props) {
  const { shot, hair, colors, reading, odds, roundsDone, usedPaper, difference, photosAgree, evenLight } = props;
  const top = ranked(odds).slice(0, 3);
  const [first, second] = top;
  const palette = PALETTES[first.season];
  const close = first.chance - second.chance < 0.08;
  const drape = palette.clothes[2];

  const measured: [string, Lab | null][] = [
    ["Skin", colors.skin],
    [colors.hair ? "Hair" : "Eyebrows", colors.hair ?? colors.brow],
    ["Eyes", colors.iris],
    ["Lips", colors.lips],
  ];

  return (
    <>
      <Compact
        mirror={
          <DrapedFace
            shot={shot}
            hair={hair}
            drape={roundsDone ? drape[1] : PLAIN_CAPE}
            label={`Your face with a ${roundsDone ? drape[0].toLowerCase() : "plain gray"} drape`}
          />
        }
      >
        <StepHeading>
          {roundsDone
            ? close
              ? `You sit between ${first.season} and ${second.season}`
              : `Your closest season is ${first.season}`
            : `Your photos lean toward ${first.season}`}
        </StepHeading>
        <p>
          {roundsDone
            ? palette.summary
            : "Photos alone can't settle a season. The drapes will narrow it down."}
        </p>

        <ol className="space-y-2.5" aria-label="Your three closest seasons">
          {top.map(({ season, chance }) => (
            <li key={season}>
              <div className="flex justify-between gap-4 font-bold">
                <span>{season}</span>
                <span>{percent(chance)}</span>
              </div>
              <div className="mt-1 h-3 rounded-sm bg-white" aria-hidden="true">
                <div className="h-full rounded-sm bg-ink" style={{ width: percent(chance) }} />
              </div>
            </li>
          ))}
        </ol>

        {!photosAgree && (
          <p>
            {difference === null
              ? "This comes from one photo, so treat it as less certain."
              : "Your two photos gave different skin colors, so treat this as less certain. Retake them in steadier light if you can."}
          </p>
        )}
        {!evenLight && (
          <p>One cheek was much darker than the other, so treat this as less certain. Face the light straight on next time.</p>
        )}
        {!usedPaper && <p>We had no white paper to correct your light, so the undertone is less certain.</p>}

        {props.canContinue && (
          <button
            type="button"
            className={`button ${roundsDone ? "button-quiet" : "button-main"}`}
            onClick={props.onDuel}
          >
            {roundsDone ? "Do 4 more rounds" : "Start the Drape Duel"}
          </button>
        )}
      </Compact>

      {props.children}

      <div className="mx-auto mt-12 max-w-[66rem] space-y-14 px-2">
        {roundsDone > 0 && (
          <section aria-labelledby="palette" className="space-y-8">
            <h2 id="palette">Your {first.season} palette</h2>
            <div>
              <h3 className="mb-3">Clothes near your face</h3>
              <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5 sm:gap-3">
                {palette.clothes.map(([name, hex]) => (
                  <li key={name} className="text-base leading-tight">
                    <span className="mb-1.5 block bg-ink/25 p-px ribbon">
                      <span className="block ribbon" style={{ background: hex, height: "100%" }} />
                    </span>
                    {name}
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <h3 className="mb-3">Lips</h3>
                <Swatches items={palette.lips} shape="bullet w-9" />
              </div>
              <div>
                <h3 className="mb-3">Cheeks</h3>
                <Swatches items={palette.cheeks} shape="size-20 rounded-full" />
              </div>
              <div>
                <h3 className="mb-3">Eyes</h3>
                <Swatches items={palette.eyes} shape="size-14 rounded-lg" />
              </div>
            </div>
            <div className="flex flex-wrap items-start gap-x-16 gap-y-6">
              <div>
                <h3 className="mb-3">Wear sparingly near your face</h3>
                <Swatches items={palette.sparing} shape="h-6 w-20 rounded-sm" />
              </div>
              <div>
                <h3 className="mb-3">Jewelry</h3>
                <p>{palette.metal}</p>
              </div>
            </div>
          </section>
        )}

        <section aria-labelledby="measured" className="grid gap-8 pb-4 md:grid-cols-2">
          <div className="space-y-4">
            <h2 id="measured">What your photos showed</h2>
            <p>
              {describe(
                skinWarmth(colors.skin),
                "Your skin has less golden color than most skin of the same depth, which leans cool.",
                "Your skin has about as much golden color as most skin of the same depth.",
                "Your skin has more golden color than most skin of the same depth, which leans warm.",
              )}{" "}
              {colors.hair &&
                describe(
                  hairWarmth(colors.hair),
                  "Your hair looks ashier than most hair as light or dark as yours, which leans cool.",
                  "Your hair is neither ashy nor golden for its depth.",
                  "Your hair is more golden or red than most hair as light or dark as yours, which leans warm.",
                )}
            </p>
            <ul className="grid max-w-md grid-cols-4 gap-3">
              {measured.map(
                ([name, lab]) =>
                  lab && (
                    <li key={name} className="text-base">
                      <span
                        className="mb-1.5 block h-12 rounded-md border border-black/25"
                        style={{ background: labToHex(lab) }}
                      />
                      {name}
                    </li>
                  ),
              )}
            </ul>
          </div>
          <dl className="space-y-5">
            <AxisRow
              label="Undertone"
              low="Cool"
              high="Warm"
              reading={reading.warmth}
              summary={describe(reading.warmth.value, "cool", "in the middle", "warm")}
            />
            <AxisRow
              label="Skin, hair and eyes together"
              low="Light"
              high="Deep"
              reading={reading.depth}
              summary={describe(reading.depth.value, "light", "medium", "deep")}
            />
            <AxisRow
              label="Contrast between skin and hair"
              low="Low"
              high="High"
              reading={reading.clarity}
              summary={describe(reading.clarity.value, "low", "medium", "high")}
            />
            <p className="text-base">The pink band shows how unsure each reading is.</p>
          </dl>
        </section>
      </div>
    </>
  );
}
