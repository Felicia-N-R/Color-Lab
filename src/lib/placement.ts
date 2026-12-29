import { FACE_OVAL, LIPS_INNER, LIPS_OUTER } from "./landmarks";
import type { Eyelid, Look, StepId } from "./looks";
import type { Point } from "./measure";

export type Shape =
  | { kind: "blob"; center: Point; rx: number; ry: number; angle: number }
  | { kind: "area"; points: Point[]; hole?: Point[] }
  | { kind: "line"; points: Point[]; width: number };

export type Zone = {
  step: StepId;
  /** Which of the step's colors to use. */
  shade: "contour" | "blush" | "highlight" | "lid" | "crease" | "outer" | "liner" | "lips";
  shape: Shape;
  /** Width of the blended edge, in pixels. */
  soft: number;
  strength: number;
  /** The face outline. Nothing lands outside it. */
  within: Point[];
};

// Mesh points for one side of the face, from the outside in.
type Side = {
  upperLash: number[];
  crease: number[];
  aboveCrease: number[];
  lowerLash: number[];
  belowLash: number[];
  apple: [number, number];
  cheekbone: number;
  underEye: number;
  temple: number;
  earTop: number;
  ear: number;
  belowEar: number;
  mouth: number;
  jaw: number[];
  /** Beside the bridge, then above the nostril. */
  noseSide: [number, number];
  browTail: number;
  browUnder: number;
};

const RIGHT: Side = {
  upperLash: [33, 246, 161, 160, 159, 158, 157, 173, 133],
  crease: [130, 247, 30, 29, 27, 28, 56, 190, 243],
  aboveCrease: [226, 113, 225, 224, 223, 222, 221, 189, 244],
  lowerLash: [33, 7, 163, 144, 145, 153, 154, 155, 133],
  belowLash: [130, 25, 110, 24, 23, 22, 26, 112, 243],
  apple: [50, 205],
  cheekbone: 116,
  underEye: 119,
  temple: 127,
  earTop: 234,
  ear: 93,
  belowEar: 132,
  mouth: 61,
  jaw: [172, 136, 150, 149],
  noseSide: [193, 198],
  browTail: 46,
  browUnder: 53,
};

const LEFT: Side = {
  upperLash: [263, 466, 388, 387, 386, 385, 384, 398, 362],
  crease: [359, 467, 260, 259, 257, 258, 286, 414, 463],
  aboveCrease: [446, 342, 445, 444, 443, 442, 441, 413, 464],
  lowerLash: [263, 249, 390, 373, 374, 380, 381, 382, 362],
  belowLash: [359, 255, 339, 254, 253, 252, 256, 341, 463],
  apple: [280, 425],
  cheekbone: 345,
  underEye: 348,
  temple: 356,
  earTop: 454,
  ear: 323,
  belowEar: 361,
  mouth: 291,
  jaw: [397, 365, 379, 378],
  noseSide: [417, 420],
  browTail: 276,
  browUnder: 283,
};

const mix = (p: Point, q: Point, t: number): Point => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
const plus = (p: Point, d: Point, length: number): Point => ({ x: p.x + d.x * length, y: p.y + d.y * length });
const direction = (from: Point, to: Point): Point => {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
};
const angleOf = (d: Point) => Math.atan2(d.y, d.x);

/**
 * Works out where a look goes on one face. Everything hangs off that person's
 * own cheekbones, eye angle and lip edge, so it follows their features instead
 * of an ideal face.
 */
