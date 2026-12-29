import { labToHex, lchToLab, maxChroma } from "./color";
import type { Axis, Position } from "./seasons";

export type Drape = {
  hex: string;
  name: string;
  /** +1 for the warm, deep or clear option, -1 for its opposite. */
  side: 1 | -1;
};
export type DrapePair = { axis: Axis; drapes: [Drape, Drape] };

/** The same pair with left and right swapped. */
export const swapped = ({ axis, drapes: [left, right] }: DrapePair): DrapePair => ({
  axis,
  drapes: [right, left],
});

type Hue = { h: number; name: string };

// Each row is one color family in a warm and a cool version. Rounds cycle
// through the rows so one disliked color can't decide an axis.
const FAMILIES: { warm: Hue; cool: Hue; chromaLimit?: number }[] = [
  { warm: { h: 48, name: "coral" }, cool: { h: 8, name: "rose" } },
  { warm: { h: 112, name: "olive" }, cool: { h: 168, name: "jade" } },
  { warm: { h: 75, name: "camel" }, cool: { h: 330, name: "mauve" }, chromaLimit: 22 },
  { warm: { h: 200, name: "teal" }, cool: { h: 275, name: "blue" } },
];

const drape = (L: number, C: number, h: number, name: string, side: 1 | -1): Drape => ({
  hex: labToHex(lchToLab({ L, C, h })),
  name,
  side,
});

/**
 * Two drapes that differ on one axis only, so the pick answers one question.
 * `asked` is how many times this axis has come up before.
 */
export function makePair(
  axis: Axis,
  asked: number,
  near: Position,
  random: () => number = Math.random,
): DrapePair {
  const family = FAMILIES[asked % FAMILIES.length];
  const hue = near.warmth >= 0 ? family.warm : family.cool;
  let pair: [Drape, Drape];

  if (axis === "warmth") {
    const L = 62 - 18 * near.depth;
    const wanted = Math.min(family.chromaLimit ?? 99, Math.max(26, 34 + 16 * near.clarity));
    const C = Math.min(wanted, maxChroma(L, family.warm.h), maxChroma(L, family.cool.h));
    pair = [
      drape(L, C, family.warm.h, family.warm.name, 1),
      drape(L, C, family.cool.h, family.cool.name, -1),
    ];
  } else if (axis === "depth") {
    const wanted = family.chromaLimit ?? 30 + 10 * near.clarity;
    const C = Math.min(wanted, maxChroma(80, hue.h), maxChroma(34, hue.h));
    pair = [
      drape(34, C, hue.h, `deep ${hue.name}`, 1),
      drape(80, C, hue.h, `pale ${hue.name}`, -1),
    ];
  } else {
    const L = 60 - 12 * near.depth;
    pair = [
      drape(L, Math.min(58, maxChroma(L, hue.h)), hue.h, `clear ${hue.name}`, 1),
      drape(L, 11, hue.h, `muted ${hue.name}`, -1),
    ];
  }

  return { axis, drapes: random() < 0.5 ? pair : [pair[1], pair[0]] };
}
