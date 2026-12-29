import type { Rgb } from "./color";
import type { DrapePair } from "./drapes";
import type { FaceColors } from "./measure";
import {
  oddsFromReading,
  ranked,
  SEASONS,
  skinStrength,
  type Axis,
  type AxisReading,
  type Odds,
  type Season,
} from "./seasons";

export const LIGHTS = ["Daylight by a window", "Lamps", "Both"] as const;
export const FEELINGS = ["Yes", "Partly", "No"] as const;

/** One drape round. `side` is +1 for the warm, deep or clear drape. */
export type Round = {
  pair: DrapePair;
  side: 1 | -1 | null;
  seconds: number;
  /** Set when this round showed an earlier pair again, to check the quiz. */
  repeatOf: number | null;
};

export type TesterAnswers = {
  code: string;
  device: string;
  light: (typeof LIGHTS)[number] | null;
  feelsRight: (typeof FEELINGS)[number] | null;
  knownSeason: Season | null;
};

type Triple = [L: number, a: number, b: number];
type Pick = { season: Season; chance: number };

/** Everything a tester sends back. Numbers and their own answers only. */
export type Report = {
  kind: "color-lab-result";
  version: 1;
  id: string;
  date: string;
  tester: TesterAnswers;
  photos: {
    from: "camera" | "upload";
    colors: Record<keyof FaceColors, Triple | null>;
    /** Skin color strength compared with typical photographed skin. 1 is typical. */
    skinStrength: number;
    /** How the white paper corrected red, green and blue. Null without paper. */
    paperCorrection: Triple | null;
    cheekGap: number;
  }[];
  photoDifference: number | null;
  reading: Record<Axis, number>;
  photoOnly: Pick[];
  quiz: {
    axis: Axis;
    left: string;
    right: string;
    picked: "left" | "right" | "unsure";
    side: 1 | -1 | null;
    seconds: number;
    repeatOf: number | null;
  }[];
  afterQuiz: Pick[];
};

const round = (value: number, digits = 1) => Number(value.toFixed(digits));
const topThree = (odds: Odds): Pick[] =>
  ranked(odds)
    .slice(0, 3)
    .map(({ season, chance }) => ({ season, chance: round(chance, 3) }));

export function buildReport(input: {
  id: string;
  date: Date;
  tester: TesterAnswers;
  shots: { from: "camera" | "upload"; colors: FaceColors; gains: Rgb | null; cheekGap: number }[];
  difference: number | null;
  reading: AxisReading;
  rounds: Round[];
  odds: Odds;
}): Report {
  const triple = (lab: FaceColors[keyof FaceColors]): Triple | null =>
    lab && [round(lab.L), round(lab.a), round(lab.b)];
  return {
    kind: "color-lab-result",
    version: 1,
    id: input.id,
    date: input.date.toISOString().slice(0, 10),
    tester: { ...input.tester, code: input.tester.code.trim(), device: input.tester.device.trim() },
    photos: input.shots.map(({ from, colors, gains, cheekGap }) => ({
      from,
      colors: {
        skin: triple(colors.skin),
        hair: triple(colors.hair),
        brow: triple(colors.brow),
        iris: triple(colors.iris),
        lips: triple(colors.lips),
      },
      skinStrength: round(skinStrength(colors.skin), 2),
      paperCorrection: gains && [round(gains[0], 2), round(gains[1], 2), round(gains[2], 2)],
      cheekGap: round(cheekGap),
    })),
    photoDifference: input.difference === null ? null : round(input.difference),
    reading: {
      warmth: round(input.reading.warmth.value, 2),
      depth: round(input.reading.depth.value, 2),
      clarity: round(input.reading.clarity.value, 2),
    },
    photoOnly: topThree(oddsFromReading(input.reading)),
    quiz: input.rounds.map(({ pair, side, seconds, repeatOf }) => ({
      axis: pair.axis,
      left: pair.drapes[0].hex,
      right: pair.drapes[1].hex,
      picked: side === null ? "unsure" : pair.drapes[0].side === side ? "left" : "right",
      side,
      seconds: round(seconds),
      repeatOf,
    })),
    afterQuiz: topThree(input.odds),
  };
}

export const reportFileName = ({ tester, id }: Report) =>
  `color-lab-${tester.code.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "tester"}-${id.slice(0, 6)}.json`;

const isSeason = (value: unknown): value is Season => SEASONS.includes(value as Season);
const isPicks = (value: unknown): value is Pick[] =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((p) => isSeason(p?.season) && Number.isFinite(p?.chance));

/** Reads a tester's file. Returns null for anything that isn't one. */
export function parseReport(text: string): Report | null {
  let data: Report;
  try {
    data = JSON.parse(text.trim().replace(/[\u201c\u201d]/g, '"'));
  } catch {
    return null;
  }
  const valid =
    data?.kind === "color-lab-result" &&
    data.version === 1 &&
    typeof data.id === "string" &&
    typeof data.tester?.code === "string" &&
    typeof data.tester.device === "string" &&
    (data.tester.knownSeason === null || isSeason(data.tester.knownSeason)) &&
    Array.isArray(data.photos) &&
    data.photos.length > 0 &&
    data.photos.every(
      (p) =>
        Array.isArray(p?.colors?.skin) &&
        p.colors.skin.length === 3 &&
        p.colors.skin.every(Number.isFinite) &&
        Number.isFinite(p.skinStrength),
    ) &&
    Array.isArray(data.quiz) &&
    data.quiz.every((q) => [1, -1, null].includes(q?.side) && Number.isFinite(q.seconds)) &&
    isPicks(data.photoOnly) &&
    isPicks(data.afterQuiz);
  return valid ? data : null;
}