export function placeMakeup(landmarks: Point[], look: Look, eyelid: Eyelid): Zone[] {
  const p = (i: number) => landmarks[i];
  const size = Math.hypot(p(454).x - p(234).x, p(454).y - p(234).y);
  const up = direction(p(152), p(10));
  const within = FACE_OVAL.map(p);
  const zones: Zone[] = [];
  const add = (step: StepId, shade: Zone["shade"], strength: number, soft: number, shape: Shape) => {
    if (strength > 0) zones.push({ step, shade, strength, soft: soft * size, shape, within });
  };
  const blob = (center: Point, rx: number, ry: number, along: Point): Shape => ({
    kind: "blob",
    center,
    rx: rx * size,
    ry: ry * size,
    angle: angleOf(along),
  });
  const line = (points: Point[], width: number): Shape => ({ kind: "line", points, width: width * size });

  for (const side of [RIGHT, LEFT]) {
    const at = (ids: number[]) => ids.map(p);
    const apple = mix(p(side.apple[0]), p(side.apple[1]), 0.4);
    const cheekLine = direction(p(side.apple[0]), mix(p(side.temple), p(side.earTop), 0.55));
    const outer = p(side.upperLash[0]);
    const inner = p(side.upperLash[side.upperLash.length - 1]);
    const outward = direction(inner, outer);

    // Contour
    const hollow = mix(p(side.ear), p(side.belowEar), 0.35);
    add("contour", "contour", look.contour.cheeks, 0.045, line([hollow, mix(hollow, p(side.mouth), 0.52)], 0.045));
    add("contour", "contour", look.contour.jaw, 0.04, line(at(side.jaw).map((point) => mix(point, p(4), 0.07)), 0.04));
    add("contour", "contour", look.contour.nose, 0.02, line([mix(p(side.noseSide[0]), p(6), 0.3), mix(p(side.noseSide[1]), p(5), 0.35)], 0.018));

    // Blush
    const { place, strength } = look.blush;
    if (place === "high") {
      add("blush", "blush", strength, 0, blob(mix(p(side.cheekbone), p(side.apple[0]), 0.35), 0.2, 0.085, cheekLine));
    } else if (place === "temple") {
      add("blush", "blush", strength, 0, blob(mix(p(side.apple[0]), mix(p(side.temple), p(side.earTop), 0.55), 0.45), 0.24, 0.09, cheekLine));
    } else if (place === "under-eye") {
      add("blush", "blush", strength, 0, blob(mix(p(side.underEye), p(side.apple[0]), 0.4), 0.17, 0.095, outward));
    } else {
      add("blush", "blush", strength, 0, blob(apple, 0.18, 0.14, cheekLine));
    }

    // Highlight
    const glow = look.highlight.strength;
    const glows = new Set(look.highlight.places);
    if (glows.has("cheekbone")) {
      add("highlight", "highlight", glow, 0, blob(plus(p(side.cheekbone), up, size * 0.02), 0.12, 0.05, cheekLine));
    }
    if (glows.has("inner-eye")) {
      add("highlight", "highlight", glow, 0, blob(plus(inner, outward, size * -0.012), 0.03, 0.025, outward));
    }
    if (glows.has("brow")) {
      add("highlight", "highlight", glow * 0.8, 0, blob(plus(p(side.browUnder), up, size * -0.03), 0.075, 0.022, outward));
    }

    // Eyes. With a hidden crease, the middle shade has to sit higher to show.
    const lash = at(side.upperLash);
    const crease = at(side.crease);
    const above = at(side.aboveCrease);
    const reach = eyelid === "Hooded" || eyelid === "Monolid" ? 1 : 0.7;
    const top = crease.map((point, i) => mix(point, above[i], reach));
    const base = crease.map((point, i) => mix(lash[i], point, 0.75));
    add("shadow", "lid", look.eyes.lid, 0.008, { kind: "area", points: [...lash, ...[...crease].reverse()] });
    add("shadow", "crease", look.eyes.crease, 0.02, { kind: "area", points: [...base, ...[...top].reverse()] });
    const corner = direction(outer, p(side.browTail));
    add("shadow", "outer", look.eyes.outer, 0, blob(
      plus(plus(outer, outward, size * 0.02), corner, size * 0.03),
      0.085,
      0.05,
      direction(outer, plus(plus(outer, outward, 1), corner, 0.8)),
    ));
    if (look.eyes.under !== "none") {
      const below = at(side.belowLash);
      const lower = at(side.lowerLash);
      const shimmer = look.eyes.under === "shimmer";
      const depth = shimmer ? 1 : 0.55;
      add("shadow", shimmer ? "lid" : "crease", shimmer ? 0.5 : 0.35, 0.01, {
        kind: "area",
        points: [...lower, ...lower.map((point, i) => mix(point, below[i], depth)).reverse()],
      });
    }

    if (look.liner) {
      // Turn the wing up or down from this eye's own angle.
      const wing = { thin: null, wing: [0.075, 0.55], puppy: [0.055, -0.12], siren: [0.12, 0.2] }[look.liner];
      const tip = wing && plus(plus(outer, outward, size * wing[0]), up, size * wing[0] * wing[1]);
      const points = [...lash].reverse();
      if (look.liner === "siren") points.unshift(plus(plus(inner, outward, size * -0.03), up, size * -0.008));
      const thin = eyelid === "Hooded" || eyelid === "Monolid" ? 0.7 : 1;
      add("liner", "liner", 0.9, 0.004, line(tip ? [...points, tip] : points, 0.011 * thin));
    }
  }

  if (look.blush.place === "nose") {
    add("blush", "blush", look.blush.strength * 0.75, 0.04, line([mix(p(119), p(50), 0.4), p(195), mix(p(348), p(280), 0.4)], 0.05));
  }
  if (look.highlight.places.includes("nose")) {
    add("highlight", "highlight", look.highlight.strength, 0.012, line([p(6), p(197), p(195), p(5)], 0.018));
  }
  if (look.highlight.places.includes("lip")) {
    add("highlight", "highlight", look.highlight.strength, 0, blob(mix(p(0), p(164), 0.35), 0.045, 0.022, direction(p(61), p(291))));
  }

  // Lips
  const outerLip = LIPS_OUTER.map(p);
  const innerLip = LIPS_INNER.map(p);
  const { finish, strength } = look.lips;
  const whole: Shape = { kind: "area", points: outerLip, hole: innerLip };
  if (finish === "gradient") {
    add("lips", "lips", strength * 0.4, 0.008, whole);
    add("lips", "lips", strength, 0.03, {
      kind: "area",
      points: outerLip.map((point, i) => mix(point, innerLip[i], 0.5)),
      hole: innerLip,
    });
  } else {
    add("lips", "lips", strength, 0.006, whole);
  }
  if (finish === "lined") add("lips", "outer", 0.3, 0.006, line([...outerLip, outerLip[0]], 0.01));
  if (finish === "gloss") {
    add("lips", "highlight", 0.3, 0, blob(mix(p(14), p(17), 0.45), 0.075, 0.018, direction(p(61), p(291))));
  }
  return zones;
}

