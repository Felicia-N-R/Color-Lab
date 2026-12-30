"use client";

import { useState } from "react";
import { APP_NAME } from "@/lib/brand";
import type { HairKind } from "@/lib/shots";
import { Compact } from "./Compact";
import { SetupDrawing } from "./SetupDrawing";
import { StepHeading } from "./StepHeading";

const HAIR_OPTIONS: { value: HairKind; label: string }[] = [
  { value: "natural", label: "Natural color" },
  { value: "dyed", label: "Dyed or shaved" },
  { value: "covered", label: "Covered" },
];

type Props = {
  hair: HairKind;
  onHairChange: (hair: HairKind) => void;
  onStart: (source: "camera" | "photos") => void;
  returning: boolean;
  testing: boolean;
};

export function StartStep({ hair, onHairChange, onStart, returning, testing }: Props) {
  const [agreed, setAgreed] = useState(false);
  const [reminder, setReminder] = useState(false);

  const start = (source: "camera" | "photos") => {
    if (agreed) onStart(source);
    else setReminder(true);
  };

  return (
    <Compact mirror={<SetupDrawing compact />}>
      <StepHeading focus={returning}>
        {testing ? `Help test ${APP_NAME}` : "Find the colors that suit your face"}
      </StepHeading>
      {testing ? (
        <p>
          Take two selfies, then pick your favorite from 11 pairs of drapes. The last three check
          the quiz and don&apos;t change your result. At the end you save a small file of numbers and
          send it back.
        </p>
      ) : (
        <p>
          Take two selfies, then pick your favorite from eight pairs of drapes. You get your closest
          color seasons and a palette for makeup and clothes. There&apos;s no account, and you see your
          whole result at the end.
        </p>
      )}

      <ul className="list-disc space-y-1 pl-5">
        <li>Face a window in daylight, with lamps off.</li>
        <li>Go bare-faced and turn off any filter.</li>
        <li>
          Hold plain white paper beside your cheek. We use it to cancel out the color of your light.
        </li>
      </ul>

      <fieldset>
        <legend className="mb-1 font-medium">Your hair today</legend>
        <div className="flex flex-wrap gap-x-5">
          {HAIR_OPTIONS.map(({ value, label }) => (
            <label key={value} className="flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name="hair"
                value={value}
                checked={hair === value}
                onChange={() => onHairChange(value)}
              />
              {label}
            </label>
          ))}
        </div>
        {hair !== "natural" && <p>We&apos;ll read your eyebrows instead.</p>}
      </fieldset>

      <div>
        <label className="flex gap-3 py-1">
          <input
            type="checkbox"
            checked={agreed}
            aria-describedby="privacy-note"
            aria-invalid={reminder && !agreed}
            onChange={(event) => setAgreed(event.target.checked)}
          />
          <span>
            I&apos;m 18 or older, and I agree to this page measuring the shape of my face and the
            colors of my skin, hair, eyes and lips.
          </span>
        </label>
        <p id="privacy-note" className="mt-1 pl-9">
          Your photos stay in this browser tab. We don&apos;t upload or save them, and closing the
          tab deletes them.
          {testing && " The file you save at the end has no photos in it, and you can read it first."}
        </p>
        <p role="alert" className="pl-9 font-medium">
          {reminder && !agreed && "Tick the box above to continue."}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" className="button button-main" onClick={() => start("camera")}>
          Open my camera
        </button>
        <button type="button" className="button button-quiet" onClick={() => start("photos")}>
          Use photos instead
        </button>
      </div>
    </Compact>
  );
}
