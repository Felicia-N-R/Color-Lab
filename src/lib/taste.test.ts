import { describe, expect, it } from "vitest";
import { LOOK_NAMES, lookNamed, shadesFor, stepsFor, type LookName } from "./looks";
import { favoriteIn, learn, nextLooks, openTaste, rankedTaste, STYLE_ROUNDS, type LookPair } from "./taste";

/** Answers a whole quiz with a rule for choosing between two looks. */
function take(choose: (pair: LookPair) => LookName | null) {
  let taste = openTaste();
  const seen: LookPair[] = [];
  while (seen.length < STYLE_ROUNDS) {
    const pair = nextLooks(taste, seen);
    const picked = choose(pair);
    if (picked) taste = learn(taste, picked, pair[0] === picked ? pair[1] : pair[0]);
    seen.push(pair);
  }
  return { ranking: rankedTaste(taste), favorite: favoriteIn(taste), seen };
}

/** How different two looks are, counted in plain differences between their settings. */
const apart = (a: LookName, b: LookName) => {
  const facts = (name: LookName) => {
    const { eyes, contour, blush, lips, liner } = lookNamed(name);
    return [
      eyes.lid + eyes.crease + eyes.outer,
      (contour.cheeks + contour.jaw + contour.nose) * 1.5,
      blush.strength * 4,
      lips.strength * 2.5,
      liner ? { thin: 0.3, puppy: 0.6, wing: 0.7, siren: 1 }[liner] : 0,
    ];
  };
  const [x, y] = [facts(a), facts(b)];
  return Math.hypot(...x.map((v, i) => v - y[i]));
};

describe("style quiz", () => {
  it("can find every style when someone picks true to their taste", () => {
    for (const favorite of LOOK_NAMES) {
      const result = take(([a, b]) => (apart(favorite, a) < apart(favorite, b) ? a : b));
      expect(result.favorite).toBe(favorite);
    }
  });

  it("still finds the right style after one mis-tap, almost every time", () => {
    const places: number[] = [];
    for (const favorite of LOOK_NAMES) {
      for (let slip = 0; slip < STYLE_ROUNDS; slip++) {
        let round = 0;
        const { ranking } = take(([a, b]) => {
          const closer = apart(favorite, a) < apart(favorite, b);
          return closer === (round++ !== slip) ? a : b;
        });
        places.push(ranking.findIndex(({ name }) => name === favorite));
      }
    }
    const share = (place: number) => places.filter((p) => p < place).length / places.length;
    expect(share(2)).toBeGreaterThan(0.85);
    expect(share(3)).toBeGreaterThan(0.95);
  });

  it("never repeats a pair, and rests a look after two rounds in a row", () => {
    for (const choose of [([a]: LookPair) => a, ([, b]: LookPair) => b, () => null]) {
      const { seen } = take(choose);
      expect(new Set(seen.map((pair) => [...pair].sort().join())).size).toBe(STYLE_ROUNDS);
      for (let i = 2; i < seen.length; i++) {
        for (const name of seen[i]) {
          expect(seen[i - 1].includes(name) && seen[i - 2].includes(name)).toBe(false);
        }
      }
    }
  });

  it("claims nothing when every answer is a tie", () => {
    const { ranking, favorite } = take(() => null);
    expect(favorite).toBeNull();
    for (const { chance } of ranking) expect(chance).toBeCloseTo(1 / LOOK_NAMES.length);
  });

  it("has three key steps for each look, all of them part of the full look", () => {
    for (const name of LOOK_NAMES) {
      const look = lookNamed(name);
      const ids = stepsFor(look, shadesFor(look, "Soft Summer", { L: 60, a: 14, b: 20 }), "Not sure").map((s) => s.id);
      expect(new Set(look.key).size).toBe(3);
      for (const id of look.key) expect(ids, name).toContain(id);
    }
  });
});
