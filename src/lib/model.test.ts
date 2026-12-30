import { describe, expect, it } from "vitest";
import { hexToLab } from "./color";
import { AVERAGE, coloringFrom, FACES, NOSES, proportions } from "./model";
import type { Point } from "./measure";

/** Just the points the proportions use, placed for a face of a given build. */
function face({ width = 0.868, jaw = 0.775, chin = 0.419, nose = 0.233, scale = 300, tilt = 0 } = {}): Point[] {
  const points: Point[] = Array.from({ length: 478 }, () => ({ x: 0, y: 0 }));
  const w = scale * width;
  const put = (left: number, right: number, share: number, y: number) => {
    points[left] = { x: 500 - (w * share) / 2, y };
    points[right] = { x: 500 + (w * share) / 2, y };
  };
  put(234, 454, 1, 150);
  put(172, 397, jaw, 240);
  put(149, 378, chin, 285);
  put(129, 358, nose, 180);
  points[10] = { x: 500, y: 0 };
  points[152] = { x: 500, y: scale };
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
  return points.map(({ x, y }) => ({ x: x * cos - y * sin, y: x * sin + y * cos }));
}

describe("matching the model to someone", () => {
  it("draws an average face as average, at any size or tilt", () => {
    for (const options of [{}, { scale: 900 }, { tilt: 0.2 }]) {
      const drawn = proportions(face(options));
      for (const key of Object.keys(AVERAGE) as (keyof typeof AVERAGE)[]) {
        expect(drawn.face[key], key).toBeCloseTo(AVERAGE[key], 0);
      }
      expect(drawn.nose).toBeCloseTo(NOSES.Medium, 0);
    }
  });

  it("moves each part in the right direction", () => {
    const { face: wide } = proportions(face({ width: 0.95 }));
    expect(wide.cheek).toBeGreaterThan(AVERAGE.cheek);
    expect(wide.bottom).toBeLessThan(AVERAGE.bottom);
    const { face: square } = proportions(face({ jaw: 0.85, chin: 0.48 }));
    expect(square.jaw).toBeGreaterThan(AVERAGE.jaw);
    expect(square.chin).toBeGreaterThan(AVERAGE.chin);
    expect(square.curve).toBeLessThan(AVERAGE.curve);
    expect(proportions(face({ nose: 0.29 })).nose).toBeGreaterThan(NOSES.Medium + 2);
    expect(proportions(face({ nose: 0.19 })).nose).toBeLessThan(NOSES.Medium - 1);
  });

  it("never draws a broken face, however odd the photo", () => {
    for (const extreme of [{ width: 1.6 }, { width: 0.4 }, { jaw: 1.4, chin: 1 }, { jaw: 0.3, chin: 0.05 }, { nose: 0.9 }]) {
      const { face: drawn, nose } = proportions(face(extreme));
      expect(drawn.jaw).toBeLessThan(drawn.cheek);
      expect(drawn.chin).toBeLessThan(drawn.jaw);
      expect(drawn.bottom).toBeGreaterThan(350);
      expect(drawn.bottom).toBeLessThan(390);
      expect(nose).toBeLessThan(23);
    }
  });

  it("uses the person's own colors, and copes without hair or eyes", () => {
    const skin = hexToLab("#8f5a3c");
    const full = coloringFrom({ skin, hair: hexToLab("#2e1c16"), brow: null, iris: hexToLab("#3f261a"), lips: null });
    expect(full.skin).toBe("#8f5a3c");
    expect(full.hair).toBe("#2e1c16");
    expect(hexToLab(full.shade).L).toBeLessThan(skin.L);
    const bare = coloringFrom({ skin, hair: null, brow: null, iris: null, lips: null });
    expect(bare.hair).toMatch(/^#/);
    expect(bare.iris).toMatch(/^#/);
  });

  it("offers shapes that are all drawable", () => {
    for (const shape of Object.values(FACES)) {
      expect(shape.chin).toBeLessThan(shape.jaw);
      expect(shape.jaw).toBeLessThan(shape.cheek);
    }
  });
});
