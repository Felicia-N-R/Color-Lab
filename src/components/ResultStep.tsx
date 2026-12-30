"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { labToHex, type Lab } from "@/lib/color";
import { doubts } from "@/lib/doubts";
import type { FaceColors } from "@/lib/measure";
import { PALETTES } from "@/lib/palettes";
import { seasonSlug } from "@/lib/saved";
import { averagePosition, hairWarmth, ranked, skinWarmth, type AxisReading, type Odds } from "@/lib/seasons";
import type { HairKind, Shot } from "@/lib/shots";
import { Compact } from "./Compact";
import { DrapedFace } from "./DrapedFace";
import { KeepPalette } from "./KeepPalette";
import { MakeupMap, type Style } from "./MakeupMap";
import { StartOver } from "./StartOver";
import { StepHeading } from "./StepHeading";
import { TryOn } from "./TryOn";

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
  onStartOver: () => void;
  style: Style;
  onStyleChange: (style: Style) => void;
  /** Shown right under the result. */
  children?: ReactNode;
};

const PLAIN_CAPE = "#bcbcbc";

/** The parts of the result below the compact, so nobody has to scroll to find them. */
const PARTS = [
  ["palette", "Try on your colors"],
  ["map", "See where makeup goes"],
  ["keep", "Save your palette"],
  ["measured", "What we measured"],
];

const percent = (chance: number) => `${Math.round(chance * 100)}%`;

function describe(value: number, low: string, middle: string, high: string) {
  if (value > 0.25) return high;
  if (value < -0.25) return low;
  return middle;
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
      <dt className="font-medium">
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
  const warning = doubts({
    onePhoto: difference === null,
    photosDiffer: difference !== null && !photosAgree,
    unevenLight: !evenLight,
    noPaper: !usedPaper,
  });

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

        <ol className="space-y-3" aria-label="Your three closest seasons">
          {top.map(({ season, chance }, i) => (
            <li key={season}>
              <div className={`flex justify-between gap-4 ${i ? "" : "font-bold"}`}>
                <span>{season}</span>
                <span className="lining-nums tabular-nums">{percent(chance)}</span>
              </div>
              <div className="mt-1 h-3 rounded-sm bg-white" aria-hidden="true">
                <div className="h-full rounded-sm bg-ink" style={{ width: percent(chance) }} />
              </div>
            </li>
          ))}
        </ol>

        {photosAgree && <p>Your two photos gave the same reading.</p>}
        {warning && <p>{warning}</p>}

        {props.canContinue && (
          <button
            type="button"
            className={`button ${roundsDone ? "button-quiet" : "button-main"}`}
            onClick={props.onDuel}
          >
            {roundsDone ? "Do 4 more rounds" : "Start the Drape Duel"}
          </button>
        )}
        <StartOver className="self-start" onConfirm={props.onStartOver} />
      </Compact>

      {props.children}

      <div className="mt-12 space-y-14">
        {roundsDone > 0 && (
          <>
            <nav aria-label="Your result" className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
              {PARTS.map(([id, label]) => (
                <a key={id} href={`#${id}`} className="choice flex items-center">
                  {label}
                </a>
              ))}
            </nav>
            <TryOn key={first.season} season={first.season} shot={shot} hair={hair} />
            <MakeupMap
              shot={shot}
              season={first.season}
              coloring={averagePosition(odds)}
              style={props.style}
              onStyleChange={props.onStyleChange}
            />
            <section aria-labelledby="keep" className="tray">
              <h2 id="keep">Take it shopping</h2>
              <p className="max-w-prose">
                Keep the palette on this device, or save it as a picture. When you&apos;re choosing
                a color, <Link href={`/check#${seasonSlug(first.season)}`} className="underline">check the item against your palette</Link>.
              </p>
              <KeepPalette key={first.season} season={first.season} />
            </section>
          </>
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
                        className="mb-2 block h-12 rounded-lg border border-black/25"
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
