"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  EYELIDS,
  LOOK_NAMES,
  lookFor,
  lookNamed,
  shadesFor,
  stepsFor,
  type Eyelid,
  type LookName,
} from "@/lib/looks";
import { placeMakeup } from "@/lib/placement";
import type { Position, Season } from "@/lib/seasons";
import type { Shot } from "@/lib/shots";
import { favoriteIn, STYLE_ROUNDS, type Taste } from "@/lib/taste";
import { PlacedFace } from "./PlacedFace";
import { StyleQuiz } from "./StyleQuiz";
import { StyleResult } from "./StyleResult";

/** What someone told us about their style. */
export type Style = { favorite: LookName | null; taste: Taste | null };

type Props = {
  shot: Shot;
  season: Season;
  coloring: Position;
  style: Style;
  onStyleChange: (style: Style) => void;
};

const word = (value: number, low: string, middle: string, high: string) =>
  value > 0.25 ? high : value < -0.25 ? low : middle;

/** Where each product goes, on the user's own face, for two looks. */
export function MakeupMap({ shot, season, coloring, style, onStyleChange }: Props) {
  const suited = lookFor(coloring);
  const { favorite, taste } = style;
  const [showing, setShowing] = useState<"suited" | "favorite">(favorite ? "favorite" : "suited");
  const [eyelid, setEyelid] = useState<Eyelid>("Not sure");
  const [view, setView] = useState<"map" | "blended">("map");
  const [short, setShort] = useState(false);
  const [asking, setAsking] = useState(false);
  // Set when the quiz closes, so focus lands where the quiz was.
  const returning = useRef(false);
  const takeFocus = useCallback((element: HTMLElement | null) => {
    if (!element || !returning.current) return;
    returning.current = false;
    element.focus();
  }, []);

  const name = showing === "favorite" && favorite ? favorite : suited;
  const look = lookNamed(name);
  const { shades, steps, order, zones } = useMemo(() => {
    const chosen = lookNamed(name);
    const colors = shadesFor(chosen, season, shot.colors.skin);
    const list = stepsFor(chosen, colors, eyelid).filter((step) => !short || chosen.key.includes(step.id));
    return {
      shades: colors,
      steps: list,
      order: list.map((step) => step.id),
      zones: placeMakeup(shot.landmarks, chosen, eyelid).filter((zone) => !short || chosen.key.includes(zone.step)),
    };
  }, [name, season, shot, eyelid, short]);

  const choose = (picked: LookName | null, found: Taste | null) => {
    onStyleChange({ favorite: picked, taste: found });
    setShowing(picked ? "favorite" : "suited");
  };
  const closeQuiz = () => {
    returning.current = true;
    setAsking(false);
  };

  const tone = [
    word(coloring.warmth, "cool", "neutral", "warm"),
    word(coloring.depth, "light", "medium in depth", "deep"),
    word(coloring.clarity, "soft", "balanced", "bright"),
  ];

  if (asking) {
    return (
      <section aria-label="Style quiz">
        <StyleQuiz
          shot={shot}
          season={season}
          eyelid={eyelid}
          onDone={(found) => {
            choose(favoriteIn(found), found);
            closeQuiz();
          }}
          onStop={closeQuiz}
        />
      </section>
    );
  }

  return (
    <section aria-labelledby="map">
      <h2 id="map">Where to put your makeup</h2>
      <p className="mt-2 max-w-prose">
        Everything is placed on your own cheekbones, eye angle and lip edge, in your season&apos;s
        colors.
      </p>

      <div className="mt-6">
        {taste && <StyleResult taste={taste} headingRef={takeFocus} />}
        <button
          ref={taste ? undefined : takeFocus}
          type="button"
          className="button button-quiet"
          onClick={() => setAsking(true)}
        >
          {taste ? "Compare looks again" : `Find my style in ${STYLE_ROUNDS} picks`}
        </button>
      </div>

      <div className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2">
        <div>
          <label htmlFor="favorite" className="font-bold">
            Your favorite makeup style
          </label>
          <select
            id="favorite"
            className="field"
            value={favorite ?? ""}
            onChange={(event) => choose((event.target.value || null) as LookName | null, taste)}
          >
            <option value="">I&apos;m not sure yet</option>
            {LOOK_NAMES.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="eyelid" className="font-bold">
            Your eyelids when you look straight ahead
          </label>
          <select
            id="eyelid"
            className="field"
            value={eyelid}
            onChange={(event) => setEyelid(event.target.value as Eyelid)}
          >
            {EYELIDS.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3" role="group" aria-label="Which style to show">
        <button
          type="button"
          className="choice"
          aria-pressed={name === suited}
          onClick={() => setShowing("suited")}
        >
          <span className="block text-base">Suits your coloring</span>
          <span className="font-display text-xl">{suited}</span>
        </button>
        {favorite && favorite !== suited && (
          <button
            type="button"
            className="choice"
            aria-pressed={name === favorite}
            onClick={() => setShowing("favorite")}
          >
            <span className="block text-base">Your favorite</span>
            <span className="font-display text-xl">{favorite}</span>
          </button>
        )}
      </div>

      <div className="mt-6 grid items-start gap-8 md:grid-cols-[24rem_1fr]">
        <div className="map-mirror">
          <PlacedFace
            shot={shot}
            zones={zones}
            shades={shades}
            steps={order}
            view={view}
            label={
              view === "map"
                ? `Your face with numbered areas for ${name} makeup. The steps are listed after it.`
                : `Your face wearing ${name} makeup.`
            }
          />
          <div className="flex justify-center gap-6 bg-drape text-charcoal">
            {(["map", "blended"] as const).map((option) => (
              <label key={option} className="flex min-h-12 items-center gap-2">
                <input
                  type="radio"
                  name="map-view"
                  checked={view === option}
                  onChange={() => setView(option)}
                />
                {option === "map" ? "Placement map" : "Blended"}
              </label>
            ))}
          </div>
        </div>

        <div aria-live="polite">
          <p className="max-w-prose">
            <strong>{name}.</strong> {look.summary}{" "}
            {name === suited
              ? `Your coloring reads as ${tone[0]}, ${tone[1]} and ${tone[2]}. ${look.suits}`
              : "It's your pick, so we kept its placement and used your season's colors."}
            {favorite === suited && " It's your favorite too."}
          </p>
          <label className="mt-4 flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={short} onChange={(event) => setShort(event.target.checked)} />
            Short on time? Show only the three key steps.
          </label>
          <ol className="mt-3 space-y-4">
            {steps.map((step, i) => (
              <li key={step.id} className="grid grid-cols-[2rem_1fr] gap-x-3">
                <span className="flex size-8 items-center justify-center rounded-full bg-ink font-bold text-white">
                  {i + 1}
                </span>
                <div>
                  <h3>
                    {step.title} <span className="font-body text-base">({step.amount.toLowerCase()})</span>
                  </h3>
                  <p>{step.where}</p>
                  <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-base">
                    {step.shades.map((shade) => (
                      <li key={shade.name} className="flex items-center gap-2">
                        <span
                          className="size-5 rounded-sm border border-ink/40"
                          style={{ background: shade.hex }}
                        />
                        {shade.name}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
