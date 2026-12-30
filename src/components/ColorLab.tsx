"use client";

import { useEffect, useState } from "react";
import { makePair, swapped, type DrapePair } from "@/lib/drapes";
import type { Round } from "@/lib/report";
import {
  averagePosition,
  nextAxis,
  ranked,
  oddsFromReading,
  readAxes,
  timesAsked,
  updateOdds,
  type Axis,
  type Odds,
} from "@/lib/seasons";
import { coloringFrom, proportions } from "@/lib/model";
import { shareScan } from "@/lib/session";
import { combineShots, type HairKind, type Shot } from "@/lib/shots";
import { CameraStep } from "./CameraStep";
import { DuelStep } from "./DuelStep";
import type { Style } from "./MakeupMap";
import { PhotoStep } from "./PhotoStep";
import { ResultStep } from "./ResultStep";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { StartOver } from "./StartOver";
import { StartStep } from "./StartStep";
import { TesterForm } from "./TesterForm";

type Step = "start" | "camera" | "photos" | "result" | "duel";
type Source = "camera" | "upload";
type Duel = {
  odds: Odds;
  rounds: Round[];
  pair: DrapePair | null;
  /** Which earlier round the current pair repeats, if any. */
  repeatOf: number | null;
  shownAt: number;
  target: number;
};

const FIRST_ROUNDS = 8;
const EXTRA_ROUNDS = 4;
/** Testers see this many earlier pairs again, to check the quiz itself. */
const REPEAT_ROUNDS = 3;

type Session = {
  step: Step;
  hair: HairKind;
  shots: (Shot & { from: Source })[];
  result: ReturnType<typeof readShots> | null;
  duel: Duel | null;
  style: Style;
};

/**
 * The scan in progress, so using the navbar never loses it. It lives in this
 * tab's memory only, and closing or reloading the tab clears it.
 */
const kept: { scan?: Session; test?: Session } = {};

const NO_STYLE: Style = { favorite: null, taste: null };

const askedAxes = (rounds: Round[]) =>
  rounds.filter((r) => r.repeatOf === null).map((r) => r.pair.axis);

const nextPair = (odds: Odds, asked: Axis[]) => {
  const axis = nextAxis(odds, asked);
  return makePair(axis, timesAsked(asked, axis), averagePosition(odds));
};

/** The pair to show next: a new one, or an earlier one with its sides swapped. */
function nextRound(odds: Odds, rounds: Round[], testing: boolean) {
  const repeat = rounds.length - FIRST_ROUNDS;
  if (!testing || repeat < 0) return { pair: nextPair(odds, askedAxes(rounds)), repeatOf: null };
  // Prefer pairs the tester had an opinion on, oldest first.
  const order = [...rounds.keys()]
    .slice(0, FIRST_ROUNDS)
    .sort((a, b) => Number(rounds[a].side === null) - Number(rounds[b].side === null) || a - b);
  return { pair: swapped(rounds[order[repeat]].pair), repeatOf: order[repeat] };
}

function readShots(shots: Shot[]) {
  const combined = combineShots(shots);
  return { ...combined, reading: readAxes(combined.colors, combined) };
}

