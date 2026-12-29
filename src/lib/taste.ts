import { LOOK_NAMES, lookNamed, type Look, type LookName } from "./looks";

/** How likely each look is to be someone's favorite. Adds up to 1. */
export type Taste = Record<LookName, number>;
export type LookPair = [LookName, LookName];

export const STYLE_ROUNDS = 7;

/** How firmly picks follow taste. Our own guess until real picks exist. */
const FIRMNESS = 5;
/** The share of picks that are a mis-tap or a whim, so one slip can't rule a look out. */
const SLIPS = 0.12;

const LINER = { thin: 0.3, puppy: 0.6, wing: 0.7, siren: 1 };

const everyPair = (value: (a: number, b: number) => number) =>
  Object.fromEntries(
    LOOK_NAMES.map((name, a) => [name, Object.fromEntries(LOOK_NAMES.map((other, b) => [other, value(a, b)]))]),
  ) as Record<LookName, Record<LookName, number>>;

/** What sets looks apart at a glance, read from the looks themselves. */
const traits = ({ eyes, liner, contour, blush, lips, highlight }: Look) => [
  eyes.lid + eyes.crease + eyes.outer,
  liner ? LINER[liner] : 0,
  contour.cheeks + contour.jaw + contour.nose,
  blush.strength,
  lips.strength,
  highlight.strength + (eyes.under === "shimmer" ? 0.2 : 0),
];

const distances = (() => {
  const all = LOOK_NAMES.map((name) => traits(lookNamed(name)));
  const ranges = all[0].map((_, i) => {
    const values = all.map((t) => t[i]);
    return Math.max(...values) - Math.min(...values);
  });
  const between = (x: number[], y: number[]) =>
    Math.hypot(...x.map((v, i) => (v - y[i]) / ranges[i])) / Math.sqrt(x.length);
  return everyPair((a, b) => between(all[a], all[b]));
})();

const pickChance = (favorite: LookName, picked: LookName, other: LookName) =>
  SLIPS / 2 +
  (1 - SLIPS) / (1 + Math.exp(-FIRMNESS * (distances[favorite][other] - distances[favorite][picked])));

const everyLook = (chance: (name: LookName) => number): Taste => {
  const raw = LOOK_NAMES.map(chance);
  const total = raw.reduce((sum, v) => sum + v, 0);
  return Object.fromEntries(LOOK_NAMES.map((name, i) => [name, raw[i] / total])) as Taste;
};

export const openTaste = (): Taste => everyLook(() => 1);

export const learn = (taste: Taste, picked: LookName, other: LookName): Taste =>
  everyLook((name) => taste[name] * pickChance(name, picked, other));

export const rankedTaste = (taste: Taste) =>
  LOOK_NAMES.map((name) => ({ name, chance: taste[name] })).sort((a, b) => b.chance - a.chance);

/** The style someone's picks point to, or null if they don't point anywhere. */
export function favoriteIn(taste: Taste): LookName | null {
  const [first] = rankedTaste(taste);
  return first.chance > 2 / LOOK_NAMES.length ? first.name : null;
}

const doubt = (taste: Taste) =>
  LOOK_NAMES.reduce((sum, name) => (taste[name] ? sum - taste[name] * Math.log2(taste[name]) : sum), 0);

/** The unseen pair whose answer should clear up the most doubt. */
export function nextLooks(taste: Taste, seen: LookPair[]): LookPair {
  const wasSeen = (a: LookName, b: LookName) => seen.some((pair) => pair.includes(a) && pair.includes(b));
  const pairs = LOOK_NAMES.flatMap((a, i) => LOOK_NAMES.slice(i + 1).map((b): LookPair => [a, b]));
  const doubtAfter = ([a, b]: LookPair) => {
    const chanceA = LOOK_NAMES.reduce((sum, name) => sum + taste[name] * pickChance(name, a, b), 0);
    return chanceA * doubt(learn(taste, a, b)) + (1 - chanceA) * doubt(learn(taste, b, a));
  };
  // A look that was in both of the last two rounds sits the next one out.
  const last = seen.slice(-2);
  const tired = (name: LookName) => last.length === 2 && last.every((pair) => pair.includes(name));
  const fresh = pairs.filter(([a, b]) => !wasSeen(a, b));
  const rested = fresh.filter(([a, b]) => !tired(a) && !tired(b));
  const best = (rested.length ? rested : fresh)
    .reduce((x, y) => (doubtAfter(y) < doubtAfter(x) - 1e-9 ? y : x));
  // Swap sides every other round, so a habit of tapping one side cancels out.
  return seen.length % 2 ? [best[1], best[0]] : best;
}
