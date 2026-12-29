import { fromLinear, hexToLab, labToLinear, linearToLab, toLinear, type Lab } from "./color";
import type { Shades } from "./looks";
import { insidePolygon, medianLab, type Box, type Pixels, type Point } from "./measure";
import { coverageAt, zoneBounds, type Zone } from "./placement";

const LUT = Float32Array.from({ length: 256 }, (_, i) => toLinear(i));

/** How strongly makeup covers a point, from 0 to 1. */
type Coverage = (x: number, y: number) => number;

/**
 * Moves the skin under `coverage` toward a makeup color. `keepDepth` is how
 * much of its own light and dark the skin keeps: 1 only changes the hue, and
 * 0 covers it like liner. Anything above 0 keeps lines, shine and texture.
 */
function tint(pixels: Pixels, box: Box, color: Lab, coverage: Coverage, keepDepth: number): void {
  const { data, width, height } = pixels;
  const x0 = Math.max(0, Math.floor(box.x));
  const y0 = Math.max(0, Math.floor(box.y));
  const x1 = Math.min(width, Math.ceil(box.x + box.width));
  const y1 = Math.min(height, Math.ceil(box.y + box.height));

  const touched: { i: number; amount: number; lab: Lab }[] = [];
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * width + x) * 4;
      const amount = data[i + 3] ? coverage(x + 0.5, y + 0.5) : 0;
      if (amount > 0.01) {
        touched.push({ i, amount, lab: linearToLab([LUT[data[i]], LUT[data[i + 1]], LUT[data[i + 2]]]) });
      }
    }
  }
  if (!touched.length) return;
  const base = medianLab(touched.map((t) => t.lab));
  const deepen = (color.L - base.L) * (1 - keepDepth);
  for (const { i, amount, lab } of touched) {
    // The same product looks less colorful in shadow, such as between lashes.
    const lit = keepDepth ? Math.min(1.1, lab.L / base.L) : 1;
    const rgb = labToLinear({
      L: Math.min(100, Math.max(0, lab.L + (keepDepth ? deepen : color.L - lab.L) * amount)),
      a: lab.a + (color.a * lit - lab.a) * amount,
      b: lab.b + (color.b * lit - lab.b) * amount,
    });
    for (let c = 0; c < 3; c++) data[i + c] = Math.round(fromLinear(rgb[c]));
  }
}

const bounds = (points: Point[], margin: number): Box => {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs) - margin;
  const y = Math.min(...ys) - margin;
  return { x, y, width: Math.max(...xs) + margin - x, height: Math.max(...ys) + margin - y };
};

/** Colors the lips and leaves teeth alone. `soft` is the edge blur in pixels. */
export function applyLipstick(
  pixels: Pixels,
  lips: { outer: Point[]; inner: Point[] },
  color: Lab,
  soft: number,
): void {
  const steps = [-1, -0.33, 0.33, 1];
  const coverage: Coverage = (x, y) => {
    let hits = 0;
    for (const dx of steps) {
      for (const dy of steps) {
        const px = x + dx * soft;
        const py = y + dy * soft;
        if (insidePolygon(px, py, lips.outer) && !insidePolygon(px, py, lips.inner)) hits++;
      }
    }
    return (hits / 16) * 0.85;
  };
  tint(pixels, bounds(lips.outer, soft), color, coverage, 0.15);
}

/** Adds a soft blush on both cheeks. */
export function applyBlush(pixels: Pixels, cheeks: Point[], radius: number, color: Lab): void {
  for (const cheek of cheeks) {
    const coverage: Coverage = (x, y) => {
      const distance = Math.hypot((x - cheek.x) / (radius * 1.15), (y - cheek.y) / radius);
      return distance >= 1 ? 0 : 0.42 * (1 - distance ** 2) ** 2;
    };
    const box = {
      x: cheek.x - radius * 1.15,
      y: cheek.y - radius,
      width: radius * 2.3,
      height: radius * 2,
    };
    // Blush adds color, not darkness.
    tint(pixels, box, color, coverage, 0.8);
  }
}

// How much of the skin's own light and dark each product leaves alone.
const KEEP_DEPTH: Record<Zone["shade"], number> = {
  contour: 0.1,
  blush: 0.8,
  highlight: 0.4,
  lid: 0.45,
  crease: 0.35,
  outer: 0.25,
  liner: 0,
  lips: 0.15,
};

/** Blends a whole look onto the face, in place. */
export function applyLook(pixels: Pixels, zones: Zone[], shades: Shades): void {
  for (const zone of zones) {
    const color = hexToLab(shades[zone.shade].hex);
    // Vivid blush needs a lighter hand for the same effect.
    const hand = zone.shade === "blush" ? Math.min(1, 36 / Math.hypot(color.a, color.b)) : 1;
    tint(
      pixels,
      zoneBounds(zone),
      color,
      (x, y) => coverageAt(zone, x, y) * zone.strength * hand,
      KEEP_DEPTH[zone.shade],
    );
  }
}