export function ColorLab({ testing = false }: { testing?: boolean }) {
  const place = testing ? "test" : "scan";
  const [before] = useState(() => kept[place]);
  const [step, setStep] = useState<Step>(before?.step ?? "start");
  const [hair, setHair] = useState<HairKind>(before?.hair ?? "natural");
  const [shots, setShots] = useState<Session["shots"]>(before?.shots ?? []);
  const [result, setResult] = useState<Session["result"]>(before?.result ?? null);
  const [duel, setDuel] = useState<Duel | null>(before?.duel ?? null);
  const [style, setStyle] = useState<Style>(before?.style ?? NO_STYLE);
  const [visits, setVisits] = useState(0);

  useEffect(() => {
    kept[place] = { step, hair, shots, result, duel, style };
  }, [place, step, hair, shots, result, duel, style]);

  // Once there's a season, the looks page can draw its model like this person.
  useEffect(() => {
    if (!result || !duel?.rounds.length || step !== "result") return;
    shareScan({
      season: ranked(duel.odds)[0].season,
      model: {
        ...coloringFrom(result.colors),
        ...proportions(shots[0].landmarks),
        style: hair === "covered" ? "Covered" : "Long",
      },
    });
  }, [result, duel, step, shots, hair]);

  const finish = (taken: typeof shots) => {
    const read = readShots(taken);
    setResult(read);
    setDuel({
      odds: oddsFromReading(read.reading),
      rounds: [],
      pair: null,
      repeatOf: null,
      shownAt: 0,
      target: 0,
    });
    setStep("result");
  };

  const addShot = (shot: Shot, from: Source) => {
    const taken = [...shots, { ...shot, from }];
    setShots(taken);
    if (taken.length === 2) finish(taken);
  };

  const startOver = () => {
    setShots([]);
    setResult(null);
    setDuel(null);
    setStyle(NO_STYLE);
    shareScan(null);
    setVisits((n) => n + 1);
    setStep("start");
  };

  const openDuel = () => {
    if (!duel) return;
    const first = FIRST_ROUNDS + (testing ? REPEAT_ROUNDS : 0);
    setDuel({
      ...duel,
      ...nextRound(duel.odds, duel.rounds, testing),
      target: duel.rounds.length + (duel.rounds.length ? EXTRA_ROUNDS : first),
      shownAt: performance.now(),
    });
    setStep("duel");
  };

  const pick = (side: 1 | -1 | null) => {
    if (!duel?.pair) return;
    const { pair, repeatOf, shownAt } = duel;
    // Repeats test the quiz, so they don't count toward the season.
    const odds =
      side && repeatOf === null
        ? updateOdds(duel.odds, pair.axis, side, timesAsked(askedAxes(duel.rounds), pair.axis))
        : duel.odds;
    const now = performance.now();
    const rounds = [...duel.rounds, { pair, side, repeatOf, seconds: (now - shownAt) / 1000 }];
    const done = rounds.length >= duel.target;
    const next = done ? { pair: null, repeatOf: null } : nextRound(odds, rounds, testing);
    setDuel({ ...duel, ...next, odds, rounds, shownAt: now });
    if (done) setStep("result");
  };

  const neutral = step === "camera" || step === "photos" || step === "duel";

  return (
    <div className="page" data-surround={neutral ? "neutral" : undefined}>
      <SiteHeader
        focused={neutral || testing}
        action={
          neutral && <StartOver onConfirm={startOver} />
        }
      />

      <main id="main" className="wrap page-main">
        {step === "start" && (
          <StartStep
            key={visits}
            hair={hair}
            onHairChange={setHair}
            onStart={setStep}
            returning={visits > 0}
            testing={testing}
          />
        )}
        {step === "camera" && (
          <CameraStep
            hair={hair}
            shotsTaken={shots.length}
            onShot={(shot) => addShot(shot, "camera")}
            onUsePhotos={() => setStep("photos")}
          />
        )}
        {step === "photos" && (
          <PhotoStep
            hair={hair}
            shotsTaken={shots.length}
            onShot={(shot) => addShot(shot, "upload")}
            onFinishEarly={() => finish(shots)}
            onUseCamera={() => setStep("camera")}
          />
        )}
        {step === "duel" && duel?.pair && (
          <DuelStep
            shot={shots[0]}
            hair={hair}
            pair={duel.pair}
            round={duel.rounds.length + 1}
            rounds={duel.target}
            onPick={pick}
          />
        )}
        {step === "result" && result && duel && (
          <ResultStep
            shot={shots[0]}
            hair={hair}
            colors={result.colors}
            reading={result.reading}
            odds={duel.odds}
            roundsDone={duel.rounds.length}
            canContinue={testing ? !duel.rounds.length : duel.rounds.length < FIRST_ROUNDS + EXTRA_ROUNDS}
            usedPaper={result.paper}
            difference={result.difference}
            photosAgree={result.photosAgree}
            evenLight={result.evenLight}
            onDuel={openDuel}
            onStartOver={startOver}
            style={style}
            onStyleChange={setStyle}
          >
            {testing && duel.rounds.length > 0 && (
              <TesterForm
                shots={shots}
                difference={result.difference}
                reading={result.reading}
                rounds={duel.rounds}
                odds={duel.odds}
              />
            )}
          </ResultStep>
        )}
      </main>

      {!neutral && <SiteFooter />}
    </div>
  );
}
