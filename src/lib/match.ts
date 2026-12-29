import { clamp, hexToLab, labToLch, type Lab } from "./color";
import { PALETTES } from "./palettes";
import { AXES, positionOf, type Axis, type Position, type Season } from "./seasons";

export type Verdict = "match" | "maybe" | "away";
export type ColorMatch = {
  verdict: Verdict;
  reason: string;
  /** The closest color in the season's palette. */
  nearest: { name: string; hex: string };
};

// How warm each hue looks in fabric or makeup, from cool (-1) to warm (1).
const HUE_WARMTH = [
  [0, -0.5],
  [20, -0.1],
  [45, 0.8],
  [75, 1],
  [105, 0.8],
  [130, 0.2],
  [160, -0.3],
  [200, -0.2],
  [250, -0.9],
  [290, -0.8],
  [330, -0.7],
  [360, -0.5],
];

function hueWarmth(h: number): number {
  const i = HUE_WARMTH.findIndex(([hue]) => h <= hue);
  if (i <= 0) return HUE_WARMTH[0][1];
  const [h0, w0] = HUE_WARMTH[i - 1];
  const [h1, w1] = HUE_WARMTH[i];
  return w0 + ((h - h0) / (h1 - h0)) * (w1 - w0);
}

/** Places an item's color on the same three axes as the seasons. */
export function colorPosition(color: Lab): Position {
  const { L, C, h } = labToLch(color);
  return {
    // Near-grays have a hue on paper, but nobody sees them as warm or cool.
    warmth: hueWarmth(h) * Math.min(1, C / 18),
    depth: clamp((60 - L) / 35, -1, 1),
    clarity: clamp((C - 35) / 30, -1, 1),
  };
}

const TOO: Record<Axis, [low: string, high: string]> = {
  warmth: ["cooler", "warmer"],
  depth: ["lighter", "deeper"],
  clarity: ["more muted", "brighter"],
};

// Weight and limits were set on the 384 "best" and "avoid" colors of the open
// 12-season set at github.com/huxy0822-max/12-season-color-analysis-palettes.
const CLASH_WEIGHT = 30;
const MATCH_LIMIT = 26;
const MAYBE_LIMIT = 44;

/** Judges whether a color works near the face for someone of this season. */
export function matchColor(color: Lab, season: Season): ColorMatch {
  const { lips, cheeks, eyes, clothes } = PALETTES[season];
  const [nearest] = [...clothes, ...lips, ...cheeks, ...eyes]
    .map(([name, hex]) => {
      const swatch = hexToLab(hex);
      return { name, hex, distance: Math.hypot(color.L - swatch.L, color.a - swatch.a, color.b - swatch.b) };
    })
    .sort((a, b) => a.distance - b.distance);

  const item = colorPosition(color);
  const ideal = positionOf(season);
  // Only pulling the opposite way counts as a clash.
  const clashes = AXES.map((axis) => ({
    axis,
    size: Math.max(0, -item[axis] * Math.sign(ideal[axis])) * Math.abs(ideal[axis]),
  }));
  const score = nearest.distance + CLASH_WEIGHT * clashes.reduce((sum, c) => sum + c.size, 0);
  const verdict = score < MATCH_LIMIT ? "match" : score < MAYBE_LIMIT ? "maybe" : "away";

  const worst = clashes.reduce((a, b) => (b.size > a.size ? b : a));
  const direction = TOO[worst.axis][item[worst.axis] > 0 ? 1 : 0];
  const reason =
    verdict === "match"
      ? `It sits close to ${nearest.name.toLowerCase()} in your palette.`
      : worst.size > 0.1
        ? `It's ${direction} than ${season} colors usually are.`
        : `It's some way from your palette. The closest color there is ${nearest.name.toLowerCase()}.`;
  return { verdict, reason, nearest: { name: nearest.name, hex: nearest.hex } };
}
