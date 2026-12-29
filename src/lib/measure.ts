import { clamp, deltaE, fromLinear, linearToLab, toLinear, type Lab, type Rgb } from "./color";
import {
  CHEEK_LEFT,
  CHEEK_RIGHT,
  CHIN,
  EYE_LEFT,
  EYE_RIGHT,
  FACE_OVAL,
  BROW_LEFT,
  BROW_RIGHT,
  FOREHEAD,
  IRIS_LEFT,
  IRIS_RIGHT,
  LOWER_LIP,
} from "./landmarks";

export type Point = { x: number; y: number };
export type Box = { x: number; y: number; width: number; height: number };
export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
/** One class index per cell. May be smaller than the photo. */
export type Mask = { data: Uint8Array; width: number; height: number };

export const MASK = { background: 0, hair: 1, bodySkin: 2, faceSkin: 3, clothes: 4, other: 5 };

export type FaceColors = {
  skin: Lab;
  hair: Lab | null;
  brow: Lab | null;
  iris: Lab | null;
  lips: Lab | null;
};

export type FaceReading = {
  colors: FaceColors;
  /** How far apart the two cheeks are in lightness. High means side light. */
  cheekGap: number;
  /** Share of cheek pixels that are blown out. */
  clipped: number;
};

const NO_CORRECTION: Rgb = [1, 1, 1];
/** Share of light that plain office paper reflects. */
const PAPER_REFLECTANCE = 0.86;
/** CIEDE2000 distance from the skin below which an iris reading is discarded. */
const EYELID_LIMIT = 8;
/** Share of the face outline a region map must mark as face to be used. */
const TRUSTED_SHARE = 0.6;
const LUT = Float32Array.from({ length: 256 }, (_, i) => toLinear(i));

const median = (values: number[]) => {
  const sorted = [...values].sort((x, y) => x - y);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

export const medianLab = (labs: Lab[]): Lab => ({
  L: median(labs.map((c) => c.L)),
  a: median(labs.map((c) => c.a)),
  b: median(labs.map((c) => c.b)),
});

export function insidePolygon(x: number, y: number, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const p = polygon[i];
    const q = polygon[j];
    if (p.y > y !== q.y > y && x < ((q.x - p.x) * (y - p.y)) / (q.y - p.y) + p.x) inside = !inside;
  }
  return inside;
}

export type Paper = { gains: Rgb } | { problem: string };

/**
 * Reads the white paper and returns the per-channel gains that cancel out the
 * color and strength of the room light.
 */
export function readPaper(pixels: Pixels, box: Box): Paper {
  const channels: [number[], number[], number[]] = [[], [], []];
  let clipped = 0;
  const x0 = Math.max(0, Math.round(box.x));
  const y0 = Math.max(0, Math.round(box.y));
  const x1 = Math.min(pixels.width, Math.round(box.x + box.width));
  const y1 = Math.min(pixels.height, Math.round(box.y + box.height));
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * pixels.width + x) * 4;
      const { data } = pixels;
      if (Math.max(data[i], data[i + 1], data[i + 2]) >= 252) clipped++;
      for (let c = 0; c < 3; c++) channels[c].push(LUT[data[i + c]]);
    }
  }
  const count = channels[0].length;
  if (count < 60) return { problem: "The paper is outside the photo." };
  if (clipped / count > 0.05) return { problem: "The paper is too bright. Tilt it away from the window." };

  const paper = channels.map(median) as Rgb;
  const brightness = 0.2126 * paper[0] + 0.7152 * paper[1] + 0.0722 * paper[2];
  if (brightness < 0.16) return { problem: "No white paper found there." };

  const green = channels[1];
  const mean = green.reduce((sum, v) => sum + v, 0) / count;
  const spread = Math.sqrt(green.reduce((sum, v) => sum + (v - mean) ** 2, 0) / count);
  if (spread / mean > 0.16) return { problem: "Fill the box with plain paper, no folds or print." };

  // Daylight and lamps tint paper, but never as strongly as a colored object.
  const [r, g, b] = paper;
  if (Math.max(r, g, b) / Math.min(r, g, b) > 3) return { problem: "That doesn't look like white paper." };

  return { gains: paper.map((v) => clamp(PAPER_REFLECTANCE / v, 0.4, 6)) as Rgb };
}

