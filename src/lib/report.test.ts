import { describe, expect, it } from "vitest";
import { makePair, swapped } from "./drapes";
import { buildReport, parseReport, reportFileName, type Report, type Round, type TesterAnswers } from "./report";
import { oddsFromReading, type AxisReading, type Season } from "./seasons";
import { pickReliability, summarize } from "./summary";

const reading: AxisReading = {
  warmth: { value: 0.1234, sigma: 0.55 },
  depth: { value: 0.4, sigma: 0.4 },
  clarity: { value: -0.2, sigma: 0.6 },
};
const tester: TesterAnswers = {
  code: " A1 ",
  device: "Galaxy A54",
  light: "Daylight by a window",
  feelsRight: "Yes",
  knownSeason: null,
};
const middle = { warmth: 0, depth: 0, clarity: 0 };
const pair = makePair("warmth", 0, middle, () => 0.1);

type Options = { id?: string; tester?: Partial<TesterAnswers>; rounds?: Round[]; skin?: [number, number, number] };
function make({ id = "abcdef-1", tester: extra = {}, rounds = [], skin = [58.123, 18, 27] }: Options = {}): Report {
  const [L, a, b] = skin;
  return buildReport({
    id,
    date: new Date("2026-12-29T15:00:00Z"),
    tester: { ...tester, ...extra },
    shots: [
      {
        from: "camera",
        colors: { skin: { L, a, b }, hair: { L: 12, a: 1, b: 2 }, brow: null, iris: null, lips: null },
        gains: [1.05, 1.2, 1.95],
        cheekGap: 3.456,
        // A real shot also carries the photo. It must never reach the file.
        ...{ cutout: "data:image/png;base64,AAAA", frame: { centerX: 1 } },
      },
    ],
    difference: 1.234,
    reading,
    rounds,
    odds: oddsFromReading(reading),
  });
}
const withSeasons = (report: Report, photo: Season, quiz: Season): Report => ({
  ...report,
  photoOnly: [{ season: photo, chance: 0.3 }],
  afterQuiz: [{ season: quiz, chance: 0.5 }],
});

describe("the results file", () => {
  it("holds only the listed fields, and no photo", () => {
    const report = make({ rounds: [{ pair, side: 1, seconds: 2.345, repeatOf: null }] });
    const text = JSON.stringify(report);
    expect(text).not.toMatch(/data:|image|cutout|frame|base64/i);
    expect(text.length).toBeLessThan(2500);
    expect(Object.keys(report).sort()).toEqual(
      ["afterQuiz", "date", "id", "kind", "photoDifference", "photoOnly", "photos", "quiz", "reading", "tester", "version"],
    );
    expect(Object.keys(report.photos[0]).sort()).toEqual(
      ["cheekGap", "colors", "from", "paperCorrection", "skinStrength"],
    );
    expect(report.date).toBe("2026-12-29");
    expect(report.photos[0].colors.skin).toEqual([58.1, 18, 27]);
  });

  it("records which side was picked", () => {
    const rounds: Round[] = [
      { pair, side: 1, seconds: 1, repeatOf: null },
      { pair: swapped(pair), side: 1, seconds: 1, repeatOf: 0 },
      { pair, side: null, seconds: 1, repeatOf: null },
    ];
    const { quiz } = make({ rounds });
    expect(quiz.map((q) => q.picked)).toEqual(["left", "right", "unsure"]);
    expect(quiz[0].left).toBe(quiz[1].right);
  });

  it("makes a safe file name", () => {
    expect(reportFileName(make())).toBe("color-lab-a1-abcdef.json");
    expect(reportFileName(make({ tester: { code: "../..\\x y" } }))).toBe("color-lab--x-y-abcdef.json");
  });

  it("reads its own files back, also when a chat app changed the quotes", () => {
    const report = make({ rounds: [{ pair, side: -1, seconds: 2, repeatOf: null }] });
    const text = JSON.stringify(report, null, 2);
    expect(parseReport(text)).toEqual(report);
    expect(parseReport(` ${text.replace(/"/g, "\u201d")}\n`)).toEqual(report);
  });

  it("refuses anything else", () => {
    const report = make();
    for (const bad of ["", "hello", "[]", "null", "{}", '{"kind":"color-lab-result"}']) expect(parseReport(bad)).toBeNull();
    expect(parseReport(JSON.stringify({ ...report, photos: [] }))).toBeNull();
    expect(parseReport(JSON.stringify({ ...report, afterQuiz: [{ season: "Bright Monday", chance: 1 }] }))).toBeNull();
  });
});

