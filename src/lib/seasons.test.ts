import { describe, expect, it } from "vitest";
import { deltaE, hexToLab, labToLch, lchToLab, type Lab } from "./color";
import { makePair } from "./drapes";
import type { FaceColors } from "./measure";
import { PALETTES } from "./palettes";
import {
  AXES,
  averagePosition,
  nextAxis,
  oddsFromReading,
  positionOf,
  ranked,
  readAxes,
  SEASONS,
  measuredPosition,
  timesAsked,
  typicalHairChroma,
  typicalSkinChroma,
  updateOdds,
  type Axis,
  type AxisReading,
  type Season,
} from "./seasons";

const good = { paper: true, photosAgree: true, evenLight: true };
const face = (skin: Lab, hair: Lab | null, iris: Lab | null): FaceColors => ({
  skin,
  hair,
  brow: hair,
  iris,
  lips: null,
});
/** Skin of this depth, with more (+) or less (-) color than is typical for it. */
const skinAt = (L: number, extra = 0) => lchToLab({ L, C: typicalSkinChroma(L) + extra, h: 56 });
const hairAt = (L: number, extra = 0) => lchToLab({ L, C: typicalHairChroma(L) + extra, h: 60 });
const blackHair = hairAt(12);
const darkEyes = { L: 15, a: 4, b: 6 };