/** Median color of a patch, as you see it. For items, not faces. */
export function readColor(pixels: Pixels, box: Box, gains: Rgb = NO_CORRECTION): Lab {
  const labs: Lab[] = [];
  const x0 = clamp(Math.round(box.x), 0, pixels.width - 1);
  const y0 = clamp(Math.round(box.y), 0, pixels.height - 1);
  const x1 = clamp(Math.round(box.x + box.width), x0 + 1, pixels.width);
  const y1 = clamp(Math.round(box.y + box.height), y0 + 1, pixels.height);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * pixels.width + x) * 4;
      labs.push(
        linearToLab([0, 1, 2].map((c) => Math.min(1, LUT[pixels.data[i + c]] * gains[c])) as Rgb),
      );
    }
  }
  return medianLab(labs);
}

type Sample = { lab: Lab; clipped: number } | null;

/** Which pixels to use, from darkest (0) to lightest (1). Skips shine and shadow. */
type Range = [from: number, to: number];
const MIDDLE: Range = [0.2, 0.8];
/** Brow hairs are thin, so the lighter pixels between them are skin. */
const DARKEST: Range = [0.03, 0.3];

/** Median color of the pixels that pass `keep`. */
function sample(
  pixels: Pixels,
  bounds: Box,
  gains: Rgb,
  keep: (x: number, y: number) => boolean,
  range = MIDDLE,
  minimum = 25,
): Sample {
  const labs: Lab[] = [];
  let clipped = 0;
  const x0 = Math.max(0, Math.floor(bounds.x));
  const y0 = Math.max(0, Math.floor(bounds.y));
  const x1 = Math.min(pixels.width - 1, Math.ceil(bounds.x + bounds.width));
  const y1 = Math.min(pixels.height - 1, Math.ceil(bounds.y + bounds.height));
  const step = Math.max(1, Math.floor(Math.sqrt(((x1 - x0) * (y1 - y0)) / 6000)));
  for (let y = y0; y <= y1; y += step) {
    for (let x = x0; x <= x1; x += step) {
      if (!keep(x + 0.5, y + 0.5)) continue;
      const i = (y * pixels.width + x) * 4;
      const { data } = pixels;
      if (Math.max(data[i], data[i + 1], data[i + 2]) >= 252) {
        clipped++;
        continue;
      }
      labs.push(
        linearToLab([
          LUT[data[i]] * gains[0],
          LUT[data[i + 1]] * gains[1],
          LUT[data[i + 2]] * gains[2],
        ]),
      );
    }
  }
  if (labs.length < minimum) return null;
  labs.sort((p, q) => p.L - q.L);
  return {
    lab: medianLab(labs.slice(Math.floor(labs.length * range[0]), Math.ceil(labs.length * range[1]))),
    clipped: clipped / (clipped + labs.length),
  };
}

const boundsOf = (points: Point[]): Box => {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
};

const maskAt = (mask: Mask, size: { width: number; height: number }, x: number, y: number) =>
  mask.data[
    Math.min(mask.height - 1, Math.floor((y / size.height) * mask.height)) * mask.width +
      Math.min(mask.width - 1, Math.floor((x / size.width) * mask.width))
  ];

/**
 * Returns the region map only if it agrees with the face landmarks.
 *
 * Google's model card reports lower accuracy for this map on the darkest skin
 * tones. A bad map can label cheeks as hair, so we check it against the
 * landmarks and do without it when most of the face isn't marked as face.
 */
export function trustedMask(mask: Mask | null, landmarks: Point[], size: { width: number; height: number }) {
  if (!mask) return null;
  const oval = FACE_OVAL.map((i) => landmarks[i]);
  const bounds = boundsOf(oval);
  let inside = 0;
  let face = 0;
  for (let row = 0; row < 40; row++) {
    for (let column = 0; column < 40; column++) {
      const x = bounds.x + ((column + 0.5) / 40) * bounds.width;
      const y = bounds.y + ((row + 0.5) / 40) * bounds.height;
      if (!insidePolygon(x, y, oval)) continue;
      inside++;
      const kind = maskAt(mask, size, x, y);
      // "Other" covers glasses.
      if (kind === MASK.faceSkin || kind === MASK.bodySkin || kind === MASK.other) face++;
    }
  }
  return face / inside >= TRUSTED_SHARE ? mask : null;
}

