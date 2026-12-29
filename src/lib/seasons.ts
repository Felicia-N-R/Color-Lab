import { clamp, labToLch, type Lab } from "./color";
import type { FaceColors } from "./measure";

export const AXES = ["warmth", "depth", "clarity"] as const;
export type Axis = (typeof AXES)[number];
export type Position = Record<Axis, number>;
/** A measured position from -1 to 1, with how unsure we are about it. */
export type AxisReading = Record<Axis, { value: number; sigma: number }>;

// Where each season sits on the three axes. Warmth: cool to warm. Depth: light
// to deep. Clarity: soft to clear. Starting values, to be corrected by a color
// consultant. See docs/blueprint.md, section 4.4.
const POSITIONS = {
  "Light Spring": [0.5, -0.9, 0.3],
  "Warm Spring": [0.9, -0.3, 0.5],
  "Bright Spring": [0.4, -0.1, 0.9],
  "Light Summer": [-0.5, -0.9, -0.2],
  "Cool Summer": [-0.9, -0.3, -0.3],
  "Soft Summer": [-0.4, 0, -0.9],
  "Soft Autumn": [0.4, 0, -0.9],
  "Warm Autumn": [0.9, 0.3, -0.3],
  "Deep Autumn": [0.5, 0.9, -0.1],
  "Deep Winter": [-0.5, 0.9, 0.2],
  "Cool Winter": [-0.9, 0.4, 0.5],
  "Bright Winter": [-0.4, 0.2, 0.9],
} as const;

export type Season = keyof typeof POSITIONS;
export const SEASONS = Object.keys(POSITIONS) as Season[];
export type Odds = Record<Season, number>;

export const positionOf = (season: Season): Position => {
  const [warmth, depth, clarity] = POSITIONS[season];
  return { warmth, depth, clarity };
};

// Typical skin chroma in photographs at each lightness, from 6,816 retail
// foundation shades (The Pudding, 2021). Seven official NASA portraits matched
// it to within 3 on average. Cameras boost color, so instrument readings of
// skin (near 19) can't be used here.
const SKIN_CHROMA: Curve = [
  [25, 20],
  [35, 27],
  [45, 33],
  [55, 33],
  [65, 32],
  [75, 28],
  [85, 22],
];

// Typical hair chroma at each lightness. Black hair shows little color, blond
// hair a lot. Rounded from the averages Lumina published for 4,920 faces.
const HAIR_CHROMA: Curve = [
  [0, 0],
  [10, 5],
  [23, 10],
  [30, 14],
  [40, 17],
  [50, 19],
  [65, 21],
];

type Curve = readonly (readonly [L: number, value: number])[];

function read(table: Curve, L: number): number {
  if (L <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i];
    const [x0, y0] = table[i - 1];
    if (L <= x1) return y0 + ((L - x0) / (x1 - x0)) * (y1 - y0);
  }
  return table[table.length - 1][1];
}

/** Skin color strength compared with typical photographed skin. 1 is typical. */
export const skinStrength = (skin: Lab) => labToLch(skin).C / typicalSkinChroma(skin.L);
export const typicalSkinChroma = (L: number) => read(SKIN_CHROMA, L);
export const typicalHairChroma = (L: number) => read(HAIR_CHROMA, L);

const unit = (value: number) => clamp(value, -1, 1);

// Warm coloring shows up as more golden or red than usual for its depth. Skin
// hue angle is the textbook signal, but against 4,008 expert labels it did
// barely better than chance, while these two did clearly better, also for
// people with black hair or deep skin.
export const skinWarmth = (skin: Lab) => unit((labToLch(skin).C - typicalSkinChroma(skin.L)) / 8);
export const hairWarmth = (hair: Lab) => unit((labToLch(hair).C - typicalHairChroma(hair.L)) / 7);

function weightedMean(parts: [value: number, weight: number][]): number {
  const total = parts.reduce((sum, [, weight]) => sum + weight, 0);
  return parts.reduce((sum, [value, weight]) => sum + value * weight, 0) / total;
}

