import { deltaE } from "./color";
import { LIGHTS, type Report } from "./report";
import type { Season } from "./seasons";

/** "x of n", so small samples never hide behind a percentage. */
export type Count = { yes: number; of: number };

const count = (items: boolean[]): Count => ({ yes: items.filter(Boolean).length, of: items.length });
const mean = (values: number[]) =>
  values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null;
const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const key = (text: string) => text.trim().toLowerCase().replace(/\s+/g, " ");
const mainSeason = (season: Season) => season.split(" ")[1];

const skinOf = (report: Report) => {
  const skins = report.photos.flatMap((p) => (p.colors.skin ? [p.colors.skin] : []));
  const channel = (i: number) => mean(skins.map((s) => s[i])) ?? 0;
  return { L: channel(0), a: channel(1), b: channel(2) };
};

function groupBy(reports: Report[], by: (r: Report) => string) {
  const groups = new Map<string, Report[]>();
  for (const report of reports) groups.set(by(report), [...(groups.get(by(report)) ?? []), report]);
  return groups;
}

const pairsOf = <T>(items: T[]): [T, T][] => items.flatMap((a, i) => items.slice(i + 1).map((b): [T, T] => [a, b]));

/**
 * How often one pick matches someone's usual choice, given how often
 * they answer a repeated pair the same way. Two picks agree when both are
 * right or both are wrong: same = p * p + (1 - p) * (1 - p).
 */
export const pickReliability = (same: number) => (1 + Math.sqrt(Math.max(0, 2 * same - 1))) / 2;

export function summarize(all: Report[]) {
  const reports = [...new Map(all.map((r) => [r.id, r])).values()];
  const people = groupBy(reports, (r) => key(r.tester.code));
  const devices = groupBy(reports, (r) => key(r.tester.device));

  const repeats = reports.flatMap((r) =>
    r.quiz.flatMap((q) => {
      const first = q.repeatOf === null ? null : r.quiz[q.repeatOf];
      return first?.side && q.side ? [first.side === q.side] : [];
    }),
  );
  const rounds = reports.flatMap((r) => r.quiz);
  const known = reports.flatMap((r) => (r.tester.knownSeason ? [{ r, truth: r.tester.knownSeason }] : []));
  const retests = [...people.values()].flatMap(pairsOf);
  const sameMain = (a: Season, b: Season) => mainSeason(a) === mainSeason(b);

  return {
    tests: reports.length,
    people: people.size,
    ignoredCopies: all.length - reports.length,
    quiz: {
      sameAnswerTwice: count(repeats),
      reliability: repeats.length ? pickReliability(count(repeats).yes / repeats.length) : null,
      unsure: count(rounds.map((q) => q.side === null)),
      medianSeconds: median(rounds.map((q) => q.seconds)),
    },
    feelsRight: {
      yes: reports.filter((r) => r.tester.feelsRight === "Yes").length,
      partly: reports.filter((r) => r.tester.feelsRight === "Partly").length,
      no: reports.filter((r) => r.tester.feelsRight === "No").length,
    },
    againstConsultant: {
      photosOnly: count(known.map(({ r, truth }) => sameMain(r.photoOnly[0].season, truth))),
      afterQuiz: count(known.map(({ r, truth }) => sameMain(r.afterQuiz[0].season, truth))),
      inTopThree: count(known.map(({ r, truth }) => r.afterQuiz.some((p) => p.season === truth))),
    },
    samePersonAgain: {
      photosOnly: count(retests.map(([a, b]) => sameMain(a.photoOnly[0].season, b.photoOnly[0].season))),
      afterQuiz: count(retests.map(([a, b]) => sameMain(a.afterQuiz[0].season, b.afterQuiz[0].season))),
    },
    devices: [...devices.values()]
      .map((group) => ({
        name: group[0].tester.device,
        tests: group.length,
        skinStrength: mean(group.flatMap((r) => r.photos.map((p) => p.skinStrength))) ?? 0,
        withPaper: count(group.map((r) => r.photos.every((p) => p.paperCorrection !== null))),
        photoDifference: mean(group.flatMap((r) => (r.photoDifference === null ? [] : [r.photoDifference]))),
      }))
      .sort((a, b) => b.tests - a.tests || a.name.localeCompare(b.name)),
    /** If the paper correction works, these come out alike. */
    lights: LIGHTS.flatMap((light) => {
      const group = reports.filter((r) => r.tester.light === light);
      const skinStrength = mean(group.flatMap((r) => r.photos.map((p) => p.skinStrength)));
      return skinStrength === null ? [] : [{ light, tests: group.length, skinStrength }];
    }),
    acrossDevices: [...people.values()].flatMap((group) =>
      pairsOf(group)
        .filter(([a, b]) => key(a.tester.device) !== key(b.tester.device))
        .map(([a, b]) => ({
          code: a.tester.code,
          devices: [a.tester.device, b.tester.device] as [string, string],
          skinDifference: deltaE(skinOf(a), skinOf(b)),
          sameSeason: sameMain(a.afterQuiz[0].season, b.afterQuiz[0].season),
        })),
    ),
  };
}

export type Summary = ReturnType<typeof summarize>;
