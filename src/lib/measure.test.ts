import { describe, expect, it } from "vitest";
import { deltaE, fromLinear, labToLinear, type Lab, type Rgb } from "./color";
import {
  BROW_LEFT,
  BROW_RIGHT,
  CHEEK_LEFT,
  CHEEK_RIGHT,
  CHIN,
  EYE_LEFT,
  EYE_RIGHT,
  FACE_OVAL,
  FOREHEAD,
  IRIS_LEFT,
  IRIS_RIGHT,
  LOWER_LIP,
} from "./landmarks";
import { correctPixels, MASK, mergeColors, readFace, readPaper, sharpness, trustedMask, type Pixels, type Point } from "./measure";
import { skinWarmth } from "./seasons";

const SKIN: Lab = { L: 58, a: 11, b: 17 };
const HAIR: Lab = { L: 20, a: 4, b: 8 };
const EYES: Lab = { L: 28, a: 8, b: 14 };
const LIPS: Lab = { L: 45, a: 24, b: 12 };
const PAPER_BOX = { x: 320, y: 180, width: 60, height: 80 };

/** Renders a color as a camera would see it under a tinted, dimmed light. */
const underLight = (lab: Lab, light: Rgb) =>
  labToLinear(lab).map((v, i) => Math.round(fromLinear(v * light[i])));

/** Places the landmarks of one feature on a circle. */
const ring = (indices: number[], cx: number, cy: number, r: number, into: Point[]) =>
  indices.forEach((index, i) => {
    const angle = (i / indices.length) * Math.PI * 2;
    into[index] = { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });

/** A flat test face with known colors, seen under a chosen light. */
function testFace(light: Rgb, skin = SKIN) {
  const width = 400;
  const height = 400;
  const landmarks: Point[] = Array.from({ length: 478 }, () => ({ x: 200, y: 200 }));
  ring(FOREHEAD, 200, 95, 18, landmarks);
  ring(CHEEK_RIGHT, 140, 220, 18, landmarks);
  ring(CHEEK_LEFT, 260, 220, 18, landmarks);
  ring(CHIN, 200, 305, 14, landmarks);
  ring(LOWER_LIP, 200, 265, 12, landmarks);
  ring(BROW_RIGHT, 155, 140, 9, landmarks);
  ring(BROW_LEFT, 245, 140, 9, landmarks);
  ring(EYE_RIGHT, 155, 170, 14, landmarks);
  ring(EYE_LEFT, 245, 170, 14, landmarks);
  for (const [ids, cx] of [[IRIS_RIGHT, 155], [IRIS_LEFT, 245]] as const) {
    landmarks[ids[0]] = { x: cx, y: 170 };
    ring([...ids.slice(1)], cx, 170, 11, landmarks);
  }

  const data = new Uint8ClampedArray(width * height * 4);
  const mask = { data: new Uint8Array(width * height), width, height };
  const near = (x: number, y: number, cx: number, cy: number, r: number) => Math.hypot(x - cx, y - cy) < r;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let lab: Lab = { L: 70, a: 0, b: 0 };
      let kind = MASK.background;
      if (near(x, y, 200, 200, 125)) [lab, kind] = [skin, MASK.faceSkin];
      if (y < 72 && near(x, y, 200, 150, 140)) [lab, kind] = [HAIR, MASK.hair];
      if (near(x, y, 155, 140, 10) || near(x, y, 245, 140, 10)) lab = HAIR;
      if (near(x, y, 155, 170, 12) || near(x, y, 245, 170, 12)) lab = EYES;
      if (near(x, y, 200, 265, 13)) lab = LIPS;
      const inPaper = x >= 315 && x < 385 && y >= 175 && y < 265;
      const rgb = inPaper
        ? light.map((v) => Math.round(fromLinear(0.86 * v)))
        : underLight(lab, light);
      const i = (y * width + x) * 4;
      data.set([...rgb, 255], i);
      mask.data[y * width + x] = inPaper ? MASK.other : kind;
    }
  }
  return { pixels: { data, width, height } as Pixels, landmarks, mask };
}

const lights: [string, Rgb][] = [
  ["daylight", [0.95, 0.95, 0.95]],
  ["a warm lamp", [0.95, 0.72, 0.42]],
  ["cool shade", [0.6, 0.7, 0.92]],
  ["dim daylight", [0.4, 0.4, 0.4]],
];