/** Distance to the nearest edge of a path. */
function edgeDistance(x: number, y: number, points: Point[], closed: boolean): number {
  let best = Infinity;
  for (let i = closed ? 0 : 1, j = closed ? points.length - 1 : 0; i < points.length; j = i++) {
    const a = points[j];
    const b = points[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - a.x - t * dx, y - a.y - t * dy));
  }
  return best;
}

const inside = (x: number, y: number, polygon: Point[]) => {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) result = !result;
  }
  return result;
};

const ease = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

/** How much of a zone's color lands on a point, from 0 to 1. */
export function coverageAt(zone: Zone, x: number, y: number): number {
  const amount = shapeCoverage(zone, x, y);
  if (!amount || !inside(x, y, zone.within)) return 0;
  // Fade out over the last stretch before the edge of the face.
  return amount * ease(edgeDistance(x, y, zone.within, true) / Math.max(4, zone.soft));
}

function shapeCoverage({ shape, soft }: Zone, x: number, y: number): number {
  const blur = Math.max(0.75, soft);
  if (shape.kind === "blob") {
    const dx = x - shape.center.x;
    const dy = y - shape.center.y;
    const cos = Math.cos(shape.angle);
    const sin = Math.sin(shape.angle);
    const d = ((dx * cos + dy * sin) / shape.rx) ** 2 + ((dy * cos - dx * sin) / shape.ry) ** 2;
    return d >= 1 ? 0 : (1 - d) ** 1.5;
  }
  if (shape.kind === "line") {
    return ease((shape.width / 2 + blur - edgeDistance(x, y, shape.points, false)) / (blur * 1.5));
  }
  const signed = edgeDistance(x, y, shape.points, true) * (inside(x, y, shape.points) ? 1 : -1);
  const filled = ease((signed + blur) / (blur * 2));
  if (!shape.hole || !filled) return filled;
  // Teeth and the open mouth stay clear.
  const hole = edgeDistance(x, y, shape.hole, true) * (inside(x, y, shape.hole) ? 1 : -1);
  return filled * (1 - ease((hole + 0.75) / 1.5));
}

export function zoneBounds({ shape, soft }: Zone) {
  const points =
    shape.kind === "blob"
      ? [
          { x: shape.center.x - Math.max(shape.rx, shape.ry), y: shape.center.y - Math.max(shape.rx, shape.ry) },
          { x: shape.center.x + Math.max(shape.rx, shape.ry), y: shape.center.y + Math.max(shape.rx, shape.ry) },
        ]
      : shape.points;
  const margin = soft + (shape.kind === "line" ? shape.width : 1);
  const xs = points.map((q) => q.x);
  const ys = points.map((q) => q.y);
  const x = Math.min(...xs) - margin;
  const y = Math.min(...ys) - margin;
  return { x, y, width: Math.max(...xs) + margin - x, height: Math.max(...ys) + margin - y };
}