export function readFace(
  pixels: Pixels,
  landmarks: Point[],
  options: { gains?: Rgb; mask?: Mask | null; skipHair?: boolean } = {},
): FaceReading | null {
  const { gains = NO_CORRECTION, mask = null, skipHair = false } = options;
  const pick = (indices: number[]) => indices.map((i) => landmarks[i]);
  const region = (indices: number[], range?: Range) => {
    const polygon = pick(indices);
    return sample(pixels, boundsOf(polygon), gains, (x, y) => insidePolygon(x, y, polygon), range);
  };
  const skinRegion = (indices: number[]) => {
    const polygon = pick(indices);
    return sample(
      pixels,
      boundsOf(polygon),
      gains,
      (x, y) =>
        insidePolygon(x, y, polygon) && (!mask || maskAt(mask, pixels, x, y) !== MASK.hair),
    );
  };

  const left = skinRegion(CHEEK_LEFT);
  const right = skinRegion(CHEEK_RIGHT);
  if (!left || !right) return null;
  const skin = [left, right, skinRegion(FOREHEAD), skinRegion(CHIN)].filter((s) => s !== null);

  const iris = [
    [IRIS_LEFT, EYE_LEFT],
    [IRIS_RIGHT, EYE_RIGHT],
  ].map(([ring, eye]) => {
    const [center, ...edge] = pick(ring);
    const lids = pick(eye);
    const radius = edge.reduce((sum, p) => sum + Math.hypot(p.x - center.x, p.y - center.y), 0) / edge.length;
    // Between the pupil and the dark outer ring, and never on the eyelid.
    return sample(
      pixels,
      { x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2 },
      gains,
      (x, y) => {
        const distance = Math.hypot(x - center.x, y - center.y) / radius;
        return distance > 0.45 && distance < 0.88 && insidePolygon(x, y, lids);
      },
      [0.25, 0.75],
      12,
    );
  });

  const face = boundsOf(landmarks);
  const hair =
    mask && !skipHair
      ? sample(
          pixels,
          {
            x: face.x - face.width * 0.6,
            y: face.y - face.height * 0.7,
            width: face.width * 2.2,
            height: face.height * 2.2,
          },
          gains,
          (x, y) => maskAt(mask, pixels, x, y) === MASK.hair,
          [0.25, 0.75],
          150,
        )
      : null;

  const combine = (samples: Sample[]) => {
    const labs = samples.flatMap((s) => (s ? [s.lab] : []));
    return labs.length ? medianLab(labs) : null;
  };

  const skinColor = medianLab(skin.map((s) => s.lab));
  const irisColor = combine(iris);

  return {
    colors: {
      skin: skinColor,
      hair: hair?.lab ?? null,
      brow: combine([region(BROW_LEFT, DARKEST), region(BROW_RIGHT, DARKEST)]),
      // An "iris" the color of skin is an eyelid.
      iris: irisColor && deltaE(irisColor, skinColor) > EYELID_LIMIT ? irisColor : null,
      lips: combine([region(LOWER_LIP)]),
    },
    cheekGap: Math.abs(left.lab.L - right.lab.L),
    clipped: Math.max(left.clipped, right.clipped),
  };
}

/** Median of several readings, region by region. */
export function mergeColors(readings: FaceColors[]): FaceColors {
  const merge = (key: keyof FaceColors) => {
    const labs = readings.flatMap((r) => (r[key] ? [r[key]] : []));
    return labs.length ? medianLab(labs) : null;
  };
  return {
    skin: medianLab(readings.map((r) => r.skin)),
    hair: merge("hair"),
    brow: merge("brow"),
    iris: merge("iris"),
    lips: merge("lips"),
  };
}

/** Applies the paper correction to a whole photo, in place. */
export function correctPixels(pixels: Pixels, gains: Rgb): void {
  const tables = gains.map((gain) =>
    Uint8ClampedArray.from({ length: 256 }, (_, i) => fromLinear(LUT[i] * gain)),
  );
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    for (let c = 0; c < 3; c++) data[i + c] = tables[c][data[i + c]];
  }
}

/** Variance of the Laplacian on the green channel. Low means blurry. */
export function sharpness(pixels: Pixels, box: Box): number {
  const x0 = Math.max(1, Math.floor(box.x));
  const y0 = Math.max(1, Math.floor(box.y));
  const x1 = Math.min(pixels.width - 1, Math.ceil(box.x + box.width));
  const y1 = Math.min(pixels.height - 1, Math.ceil(box.y + box.height));
  const at = (x: number, y: number) => pixels.data[(y * pixels.width + x) * 4 + 1];
  let sum = 0;
  let squares = 0;
  let count = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const v = 4 * at(x, y) - at(x - 1, y) - at(x + 1, y) - at(x, y - 1) - at(x, y + 1);
      sum += v;
      squares += v * v;
      count++;
    }
  }
  return count ? squares / count - (sum / count) ** 2 : 0;
}
