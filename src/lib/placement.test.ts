import { describe, expect, it } from "vitest";
import points from "./fixtures/drawn-face.json";
import { FACE_OVAL, LIPS_INNER } from "./landmarks";
import { EYELIDS, LOOK_NAMES, lookNamed, type Look } from "./looks";
import { insidePolygon, type Point } from "./measure";
import { coverageAt, placeMakeup, zoneBounds, type Zone } from "./placement";

// The mesh of a drawn test face, not of a real person.
const face: Point[] = Array.from({ length: points.length / 2 }, (_, i) => ({ x: points[i * 2], y: points[i * 2 + 1] }));
const oval = FACE_OVAL.map((i) => face[i]);
const zonesOf = (look: Look, step: Zone["step"], eyelid: (typeof EYELIDS)[number] = "I see a crease") =>
  placeMakeup(face, look, eyelid).filter((z) => z.step === step);

/** Where a set of zones lands, sampled on a grid. */
function painted(zones: Zone[]) {
  const spots: (Point & { amount: number })[] = [];
  for (const zone of zones) {
    const box = zoneBounds(zone);
    for (let y = box.y; y < box.y + box.height; y += 2) {
      for (let x = box.x; x < box.x + box.width; x += 2) {
        const amount = coverageAt(zone, x, y);
        if (amount > 0.3) spots.push({ x, y, amount });
      }
    }
  }
  return spots;
}
const height = (spots: Point[]) => spots.reduce((sum, p) => sum + p.y, 0) / spots.length;

describe("makeup placement", () => {
  it("keeps every look on the face and the same on both sides", () => {
    const center = face[168].x;
    for (const name of LOOK_NAMES) {
      const spots = painted(placeMakeup(face, lookNamed(name), "Not sure"));
      const outside = spots.filter((p) => !insidePolygon(p.x, p.y, oval)).length / spots.length;
      expect(outside, name).toBeLessThan(0.04);
      const left = spots.filter((p) => p.x < center).length;
      expect(left / spots.length, name).toBeGreaterThan(0.44);
      expect(left / spots.length, name).toBeLessThan(0.56);
    }
  });

  it("never paints teeth or the open mouth", () => {
    const open = face.map((p, i) => (LIPS_INNER.slice(0, 11).includes(i) ? { ...p, y: p.y - 14 } : p));
    const mouth = LIPS_INNER.map((i) => open[i]);
    for (const name of LOOK_NAMES) {
      const lips = placeMakeup(open, lookNamed(name), "Not sure").filter((z) => z.step === "lips" && z.shape.kind === "area");
      const middle = { x: open[13].x, y: (open[13].y + open[14].y) / 2 };
      expect(insidePolygon(middle.x, middle.y, mouth)).toBe(true);
      for (const zone of lips) expect(coverageAt(zone, middle.x, middle.y), name).toBeLessThan(0.05);
    }
  });

  it("puts each blush where its name says", () => {
    const blush = (place: Look["blush"]["place"]) =>
      painted(zonesOf({ ...lookNamed("Clean girl"), blush: { place, strength: 0.4 } }, "blush"));
    expect(height(blush("high"))).toBeLessThan(height(blush("apples")));
    expect(height(blush("under-eye"))).toBeLessThan(height(blush("apples")));
    const nose = (spots: Point[]) => spots.filter((p) => Math.abs(p.x - face[195].x) < 12).length;
    expect(nose(blush("nose"))).toBeGreaterThan(0);
    expect(nose(blush("apples"))).toBe(0);
  });

  it("turns the wing up for a cat eye, down for puppy liner and long for siren eyes", () => {
    const tip = (name: keyof typeof WINGS) => {
      const [line] = zonesOf({ ...lookNamed("Soft glam"), liner: WINGS[name] }, "liner");
      return line.shape.kind === "line" ? line.shape.points[line.shape.points.length - 1] : face[33];
    };
    const WINGS = { cat: "wing", puppy: "puppy", siren: "siren" } as const;
    const corner = face[33];
    expect(tip("cat").y).toBeLessThan(corner.y - 5);
    expect(tip("puppy").y).toBeGreaterThan(tip("cat").y + 8);
    expect(corner.x - tip("siren").x).toBeGreaterThan(corner.x - tip("cat").x);
  });

  it("raises the crease shade for hooded eyes and monolids", () => {
    const crease = (eyelid: (typeof EYELIDS)[number]) =>
      Math.min(...painted(zonesOf(lookNamed("Soft glam"), "shadow", eyelid).filter((z) => z.shade === "crease")).map((p) => p.y));
    expect(crease("Hooded")).toBeLessThan(crease("I see a crease"));
    expect(crease("Monolid")).toBeLessThan(crease("I see a crease"));
  });

  it("follows the face when the head tilts", () => {
    const turn = (p: Point, degrees: number): Point => {
      const a = (degrees * Math.PI) / 180;
      const [dx, dy] = [p.x - 400, p.y - 600];
      return { x: 400 + dx * Math.cos(a) - dy * Math.sin(a), y: 600 + dx * Math.sin(a) + dy * Math.cos(a) };
    };
    const tilted = placeMakeup(face.map((p) => turn(p, 12)), lookNamed("Latte"), "Not sure");
    placeMakeup(face, lookNamed("Latte"), "Not sure").forEach((zone, i) => {
      if (zone.shape.kind !== "blob" || tilted[i].shape.kind !== "blob") return;
      const expected = turn(zone.shape.center, 12);
      expect(Math.hypot(expected.x - tilted[i].shape.center.x, expected.y - tilted[i].shape.center.y)).toBeLessThan(0.5);
    });
  });
});
