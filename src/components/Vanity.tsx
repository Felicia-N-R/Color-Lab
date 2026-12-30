"use client";

import Link from "next/link";
import { useState } from "react";
import { EXAMPLES, PEOPLE, wearing, type Example } from "@/lib/people";
import { Portrait } from "./Portrait";
import { Brush, Lipstick, Perfume, PowderCompact } from "./VanityProps";

/** The top of the home page: a mirror on a vanity table, with ribbons to try. */
export function Vanity() {
  const [season, setSeason] = useState<Example>("Light Summer");
  const { drape, lips, blush } = wearing(season);
  const outfit = `${drape[0].toLowerCase()} with ${lips[0].toLowerCase()} lips`;

  return (
    <section className="vanity">
      <div className="wrap vanity-grid">
        <div className="vanity-text">
          <h1>Find the colors that suit your face</h1>
          <p className="mt-5 max-w-md text-[1.375rem] leading-snug">
            Take two selfies and get your season, your makeup shades and a map of where to put them.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/scan" className="button button-main">
              Start with a selfie
            </Link>
            <Link href="/palette" className="button-text">
              Browse the 12 palettes
            </Link>
          </div>
          <p className="vanity-note" aria-live="polite">
            In the mirror: a {season} in {outfit}. She&apos;s one example, since skin color alone
            doesn&apos;t decide a season.
          </p>
        </div>

        <div className="vanity-ribbons" role="group" aria-label="Show someone from another season">
          {EXAMPLES.map((name) => (
            <button key={name} type="button" aria-pressed={name === season} onClick={() => setSeason(name)}>
              <span className="vanity-ribbon" style={{ background: wearing(name).drape[1] }} />
              {name}
            </button>
          ))}
        </div>

        <div className="vanity-mirror">
          <div className="vanity-glass">
            <Portrait
              coloring={PEOPLE[season]}
              drape={drape[1]}
              lips={lips[1]}
              blush={blush[1]}
              label={`Drawing of a ${season} woman wearing ${outfit}`}
            />
          </div>
        </div>
      </div>

      <div className="vanity-table" aria-hidden="true">
        <div className="wrap vanity-things">
          <span className="w-36 max-[52rem]:hidden xl:w-48">
            <Brush />
          </span>
          <span className="w-20 xl:w-24">
            <Perfume />
          </span>
          <span className="w-40 max-[52rem]:hidden xl:w-48">
            <PowderCompact blush={blush[1]} lips={lips[1]} />
          </span>
          <span className="w-11 md:w-14">
            <Lipstick color={lips[1]} />
          </span>
        </div>
      </div>
    </section>
  );
}
