"use client";

import Link from "next/link";
import { useState } from "react";
import { hexToLab } from "@/lib/color";
import { LOOK_NAMES, lookNamed, lookSlug, shadesFor, stepsFor } from "@/lib/looks";
import { PALETTES } from "@/lib/palettes";
import { FACES, HAIRSTYLES, NOSES, type Hairstyle, type Model } from "@/lib/model";
import { EYES, HAIRS, SKINS } from "@/lib/people";
import { SEASONS, type Season } from "@/lib/seasons";
import { useMine } from "@/lib/session";
import { useHash, useSavedSeason } from "@/lib/useHash";
import { LookSteps } from "./LookSteps";
import { Portrait } from "./Portrait";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { SwatchChoice } from "./SwatchChoice";

const SKIN_DOTS = Object.fromEntries(Object.entries(SKINS).map(([name, { skin }]) => [name, skin])) as Record<keyof typeof SKINS, string>;
const HAIR_DOTS = Object.fromEntries(Object.entries(HAIRS).map(([name, { hair }]) => [name, hair])) as Record<keyof typeof HAIRS, string>;

function Choice<T extends string>({ id, label, options, value, onChange }: {
  id: string;
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="field" value={value} onChange={(event) => onChange(event.target.value as T)}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </div>
  );
}

const FACE_NAMES = Object.keys(FACES) as (keyof typeof FACES)[];
const NOSE_NAMES = Object.keys(NOSES) as (keyof typeof NOSES)[];

/** The seven looks, worn by a model anyone can make look like themselves. */
export function LookBook() {
  const hash = useHash();
  const saved = useSavedSeason();
  const [picked, setPicked] = useState<Season | null>(null);
  const [numbers, setNumbers] = useState(true);
  const [skin, setSkin] = useState<keyof typeof SKINS>("Light");
  const [hair, setHair] = useState<keyof typeof HAIRS>("Brown");
  const [eyes, setEyes] = useState<keyof typeof EYES>("Hazel");
  const [face, setFace] = useState<keyof typeof FACES>("Oval");
  const [nose, setNose] = useState<keyof typeof NOSES>("Medium");
  const [style, setStyle] = useState<Hairstyle | null>(null);
  const mine = useMine();
  const [byHand, setByHand] = useState(false);
  const matched = mine !== null && !byHand;

  const name = LOOK_NAMES.find((look) => lookSlug(look) === hash) ?? LOOK_NAMES[0];
  const season = picked ?? mine?.season ?? saved ?? "Soft Autumn";
  const look = lookNamed(name);
  const worn = style ?? (matched ? mine.model.style : "Long");
  const model: Model = matched
    ? { ...mine.model, style: worn }
    : { ...SKINS[skin], ...HAIRS[hair], iris: EYES[eyes], face: FACES[face], nose: NOSES[nose], style: worn };
  const shades = shadesFor(look, season, hexToLab(model.skin));
  const steps = stepsFor(look, shades, "Not sure");

  return (
    <div className="page">
      <SiteHeader />
      <main id="main" className="wrap page-main">
        <div className="max-w-2xl">
          <h1>Makeup looks</h1>
          <p className="mt-3">
            Seven looks, with where each product goes. {matched
              ? "The model has the coloring, face shape and nose from your scan. "
              : "Change the model until she looks like you. To see the looks on your own face, "}
            {!matched && (
              <>
                <Link href="/scan" className="underline">
                  find your season
                </Link>{" "}
                first.
              </>
            )}
          </p>
        </div>

        <nav aria-label="Looks" className="mt-8">
          <ul className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            {LOOK_NAMES.map((option) => (
              <li key={option}>
                <a
                  href={`#${lookSlug(option)}`}
                  className="choice flex h-full items-center"
                  aria-current={option === name ? "true" : undefined}
                >
                  {option}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-8 grid items-start gap-10 md:grid-cols-[26rem_1fr]">
          <div className="hand-mirror map-mirror mx-auto w-full max-w-md">
            <div className="mirror">
              <div className="pt-6">
                <Portrait
                  coloring={model}
                  drape={PALETTES[season].clothes[2][1]}
                  lips={shades.lips.hex}
                  blush={shades.blush.hex}
                  look={look}
                  shades={shades}
                  numbered={numbers ? steps.map((step) => step.id) : undefined}
                  label={
                    matched
                      ? `Drawing of a woman with the coloring and proportions from your scan, wearing ${name} makeup in ${season} shades`
                      : `Drawing of a woman with ${skin.toLowerCase()} skin, ${hair.toLowerCase()} hair and ${eyes.toLowerCase()} eyes, wearing ${name} makeup in ${season} shades`
                  }
                />
              </div>
              <div className="px-5 pt-3">
                {!matched && (
                  <>
                    <SwatchChoice legend="Skin" options={SKIN_DOTS} value={skin} onChange={setSkin} />
                    {worn !== "Covered" && (
                      <SwatchChoice legend="Hair" options={HAIR_DOTS} value={hair} onChange={setHair} />
                    )}
                    <SwatchChoice legend="Eyes" options={EYES} value={eyes} onChange={setEyes} />
                  </>
                )}
                <div className="mt-2 grid grid-cols-2 gap-x-4">
                  <Choice id="model-hair" label="Hairstyle" options={HAIRSTYLES} value={worn} onChange={setStyle} />
                  {!matched && (
                    <>
                      <Choice id="model-face" label="Face shape" options={FACE_NAMES} value={face} onChange={setFace} />
                      <Choice id="model-nose" label="Nose" options={NOSE_NAMES} value={nose} onChange={setNose} />
                    </>
                  )}
                </div>
                {mine && (
                  <button type="button" className="button-text" onClick={() => setByHand(!byHand)}>
                    {matched ? "Choose everything by hand" : "Match my scan again"}
                  </button>
                )}
              </div>
              <label className="flex min-h-12 items-center gap-3 px-5 pb-2">
                <input type="checkbox" checked={numbers} onChange={(event) => setNumbers(event.target.checked)} />
                Show the numbers
              </label>
            </div>
          </div>

          <div>
            <div aria-live="polite">
              <h2>{name}</h2>
              <p className="mt-2 max-w-prose">
                {look.summary} {look.suits}
              </p>
            </div>
            <div className="mt-5 max-w-xs">
              <label htmlFor="look-season" className="font-medium">
                Shades for
              </label>
              <select
                id="look-season"
                className="field"
                value={season}
                onChange={(event) => setPicked(event.target.value as Season)}
              >
                {SEASONS.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>
            <div className="mt-6">
              <LookSteps steps={steps} />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