/** Small seeded generator, so the simulation gives the same result every run. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("reading a face", () => {
  it("does not call deep skin warm or cool just for being deep", () => {
    for (const L of [30, 42, 55, 68, 78]) {
      const { warmth } = readAxes(face(skinAt(L), blackHair, darkEyes), good);
      expect(warmth.value).toBeCloseTo(0, 5);
    }
  });

  it("reads golden coloring as warmer than cool coloring at every depth", () => {
    for (const L of [32, 45, 58, 72]) {
      const golden = readAxes(face(skinAt(L, 6), hairAt(12, 3), darkEyes), good).warmth.value;
      const pink = readAxes(face(skinAt(L, -6), hairAt(12, -3), darkEyes), good).warmth.value;
      expect(golden).toBeGreaterThan(0.3);
      expect(pink).toBeLessThan(-0.3);
    }
  });

  it("gives deep and fair skin with black hair similar clarity", () => {
    const clarity = (L: number) =>
      readAxes(face(skinAt(L), blackHair, darkEyes), good).clarity.value;
    for (const deep of [30, 36, 44]) expect(Math.abs(clarity(deep) - clarity(70))).toBeLessThan(0.15);
  });

  it("does not call ordinary photographed people warm or cool", () => {
    // Rounded readings of seven official NASA portraits: skin, hair, iris.
    const portraits: [number[], number[], number[]][] = [
      [[59, 16, 31], [1, 0, 0], [11, 6, 8]],
      [[61, 18, 27], [10, 4, 3], [19, 6, 8]],
      [[69, 18, 22], [24, 7, 12], [32, 7, 15]],
      [[65, 18, 26], [8, 1, 3], [13, 7, 8]],
      [[65, 19, 29], [15, 5, 7], [24, 12, 15]],
      [[39, 15, 25], [24, 8, 14], [7, 8, 7]],
      [[57, 18, 25], [8, 1, 2], [23, 9, 12]],
    ];
    const lab = ([L, a, b]: number[]) => ({ L, a, b });
    const warmth = portraits.map(([s, h, i]) => readAxes(face(lab(s), lab(h), lab(i)), good).warmth.value);
    expect(Math.abs(warmth.reduce((sum, w) => sum + w, 0) / warmth.length)).toBeLessThan(0.2);
  });

  it("works from eyebrows alone when hair is covered", () => {
    const covered = { ...face(skinAt(50, 5), null, darkEyes), brow: blackHair };
    expect(readAxes(covered, good).depth.value).toBeGreaterThan(0.3);
  });

  it("is less sure without paper, in side light, or when the photos disagree", () => {
    const colors = face(skinAt(60, 6), blackHair, darkEyes);
    const sure = ranked(oddsFromReading(readAxes(colors, good)))[0].chance;
    const noPaper = ranked(oddsFromReading(readAxes(colors, { ...good, paper: false })))[0].chance;
    const disagree = ranked(oddsFromReading(readAxes(colors, { ...good, photosAgree: false })))[0].chance;
    expect(noPaper).toBeLessThan(sure);
    expect(disagree).toBeLessThan(sure);
    const sideLight = ranked(oddsFromReading(readAxes(colors, { ...good, evenLight: false })))[0].chance;
    expect(sideLight).toBeLessThan(sure);
  });
});

describe("season odds", () => {
  /** A reading that lands exactly where this season usually measures. */
  const readingAt = (season: Season): AxisReading => {
    const p = measuredPosition(season);
    return {
      warmth: { value: p.warmth, sigma: 0.55 },
      depth: { value: p.depth, sigma: 0.4 },
      clarity: { value: p.clarity, sigma: 0.6 },
    };
  };

  it("ranks a season first when the reading lands on it, and always sums to 1", () => {
    for (const season of SEASONS) {
      const odds = oddsFromReading(readingAt(season));
      expect(ranked(odds)[0].season).toBe(season);
      expect(SEASONS.reduce((sum, s) => sum + odds[s], 0)).toBeCloseTo(1, 10);
    }
  });

  it("moves toward warm seasons when the warm drape wins", () => {
    const before = oddsFromReading(readingAt("Soft Autumn"));
    const after = updateOdds(before, "warmth", 1);
    expect(averagePosition(after).warmth).toBeGreaterThan(averagePosition(before).warmth);
    expect(updateOdds(before, "warmth", -1)["Soft Summer"]).toBeGreaterThan(before["Soft Summer"]);
  });

  it("trusts a repeated question less, and asks about every axis in 8 rounds", () => {
    // These two seasons mirror each other on clarity, so the evidence for one
    // over the other is exactly proportional to how much a pick counts.
    const start = oddsFromReading(readingAt("Soft Autumn"));
    const evidence = (askedBefore: number) => {
      const odds = updateOdds(start, "clarity", -1, askedBefore);
      return (
        Math.log(odds["Soft Autumn"] / odds["Bright Spring"]) -
        Math.log(start["Soft Autumn"] / start["Bright Spring"])
      );
    };
    expect(evidence(3) / evidence(0)).toBeCloseTo(0.75 ** 3, 6);

    for (const season of SEASONS) {
      const position = positionOf(season);
      let odds = oddsFromReading(readingAt(season));
      const asked: Axis[] = [];
      for (let round = 0; round < 8; round++) {
        const axis = nextAxis(odds, asked);
        // Close to the middle of an axis, people answer "I can't tell".
        if (Math.abs(position[axis]) > 0.15) {
          odds = updateOdds(odds, axis, position[axis] > 0 ? 1 : -1, timesAsked(asked, axis));
        }
        asked.push(axis);
      }
      for (const axis of AXES) expect(timesAsked(asked, axis)).toBeLessThanOrEqual(4);
      expect(new Set(asked).size).toBe(3);
      // Always picking "warm" looks warmer than a Bright Spring really is, so
      // close neighbours can tie. The main season must still be right.
      const [first, second] = ranked(odds);
      expect(first.season.split(" ")[1]).toBe(season.split(" ")[1]);
      expect([first.season, second.season]).toContain(season);
    }
  });

  it("gets clearly better over 8 simulated drape rounds", () => {
    const random = seeded(11);
    const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
    const people = 1500;
    let before = 0;
    let after = 0;
    for (let i = 0; i < people; i++) {
      const truth = SEASONS[Math.floor(random() * SEASONS.length)];
      const reading = readingAt(truth);
      for (const axis of AXES) reading[axis].value += gauss() * reading[axis].sigma;
      let odds = oddsFromReading(reading);
      const family = (s: Season) => s.split(" ")[1];
      if (family(ranked(odds)[0].season) === family(truth)) before++;
      const asked: Axis[] = [];
      for (let round = 0; round < 8; round++) {
        const axis = nextAxis(odds, asked);
        const chance = 1 / (1 + Math.exp(-1.7 * positionOf(truth)[axis]));
        odds = updateOdds(odds, axis, random() < chance ? 1 : -1, timesAsked(asked, axis));
        asked.push(axis);
      }
      if (family(ranked(odds)[0].season) === family(truth)) after++;
    }
    // Photos alone matched 4,920 expert labels 46% of the time, so the
    // simulation has to start near there to mean anything.
    expect(before / people).toBeGreaterThan(0.4);
    expect(before / people).toBeLessThan(0.52);
    expect(after / people).toBeGreaterThan(before / people + 0.18);
  });
});

