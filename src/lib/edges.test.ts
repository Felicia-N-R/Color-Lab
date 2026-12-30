import { describe, expect, it } from "vitest";
import { cleanEdge } from "./edges";

const SIZE = 80;
const HAIR = [48, 34, 28];
const GRAY = 217;

/** A dark disc on a colored wall, with a rough outline that is a few pixels off. */
function scene(wall: number[], off: number) {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  const outline = new Uint8ClampedArray(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    const far = Math.hypot((i % SIZE) - 40, Math.floor(i / SIZE) - 40);
    const hair = Math.min(1, Math.max(0, 25.5 - far));
    for (let c = 0; c < 3; c++) data[i * 4 + c] = HAIR[c] * hair + wall[c] * (1 - hair);
    data[i * 4 + 3] = 255;
    outline[i] = 255 * Math.min(1, Math.max(0, (25 + off - far) / 5 + 0.5));
  }
  return { pixels: { data, width: SIZE, height: SIZE }, outline };
}

/** What the cut-out looks like on the app's gray, as a row from the center out. */
const onGray = ({ data }: { data: Uint8ClampedArray }) =>
  Array.from({ length: 40 }, (_, step) => {
    const i = (40 * SIZE + 40 + step) * 4;
    const alpha = data[i + 3] / 255;
    return [0, 1, 2].map((c) => data[i + c] * alpha + GRAY * (1 - alpha));
  });

describe("photo edges", () => {
  for (const [name, wall] of Object.entries({ blue: [60, 110, 190], green: [70, 150, 80], white: [250, 250, 250] })) {
    for (const off of [-3, 0, 3]) {
      it(`leaves no ${name} rim when the outline is ${off} pixels off`, () => {
        const { pixels, outline } = scene(wall, off);
        cleanEdge(pixels, outline, 6);
        const row = onGray(pixels);
        // Every pixel lies on the way from hair to gray, with no third color in it.
        for (const [step, color] of row.entries()) {
          const t = (color[1] - HAIR[1]) / (GRAY - HAIR[1]);
          for (let c = 0; c < 3; c++) {
            expect(Math.abs(color[c] - (HAIR[c] + (GRAY - HAIR[c]) * t)), `${step} px out`).toBeLessThan(9);
          }
        }
        // The edge lands where the hair really ends.
        const edge = row.findIndex((color) => color[1] > (HAIR[1] + GRAY) / 2);
        expect(edge).toBeGreaterThanOrEqual(24);
        expect(edge).toBeLessThanOrEqual(27);
      });
    }
  }

  it("keeps the inside untouched and the outside empty", () => {
    const { pixels, outline } = scene([60, 110, 190], 2);
    const before = pixels.data.slice();
    cleanEdge(pixels, outline, 6);
    const center = (40 * SIZE + 40) * 4;
    expect([...pixels.data.slice(center, center + 4)]).toEqual([...before.slice(center, center + 4)]);
    expect(pixels.data[3]).toBe(0);
  });

  it("leaves no scraps of a busy background", () => {
    const { pixels, outline } = scene([200, 190, 180], 2);
    const { data } = pixels;
    for (let i = 0; i < SIZE * SIZE; i++) {
      const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
      // Dark and red marks on the wall, and a stray patch the outline took for hair.
      if (Math.hypot(x - 40, y - 40) > 26 && (x * 7 + y * 3) % 9 < 3) data.set(y % 2 ? [40, 30, 30] : [170, 40, 40], i * 4);
      if (Math.hypot(x - 72, y - 10) < 4) outline[i] = 255;
    }
    cleanEdge(pixels, outline, 6);
    for (let i = 0; i < SIZE * SIZE; i++) {
      const far = Math.hypot((i % SIZE) - 40, Math.floor(i / SIZE) - 40);
      if (far > 31) expect(data[i * 4 + 3], `${far.toFixed(0)} px out`).toBe(0);
      // Whatever shows at the rim has the color of hair, not of the wall.
      if (far > 27 && data[i * 4 + 3] > 40) expect(data[i * 4]).toBeLessThan(90);
      if (far < 18) expect(data[i * 4 + 3]).toBe(255);
    }
  });

  it("follows the outline when hair and wall look the same", () => {
    const { pixels, outline } = scene([52, 38, 32], 0);
    cleanEdge(pixels, outline, 6);
    const alphas = Array.from({ length: 40 }, (_, step) => pixels.data[(40 * SIZE + 40 + step) * 4 + 3]);
    expect(alphas[15]).toBe(255);
    expect(alphas[38]).toBe(0);
    for (let i = 1; i < alphas.length; i++) expect(alphas[i]).toBeLessThanOrEqual(alphas[i - 1] + 1);
  });
});
