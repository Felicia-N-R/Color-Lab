export type Rgb = [number, number, number];
export type Lab = { L: number; a: number; b: number };
export type Lch = { L: number; C: number; h: number };

const WHITE = { X: 0.95047, Y: 1, Z: 1.08883 };
const DEG = 180 / Math.PI;

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** One 0..255 sRGB channel to linear light, 0..1. */
export function toLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** One linear channel back to 0..255 sRGB, clipped. */
export function fromLinear(value: number): number {
  const v = clamp(value, 0, 1);
  return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
}

export function linearToLab([r, g, b]: Rgb): Lab {
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / WHITE.X);
  const y = f((0.2126729 * r + 0.7151522 * g + 0.072175 * b) / WHITE.Y);
  const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / WHITE.Z);
  return { L: 116 * y - 16, a: 500 * (x - y), b: 200 * (y - z) };
}

/** Linear RGB, unclipped, so callers can tell when a color is out of gamut. */
export function labToLinear({ L, a, b }: Lab): Rgb {
  const fy = (L + 16) / 116;
  const inverse = (t: number) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));
  const X = WHITE.X * inverse(fy + a / 500);
  const Y = WHITE.Y * inverse(fy);
  const Z = WHITE.Z * inverse(fy - b / 200);
  return [
    3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z,
    -0.969266 * X + 1.8760108 * Y + 0.041556 * Z,
    0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z,
  ];
}

export function labToLch({ L, a, b }: Lab): Lch {
  return { L, C: Math.hypot(a, b), h: (Math.atan2(b, a) * DEG + 360) % 360 };
}

export function lchToLab({ L, C, h }: Lch): Lab {
  return { L, a: C * Math.cos(h / DEG), b: C * Math.sin(h / DEG) };
}

export function hexToLab(hex: string): Lab {
  const n = Number.parseInt(hex.slice(1), 16);
  return linearToLab([toLinear(n >> 16), toLinear((n >> 8) & 255), toLinear(n & 255)]);
}

export function labToHex(lab: Lab): string {
  return `#${labToLinear(lab)
    .map((v) => Math.round(fromLinear(v)).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** The highest chroma sRGB can show at this lightness and hue. */
export function maxChroma(L: number, h: number): number {
  let low = 0;
  let high = 140;
  for (let i = 0; i < 20; i++) {
    const mid = (low + high) / 2;
    const inside = labToLinear(lchToLab({ L, C: mid, h })).every((v) => v >= -1e-4 && v <= 1.0001);
    if (inside) low = mid;
    else high = mid;
  }
  return low;
}

/** Individual Typology Angle, a standard measure of skin depth. */
export const ita = ({ L, b }: Lab) => Math.atan2(L - 50, b) * DEG;

/** CIEDE2000 color difference (Sharma, Wu and Dalal, 2005). */
export function deltaE(x: Lab, y: Lab): number {
  const meanC = (Math.hypot(x.a, x.b) + Math.hypot(y.a, y.b)) / 2;
  const g = 0.5 * (1 - Math.sqrt(meanC ** 7 / (meanC ** 7 + 25 ** 7)));
  const p = labToLch({ ...x, a: x.a * (1 + g) });
  const q = labToLch({ ...y, a: y.a * (1 + g) });

  const dL = q.L - p.L;
  const dC = q.C - p.C;
  const gray = p.C * q.C === 0;
  let dh = gray ? 0 : q.h - p.h;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(p.C * q.C) * Math.sin(dh / 2 / DEG);

  const L = (p.L + q.L) / 2;
  const C = (p.C + q.C) / 2;
  let h = p.h + q.h;
  if (!gray) h = Math.abs(p.h - q.h) <= 180 ? h / 2 : h < 360 ? (h + 360) / 2 : (h - 360) / 2;

  const t =
    1 -
    0.17 * Math.cos((h - 30) / DEG) +
    0.24 * Math.cos((2 * h) / DEG) +
    0.32 * Math.cos((3 * h + 6) / DEG) -
    0.2 * Math.cos((4 * h - 63) / DEG);
  const sL = 1 + (0.015 * (L - 50) ** 2) / Math.sqrt(20 + (L - 50) ** 2);
  const sC = 1 + 0.045 * C;
  const sH = 1 + 0.015 * C * t;
  const rotation =
    -Math.sin((60 * Math.exp(-(((h - 275) / 25) ** 2))) / DEG) *
    2 *
    Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7));

  return Math.sqrt(
    (dL / sL) ** 2 + (dC / sC) ** 2 + (dH / sH) ** 2 + rotation * (dC / sC) * (dH / sH),
  );
}
