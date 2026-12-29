import { describe, expect, it } from "vitest";
import { deltaE, hexToLab, labToLinear, fromLinear, linearToLab, toLinear, type Lab } from "./color";
import { applyBlush, applyLipstick } from "./makeup";
import { colorPosition, matchColor } from "./match";
import type { Pixels, Point } from "./measure";
import { PALETTES } from "./palettes";
import { seasonFromSlug, seasonSlug } from "./saved";
import { SEASONS } from "./seasons";

describe("checking a color", () => {
  it("accepts every season's own palette", () => {
    for (const season of SEASONS) {
      const { lips, cheeks, eyes, clothes } = PALETTES[season];
      for (const [name, hex] of [...lips, ...cheeks, ...eyes, ...clothes]) {
        const result = matchColor(hexToLab(hex), season);
        expect(`${season} ${name}: ${result.verdict}`).not.toContain("away");
        expect(result.nearest.name).toBe(name);
      }
    }
  });

  it("never calls a color to wear sparingly a match", () => {
    for (const season of SEASONS) {
      for (const [name, hex] of PALETTES[season].sparing) {
        expect(`${season} ${name}: ${matchColor(hexToLab(hex), season).verdict}`).not.toContain("match");
      }
    }
  });

  it("explains a clash in plain words", () => {
    expect(matchColor(hexToLab("#FF6A13"), "Cool Winter")).toMatchObject({
      verdict: "away",
      reason: "It's warmer than Cool Winter colors usually are.",
    });
    expect(matchColor(hexToLab("#FF2F92"), "Soft Autumn").reason).toMatch(/brighter|cooler/);
    expect(matchColor(hexToLab("#1B1B1B"), "Light Summer").reason).toContain("deeper");
  });

  it("does not call grays warm or cool", () => {
    for (const hex of ["#808080", "#c8c8c8", "#202020"]) {
      expect(Math.abs(colorPosition(hexToLab(hex)).warmth)).toBeLessThan(0.05);
    }
  });
});

describe("makeup preview", () => {
  const SIZE = 120;
  const paint = (lab: Lab) => labToLinear(lab).map((v) => Math.round(fromLinear(v)));
  function patch(skin: Lab): Pixels {
    const data = new Uint8ClampedArray(SIZE * SIZE * 4);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        // Fine stripes stand in for lip lines.
        data.set([...paint({ ...skin, L: skin.L + (x % 4 < 2 ? 3 : -3) }), 255], (y * SIZE + x) * 4);
      }
    }
    return { data, width: SIZE, height: SIZE };
  }
  const at = ({ data }: Pixels, x: number, y: number): Lab => {
    const i = (y * SIZE + x) * 4;
    return linearToLab([toLinear(data[i]), toLinear(data[i + 1]), toLinear(data[i + 2])]);
  };
  const square = (r: number): Point[] => [
    { x: 60 - r, y: 60 - r },
    { x: 60 + r, y: 60 - r },
    { x: 60 + r, y: 60 + r },
    { x: 60 - r, y: 60 + r },
  ];
  const skins: Lab[] = [{ L: 72, a: 10, b: 14 }, { L: 55, a: 16, b: 24 }, { L: 32, a: 13, b: 17 }];

  it("moves lips to the chosen color on every skin tone, and keeps their texture", () => {
    const color = hexToLab("#A3122E");
    for (const skin of skins) {
      const pixels = patch(skin);
      applyLipstick(pixels, { outer: square(40), inner: square(10) }, color, 1);
      const bare = deltaE(skin, color);
      const one = at(pixels, 32, 60);
      const two = at(pixels, 34, 60);
      // Real lipstick lets a little of the lip show through.
      expect(deltaE({ ...one, L: (one.L + two.L) / 2 }, color)).toBeLessThan(bare * 0.3);
      expect(Math.abs(one.L - two.L)).toBeGreaterThan(4);
    }
  });

  it("leaves teeth and the rest of the face untouched", () => {
    const pixels = patch(skins[1]);
    const before = pixels.data.slice();
    applyLipstick(pixels, { outer: square(40), inner: square(10) }, hexToLab("#A3122E"), 1);
    for (const [x, y] of [[60, 60], [5, 5], [110, 60]]) {
      expect([...pixels.data.slice((y * SIZE + x) * 4, (y * SIZE + x) * 4 + 4)]).toEqual([
        ...before.slice((y * SIZE + x) * 4, (y * SIZE + x) * 4 + 4),
      ]);
    }
  });

  it("adds blush without lightening or darkening skin much", () => {
    for (const skin of skins) {
      const pixels = patch(skin);
      const before = at(pixels, 60, 60);
      applyBlush(pixels, [{ x: 60, y: 60 }], 30, hexToLab("#F5A97F"));
      const after = at(pixels, 60, 60);
      expect(Math.abs(after.L - before.L)).toBeLessThan(6);
      expect(deltaE(after, before)).toBeGreaterThan(1);
    }
  });
});

describe("season links", () => {
  it("turns seasons into addresses and back", () => {
    for (const season of SEASONS) expect(seasonFromSlug(`#${seasonSlug(season)}`)).toBe(season);
    for (const bad of ["", "#", "bright-monday", "<script>"]) expect(seasonFromSlug(bad)).toBeNull();
  });
});
