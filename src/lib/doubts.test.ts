import { describe, expect, it } from "vitest";
import { doubts } from "./doubts";

const fine = { onePhoto: false, photosDiffer: false, unevenLight: false, noPaper: false };

describe("the warning on a result", () => {
  it("says nothing when the photos were good", () => {
    expect(doubts(fine)).toBeNull();
  });

  it("gives one warning, however many things went wrong", () => {
    expect(doubts({ ...fine, noPaper: true })).toMatch(/because there was no white paper to correct your light\. For/);
    const all = doubts({ onePhoto: true, photosDiffer: false, unevenLight: true, noPaper: true });
    expect(all).toContain("it comes from one photo, one cheek was much darker than the other and there was no white paper");
    expect(all?.match(/less certain/g)).toHaveLength(1);
  });
});