describe("paper correction", () => {
  it.each(lights)("recovers the true colors under %s", (_, light) => {
    const { pixels, landmarks, mask } = testFace(light);
    const paper = readPaper(pixels, PAPER_BOX);
    if (!("gains" in paper)) throw new Error(paper.problem);
    const reading = readFace(pixels, landmarks, { gains: paper.gains, mask })!;
    expect(deltaE(reading.colors.skin, SKIN)).toBeLessThan(1.5);
    expect(deltaE(reading.colors.hair!, HAIR)).toBeLessThan(2.5);
    expect(deltaE(reading.colors.iris!, EYES)).toBeLessThan(2.5);
    expect(deltaE(reading.colors.lips!, LIPS)).toBeLessThan(2);
  });

  it("matters: lamps read as warm and shade as cool without it", () => {
    const skin = { L: 58, a: 18, b: 27 };
    const shift = (light: Rgb) => {
      const { pixels, landmarks, mask } = testFace(light, skin);
      return skinWarmth(readFace(pixels, landmarks, { mask })!.colors.skin) - skinWarmth(skin);
    };
    expect(shift([0.95, 0.72, 0.42])).toBeGreaterThan(0.5);
    expect(shift([0.6, 0.7, 0.92])).toBeLessThan(-0.5);
  });

  it("holds up on deep and fair skin", () => {
    for (const skin of [{ L: 30, a: 11, b: 13 }, { L: 74, a: 8, b: 14 }]) {
      const { pixels, landmarks, mask } = testFace([0.95, 0.72, 0.42], skin);
      const paper = readPaper(pixels, PAPER_BOX);
      if (!("gains" in paper)) throw new Error(paper.problem);
      const reading = readFace(pixels, landmarks, { gains: paper.gains, mask })!;
      expect(deltaE(reading.colors.skin, skin)).toBeLessThan(2);
    }
  });

  it("rejects things that aren't white paper", () => {
    const { pixels } = testFace([0.95, 0.95, 0.95]);
    expect(readPaper(pixels, { x: 150, y: 40, width: 60, height: 25 })).toHaveProperty("problem");
    expect(readPaper(pixels, { x: 60, y: 150, width: 100, height: 100 })).toHaveProperty("problem");
    expect(readPaper(pixels, { x: 500, y: 500, width: 40, height: 40 })).toHaveProperty("problem");
    const blown = { ...pixels, data: new Uint8ClampedArray(pixels.data.length).fill(255) };
    expect(readPaper(blown, PAPER_BOX)).toHaveProperty("problem", expect.stringContaining("too bright"));
  });

  it("corrects a whole photo the same way", () => {
    const { pixels, landmarks, mask } = testFace([0.95, 0.72, 0.42]);
    const paper = readPaper(pixels, PAPER_BOX);
    if (!("gains" in paper)) throw new Error(paper.problem);
    correctPixels(pixels, paper.gains);
    const reading = readFace(pixels, landmarks, { mask })!;
    expect(deltaE(reading.colors.skin, SKIN)).toBeLessThan(2);
  });
});

describe("checking the region map", () => {
  const face = () => {
    const made = testFace([0.95, 0.95, 0.95], { L: 30, a: 11, b: 13 });
    ring(FACE_OVAL, 200, 200, 120, made.landmarks);
    return made;
  };

  it("keeps a map that matches the landmarks", () => {
    const { pixels, landmarks, mask } = face();
    expect(trustedMask(mask, landmarks, pixels)).toBe(mask);
  });

  it("drops a map that calls the face hair or background, and still reads the skin", () => {
    for (const wrong of [MASK.hair, MASK.background]) {
      const { pixels, landmarks, mask } = face();
      mask.data.fill(wrong);
      const trusted = trustedMask(mask, landmarks, pixels);
      expect(trusted).toBeNull();
      const reading = readFace(pixels, landmarks, { mask: trusted })!;
      expect(deltaE(reading.colors.skin, { L: 30, a: 11, b: 13 })).toBeLessThan(3);
      expect(reading.colors.hair).toBeNull();
      expect(reading.colors.brow).not.toBeNull();
    }
  });
});

describe("face reading", () => {
  it("skips hair when asked, and keeps the brows", () => {
    const { pixels, landmarks, mask } = testFace([0.95, 0.95, 0.95]);
    const reading = readFace(pixels, landmarks, { mask, skipHair: true })!;
    expect(reading.colors.hair).toBeNull();
    expect(reading.colors.brow).not.toBeNull();
  });

  it("ignores the skin between brow hairs", () => {
    const { pixels, landmarks, mask } = testFace([0.95, 0.95, 0.95]);
    const skin = underLight(SKIN, [0.95, 0.95, 0.95]);
    // Thin the brows: three of every five columns show skin.
    for (let y = 128; y < 152; y++) {
      for (let x = 140; x < 260; x++) if (x % 5 < 3) pixels.data.set(skin, (y * 400 + x) * 4);
    }
    const { brow } = readFace(pixels, landmarks, { mask })!.colors;
    expect(Math.abs(brow!.L - HAIR.L)).toBeLessThan(3);
  });

  it("drops an iris reading that is really an eyelid", () => {
    const { pixels, landmarks, mask } = testFace([0.95, 0.95, 0.95]);
    for (const i of [...IRIS_LEFT, ...IRIS_RIGHT, ...EYE_LEFT, ...EYE_RIGHT]) landmarks[i].y += 30;
    expect(readFace(pixels, landmarks, { mask })!.colors.iris).toBeNull();
  });

  it("takes the median of several photos", () => {
    const one = (L: number) => ({ skin: { L, a: 10, b: 15 }, hair: null, brow: null, iris: null, lips: null });
    expect(mergeColors([one(50), one(60), one(90)]).skin.L).toBe(60);
    expect(mergeColors([one(50), one(60)]).skin.L).toBe(55);
    expect(mergeColors([one(50)]).hair).toBeNull();
  });

  it("scores a crisp pattern sharper than a flat one", () => {
    const make = (value: (x: number, y: number) => number): Pixels => {
      const data = new Uint8ClampedArray(40 * 40 * 4);
      for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) data.fill(value(x, y), (y * 40 + x) * 4, (y * 40 + x) * 4 + 4);
      return { data, width: 40, height: 40 };
    };
    const box = { x: 0, y: 0, width: 40, height: 40 };
    expect(sharpness(make((x) => (x % 4 < 2 ? 80 : 160)), box)).toBeGreaterThan(sharpness(make((x) => 80 + x * 2), box) + 100);
  });
});