describe("drape pairs", () => {
  const corners = [-0.9, 0, 0.9].flatMap((warmth) =>
    [-0.9, 0, 0.9].flatMap((depth) =>
      [-0.9, 0, 0.9].map((clarity) => ({ warmth, depth, clarity })),
    ),
  );

  it("changes only the axis being asked about", () => {
    for (const near of corners) {
      for (let asked = 0; asked < 4; asked++) {
        for (const axis of AXES) {
          const { drapes } = makePair(axis, asked, near, () => 0.1);
          const [plus, minus] = [1, -1].map((side) => drapes.find((d) => d.side === side)!);
          const p = labToLch(hexToLab(plus.hex));
          const m = labToLch(hexToLab(minus.hex));
          expect(deltaE(hexToLab(plus.hex), hexToLab(minus.hex))).toBeGreaterThan(9);
          if (axis !== "depth") expect(Math.abs(p.L - m.L)).toBeLessThan(1);
          if (axis !== "clarity") expect(Math.abs(p.C - m.C)).toBeLessThan(1.5);
          if (axis === "depth") expect(p.L).toBeLessThan(m.L);
          if (axis === "clarity") expect(p.C).toBeGreaterThan(m.C + 15);
        }
      }
    }
  });

  it("puts the matching drape on either side", () => {
    const near = { warmth: 0, depth: 0, clarity: 0 };
    expect(makePair("warmth", 0, near, () => 0.1).drapes[0].side).toBe(1);
    expect(makePair("warmth", 0, near, () => 0.9).drapes[0].side).toBe(-1);
  });
});

describe("palettes", () => {
  const average = (season: Season, pick: (c: ReturnType<typeof labToLch>) => number) => {
    const { lips, cheeks, eyes, clothes } = PALETTES[season];
    const values = [...lips, ...cheeks, ...eyes, ...clothes].map(([, hex]) =>
      pick(labToLch(hexToLab(hex))),
    );
    return values.reduce((sum, v) => sum + v, 0) / values.length;
  };

  it("has valid colors for every season", () => {
    for (const season of SEASONS) {
      const { lips, cheeks, eyes, clothes, sparing } = PALETTES[season];
      for (const [, hex] of [...lips, ...cheeks, ...eyes, ...clothes, ...sparing]) {
        expect(hex).toMatch(/^#[0-9A-F]{6}$/);
      }
    }
  });

  it("matches each season's depth and clarity", () => {
    for (const light of ["Light Spring", "Light Summer"] as const) {
      for (const deep of ["Deep Autumn", "Deep Winter"] as const) {
        expect(average(light, (c) => c.L)).toBeGreaterThan(average(deep, (c) => c.L) + 20);
      }
    }
    for (const bright of ["Bright Spring", "Bright Winter"] as const) {
      for (const soft of ["Soft Summer", "Soft Autumn"] as const) {
        expect(average(bright, (c) => c.C)).toBeGreaterThan(average(soft, (c) => c.C) + 15);
      }
    }
  });
});
