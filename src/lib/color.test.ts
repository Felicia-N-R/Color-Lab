import { describe, expect, it } from "vitest";
import { deltaE, hexToLab, ita, labToHex, labToLch, lchToLab, maxChroma } from "./color";

describe("color conversions", () => {
  it("matches published CIELAB values for sRGB primaries", () => {
    const red = hexToLab("#ff0000");
    expect(red.L).toBeCloseTo(53.24, 1);
    expect(red.a).toBeCloseTo(80.09, 1);
    expect(red.b).toBeCloseTo(67.2, 1);
    const white = hexToLab("#ffffff");
    expect(white.L).toBeCloseTo(100, 1);
    expect(Math.hypot(white.a, white.b)).toBeLessThan(0.05);
  });

  it("round-trips hex colors", () => {
    for (const hex of ["#b3123e", "#f9c9d4", "#8d5524", "#0b5b4c", "#010203"]) {
      expect(labToHex(hexToLab(hex))).toBe(hex);
      expect(labToHex(lchToLab(labToLch(hexToLab(hex))))).toBe(hex);
    }
  });

  it("stays inside the sRGB gamut at the reported maximum chroma", () => {
    const C = maxChroma(60, 48);
    const back = labToLch(hexToLab(labToHex(lchToLab({ L: 60, C, h: 48 }))));
    expect(back.C).toBeCloseTo(C, 0);
    expect(maxChroma(60, 48)).toBeGreaterThan(maxChroma(95, 48));
  });

  it("reads lighter skin as a higher ITA", () => {
    expect(ita({ L: 70, a: 10, b: 15 })).toBeGreaterThan(ita({ L: 40, a: 10, b: 15 }));
  });
});

// Reference pairs from Sharma, Wu and Dalal (2005), table 1.
describe("CIEDE2000", () => {
  it.each([
    [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
    [[50, -1.3802, -84.2814], [50, 0, -82.7485], 1.0],
    [[50, 0, 0], [50, -1, 2], 2.3669],
    [[50, 2.49, -0.001], [50, -2.49, 0.0009], 7.1792],
    [[50, 2.5, 0], [73, 25, -18], 27.1492],
    [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
    [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082],
  ])("%j to %j", ([L1, a1, b1], [L2, a2, b2], expected) => {
    const x = { L: L1, a: a1, b: b1 };
    const y = { L: L2, a: a2, b: b2 };
    expect(deltaE(x, y)).toBeCloseTo(expected, 3);
    expect(deltaE(y, x)).toBeCloseTo(expected, 3);
  });
});