/** Turns measured colors into a position on the three axes. */
export function readAxes(
  colors: FaceColors,
  quality: { paper: boolean; photosAgree: boolean; evenLight: boolean },
): AxisReading {
  const { skin, hair, iris } = colors;
  const frame = hair ?? colors.brow;

  const warmth: [number, number][] = [[skinWarmth(skin), 0.5]];
  if (hair) warmth.push([hairWarmth(hair), 0.5]);

  const depth: [number, number][] = [[unit((62 - skin.L) / 14), 0.3]];
  if (frame) depth.push([unit((36 - frame.L) / 14), 0.6]);
  if (iris) depth.push([unit((32 - iris.L) / 20), 0.1]);

  // Deep skin can never reach the contrast of fair skin with black hair, so
  // compare with the most contrast this skin depth allows.
  const contrast = frame ? unit(((skin.L - frame.L) / Math.max(skin.L - 10, 15) - 0.6) / 0.3) : 0;

  const doubt = (quality.photosAgree ? 1 : 1.3) * (quality.evenLight ? 1 : 1.15);
  return {
    warmth: {
      value: weightedMean(warmth),
      sigma: 0.55 * doubt * (quality.paper ? 1 : 1.5) * (hair ? 1 : 1.2),
    },
    depth: {
      value: weightedMean(depth),
      sigma: 0.4 * doubt * (quality.paper ? 1 : 1.3) * (frame ? 1 : 1.5),
    },
    clarity: { value: contrast, sigma: 0.6 * doubt * (frame ? 1 : 2) },
  };
}

// Photos blur the differences between seasons: someone whose season sits at
// 0.9 on an axis measures nearer 0.35 on average.
const PHOTO_SCALE: Position = { warmth: 0.35, depth: 0.45, clarity: 0.35 };

/** Where a typical person of this season lands when measured from a photo. */
export const measuredPosition = (season: Season): Position => {
  const { warmth, depth, clarity } = positionOf(season);
  return {
    warmth: warmth * PHOTO_SCALE.warmth,
    depth: depth * PHOTO_SCALE.depth,
    clarity: clarity * PHOTO_SCALE.clarity,
  };
};

function normalize(weights: Odds): Odds {
  const total = SEASONS.reduce((sum, s) => sum + weights[s], 0);
  return Object.fromEntries(SEASONS.map((s) => [s, weights[s] / total])) as Odds;
}

export function oddsFromReading(reading: AxisReading): Odds {
  return normalize(
    Object.fromEntries(
      SEASONS.map((season) => {
        const position = measuredPosition(season);
        const distance = AXES.reduce(
          (sum, axis) => sum + ((reading[axis].value - position[axis]) / reading[axis].sigma) ** 2,
          0,
        );
        return [season, Math.exp(-distance / 2)];
      }),
    ) as Odds,
  );
}

// How strongly a season predicts a drape pick. At 1.7, someone half way along
// an axis picks the matching side about 70% of the time.
const PICK_STRENGTH = 1.7;
// Someone who likes muted coral will probably like muted olive too, so each
// repeat of the same question counts for less than the one before.
const REPEAT_VALUE = 0.75;
const chanceOfPositive = (season: Season, axis: Axis, askedBefore: number) =>
  1 / (1 + Math.exp(-PICK_STRENGTH * REPEAT_VALUE ** askedBefore * positionOf(season)[axis]));

/** `side` is +1 for the warm, deep or clear drape and -1 for its opposite. */
export function updateOdds(odds: Odds, axis: Axis, side: 1 | -1, askedBefore = 0): Odds {
  return normalize(
    Object.fromEntries(
      SEASONS.map((season) => {
        const positive = chanceOfPositive(season, axis, askedBefore);
        return [season, odds[season] * (side === 1 ? positive : 1 - positive)];
      }),
    ) as Odds,
  );
}

const entropy = (odds: Odds) =>
  -SEASONS.reduce((sum, s) => sum + (odds[s] > 0 ? odds[s] * Math.log(odds[s]) : 0), 0);

export const timesAsked = (asked: Axis[], axis: Axis) => asked.filter((a) => a === axis).length;

/** The question whose answer is expected to remove the most doubt. */
export function nextAxis(odds: Odds, asked: Axis[] = []): Axis {
  const remainingDoubt = (axis: Axis) => {
    const before = timesAsked(asked, axis);
    const positive = SEASONS.reduce((sum, s) => sum + odds[s] * chanceOfPositive(s, axis, before), 0);
    return (
      positive * entropy(updateOdds(odds, axis, 1, before)) +
      (1 - positive) * entropy(updateOdds(odds, axis, -1, before))
    );
  };
  return AXES.reduce((best, axis) => (remainingDoubt(axis) < remainingDoubt(best) ? axis : best));
}

export const averagePosition = (odds: Odds): Position =>
  Object.fromEntries(
    AXES.map((axis) => [axis, SEASONS.reduce((sum, s) => sum + odds[s] * positionOf(s)[axis], 0)]),
  ) as Position;

export const ranked = (odds: Odds) =>
  SEASONS.map((season) => ({ season, chance: odds[season] })).sort((x, y) => y.chance - x.chance);
