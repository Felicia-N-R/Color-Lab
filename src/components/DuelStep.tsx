"use client";

import type { DrapePair } from "@/lib/drapes";
import type { HairKind, Shot } from "@/lib/shots";
import { DrapedFace } from "./DrapedFace";
import { StepHeading } from "./StepHeading";

type Props = {
  shot: Shot;
  hair: HairKind;
  pair: DrapePair;
  round: number;
  rounds: number;
  onPick: (side: 1 | -1 | null) => void;
};

export function DuelStep({ shot, hair, pair, round, rounds, onPick }: Props) {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 space-y-2 px-1">
        <StepHeading>Which side makes your skin look clearer?</StepHeading>
        <p>Watch your face, not the fabric. Go with your first impression.</p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:gap-5">
        {pair.drapes.map((drape, i) => (
          <button
            key={`${round}-${drape.hex}`}
            type="button"
            className="drape-choice"
            onClick={() => onPick(drape.side)}
          >
            <DrapedFace
              shot={shot}
              hair={hair}
              drape={drape.hex}
              label={`${i ? "Right" : "Left"}: your face with a ${drape.name} drape`}
            />
            <span className="block py-3 font-bold">{i ? "Pick right" : "Pick left"}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
        <p role="status">
          Round {round} of {rounds}
        </p>
        <button type="button" className="button button-quiet" onClick={() => onPick(null)}>
          I can&apos;t tell
        </button>
      </div>
    </div>
  );
}