describe("reading many files", () => {
  const twice = (first: 1 | -1 | null, second: 1 | -1 | null): Round[] => [
    { pair, side: first, seconds: 2, repeatOf: null },
    { pair: swapped(pair), side: second, seconds: 4, repeatOf: 0 },
  ];

  it("measures how reliable picks are from the repeated pairs", () => {
    const summary = summarize([
      make({ id: "1", rounds: twice(1, 1) }),
      make({ id: "2", rounds: twice(-1, -1) }),
      make({ id: "3", rounds: twice(1, -1) }),
      make({ id: "4", rounds: twice(null, 1) }),
    ]);
    expect(summary.quiz.sameAnswerTwice).toEqual({ yes: 2, of: 3 });
    expect(summary.quiz.unsure).toEqual({ yes: 1, of: 8 });
    expect(summary.quiz.medianSeconds).toBe(3);
  });

  it("turns agreement into pick reliability", () => {
    for (const p of [0.6, 0.7, 0.82, 1]) expect(pickReliability(p * p + (1 - p) ** 2)).toBeCloseTo(p, 10);
    expect(pickReliability(0.3)).toBe(0.5);
  });

  it("ignores a file sent twice", () => {
    const summary = summarize([make({ id: "1" }), make({ id: "1" })]);
    expect(summary.tests).toBe(1);
    expect(summary.ignoredCopies).toBe(1);
  });

  it("groups people and phones whatever the capitals or spaces", () => {
    const summary = summarize([
      make({ id: "1", tester: { code: "A1", device: "iPhone 13" } }),
      make({ id: "2", tester: { code: "a1 ", device: "iphone  13" } }),
      make({ id: "3", tester: { code: "B2", device: "Galaxy A54" } }),
    ]);
    expect(summary.people).toBe(2);
    expect(summary.devices.map((d) => [d.name, d.tests])).toEqual([["iPhone 13", 2], ["Galaxy A54", 1]]);
  });

  it("shows a phone that boosts color, and compares one person across phones", () => {
    const summary = summarize([
      make({ id: "1", tester: { device: "Plain phone" }, skin: [58, 18, 27] }),
      make({ id: "2", tester: { device: "Vivid phone" }, skin: [58, 24, 36] }),
    ]);
    const strength = Object.fromEntries(summary.devices.map((d) => [d.name, d.skinStrength]));
    expect(strength["Vivid phone"] / strength["Plain phone"]).toBeCloseTo(4 / 3, 1);
    expect(summary.acrossDevices).toHaveLength(1);
    expect(summary.acrossDevices[0].skinDifference).toBeGreaterThan(4);
  });

  it("compares color strength between lights", () => {
    const { lights } = summarize([
      make({ id: "1", tester: { light: "Lamps" }, skin: [58, 24, 36] }),
      make({ id: "2" }),
      make({ id: "3", tester: { light: null } }),
    ]);
    expect(lights.map((l) => [l.light, l.tests])).toEqual([["Daylight by a window", 1], ["Lamps", 1]]);
    expect(lights[1].skinStrength).toBeGreaterThan(lights[0].skinStrength);
  });

  it("scores against a consultant and against the same person's other tests", () => {
    const summary = summarize([
      withSeasons(make({ id: "1", tester: { knownSeason: "Soft Autumn" } }), "Deep Winter", "Warm Autumn"),
      withSeasons(make({ id: "2" }), "Deep Autumn", "Soft Autumn"),
    ]);
    expect(summary.againstConsultant.photosOnly).toEqual({ yes: 0, of: 1 });
    expect(summary.againstConsultant.afterQuiz).toEqual({ yes: 1, of: 1 });
    expect(summary.againstConsultant.inTopThree).toEqual({ yes: 0, of: 1 });
    expect(summary.samePersonAgain.photosOnly).toEqual({ yes: 0, of: 1 });
    expect(summary.samePersonAgain.afterQuiz).toEqual({ yes: 1, of: 1 });
  });
});
