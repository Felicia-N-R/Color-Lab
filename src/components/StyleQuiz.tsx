"use client";

import { useMemo, useState } from "react";
import { lookNamed, shadesFor, type Eyelid, type LookName, type StepId } from "@/lib/looks";
import { placeMakeup } from "@/lib/placement";
import type { Season } from "@/lib/seasons";
import type { Shot } from "@/lib/shots";
import { learn, nextLooks, openTaste, STYLE_ROUNDS, type LookPair, type Taste } from "@/lib/taste";
import { PlacedFace } from "./PlacedFace";

type Face = { shot: Shot; season: Season; eyelid: Eyelid };
type Props = Face & { onDone: (taste: Taste) => void; onStop: () => void };

const NO_NUMBERS: StepId[] = [];
/** A stable function, so React only calls it when the heading first appears. */
const focusOnce = (heading: HTMLElement | null) => heading?.focus();

function LookChoice({ name, side, shot, season, eyelid, onPick }: Face & {
  name: LookName;
  side: "left" | "right";
  onPick: () => void;
}) {
  const look = lookNamed(name);
  const { zones, shades } = useMemo(
    () => ({
      zones: placeMakeup(shot.landmarks, lookNamed(name), eyelid),
      shades: shadesFor(lookNamed(name), season, shot.colors.skin),
    }),
    [name, shot, season, eyelid],
  );
  return (
    <button type="button" className="drape-choice text-charcoal" onClick={onPick}>
      <PlacedFace
        shot={shot}
        zones={zones}
        shades={shades}
        steps={NO_NUMBERS}
        view="blended"
        label={`Your face on the ${side}`}
      />
      <span className="block px-2 pt-3 text-base leading-snug">{look.summary}</span>
      <span className="block py-3 font-bold">Pick {side}</span>
    </button>
  );
}

/** Finds someone's makeup style from looks shown on their own face. */
export function StyleQuiz({ onDone, onStop, ...face }: Props) {
  const [taste, setTaste] = useState(openTaste);
  const [seen, setSeen] = useState<LookPair[]>([]);
  const pair = useMemo(() => nextLooks(taste, seen), [taste, seen]);

  const answer = (picked: LookName | null) => {
    const next = picked ? learn(taste, picked, pair[0] === picked ? pair[1] : pair[0]) : taste;
    if (seen.length + 1 === STYLE_ROUNDS) return onDone(next);
    setTaste(next);
    setSeen([...seen, pair]);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <h2 ref={focusOnce} tabIndex={-1}>
        Which one would you wear?
      </h2>
      <p className="mt-2">Both use your season&apos;s colors, so just pick the one you like more.</p>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-5">
        {pair.map((name, i) => (
          <LookChoice
            key={i}
            {...face}
            name={name}
            side={i ? "right" : "left"}
            onPick={() => answer(name)}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p role="status">
          Pick {seen.length + 1} of {STYLE_ROUNDS}
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="button button-quiet" onClick={() => answer(null)}>
            I like them the same
          </button>
          <button type="button" className="button-text" onClick={onStop}>
            Stop the quiz
          </button>
        </div>
      </div>
    </div>
  );
}
