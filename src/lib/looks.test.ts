import { describe, expect, it } from "vitest";
import { hexToLab, type Lab } from "./color";
import { EYELIDS, LOOK_NAMES, lookFor, lookNamed, shadesFor, stepsFor } from "./looks";
import { positionOf, SEASONS } from "./seasons";

const skins: Lab[] = [{ L: 74, a: 9, b: 14 }, { L: 56, a: 17, b: 26 }, { L: 32, a: 13, b: 18 }];

describe("makeup looks", () => {
  it("suggests every look to someone, and warm or cool looks to the right people", () => {
    const suggested = new Set(SEASONS.map((season) => lookFor(positionOf(season))));
    expect([...suggested].sort()).toEqual([...LOOK_NAMES].sort());
    expect(lookFor(positionOf("Warm Autumn"))).toBe("Latte");
    expect(lookFor(positionOf("Deep Winter"))).toBe("Siren eyes");
    expect(lookFor(positionOf("Bright Winter"))).toBe("Classic red lip");
    expect(lookFor(positionOf("Soft Summer"))).toBe("Clean girl");
  });

  it("shades from the person's own skin at every depth", () => {
    for (const skin of skins) {
      const shades = shadesFor(lookNamed("Soft glam"), "Soft Autumn", skin);
      const contour = hexToLab(shades.contour.hex);
      const highlight = hexToLab(shades.highlight.hex);
      expect(skin.L - contour.L).toBeGreaterThan(6);
      expect(skin.L - contour.L).toBeLessThan(20);
      expect(highlight.L - skin.L).toBeGreaterThan(10);
    }
  });

  it("keeps the classic red lip red, never fuchsia or plum", () => {
    const names = Object.fromEntries(
      SEASONS.map((season) => [season, shadesFor(lookNamed("Classic red lip"), season, skins[1]).lips.name]),
    );
    expect(names["Cool Winter"]).toBe("Cherry");
    expect(names["Bright Winter"]).toBe("True red");
    expect(names["Bright Spring"]).toBe("Clear red");
    expect(names["Deep Winter"]).toBe("Blue red");
  });

  it("goes from light to deep on the eyes, with a liner dark enough to see", () => {
    for (const season of SEASONS) {
      const { lid, crease, outer, liner } = shadesFor(lookNamed("Soft glam"), season, skins[1]);
      const L = [lid, crease, outer].map((s) => hexToLab(s.hex).L);
      expect(L[0], season).toBeGreaterThan(L[1]);
      expect(L[1], season).toBeGreaterThan(L[2]);
      expect(hexToLab(liner.hex).L, season).toBeLessThan(32);
      expect(L[1], season).toBeGreaterThan(20);
      expect(new Set([lid, crease, outer].map((s) => s.name)).size, season).toBe(3);
      expect(outer.name, season).not.toBe("Deeper black");
    }
  });

  it("writes every step in plain, complete sentences", () => {
    for (const name of LOOK_NAMES) {
      const look = lookNamed(name);
      for (const eyelid of EYELIDS) {
        const steps = stepsFor(look, shadesFor(look, "Cool Summer", skins[0]), eyelid);
        expect(steps.at(-1)?.id).toBe("lips");
        for (const step of steps) {
          expect(step.where).toMatch(/^[A-Z].*\.$/);
          expect(step.where).not.toMatch(/undefined|\s\s|\.\./);
          expect(step.shades.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("changes the eye steps for hooded eyes and monolids", () => {
    const look = lookNamed("Soft glam");
    const eyes = (eyelid: (typeof EYELIDS)[number]) =>
      stepsFor(look, shadesFor(look, "Deep Autumn", skins[1]), eyelid)
        .filter((s) => s.id === "shadow" || s.id === "liner")
        .map((s) => s.where)
        .join(" ");
    expect(eyes("Hooded")).toContain("above your crease");
    expect(eyes("Monolid")).toContain("above your lashes");
    expect(eyes("Hooded")).toContain("Keep it thin");
    expect(eyes("I see a crease")).not.toContain("Keep it thin");
  });

  it("never talks about fixing or hiding features", () => {
    const text = LOOK_NAMES.flatMap((name) => {
      const look = lookNamed(name);
      return [look.summary, look.suits, ...stepsFor(look, shadesFor(look, "Light Spring", skins[0]), "Hooded").map((s) => s.where)];
    }).join(" ");
    expect(text).not.toMatch(/correct|fix|hide|flaw|slim|minimi|disguise|problem/i);
  });
});
