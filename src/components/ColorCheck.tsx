"use client";

import Link from "next/link";
import { useSeason } from "@/lib/useHash";
import { CheckColor } from "./CheckColor";
import { PickColor } from "./PickColor";
import { SeasonSelect } from "./SeasonSelect";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** Tells whether something suits a season before anyone buys it. */
export function ColorCheck() {
  const season = useSeason();
  return (
    <div className="page">
      <SiteHeader />
      <main id="main" className="wrap page-main space-y-14">
        <div className="grid items-end gap-6 md:grid-cols-[1fr_18rem]">
          <div className="max-w-2xl">
            <h1>Check a color before you buy</h1>
            <p className="mt-3">
              Use a photo of the item, a screenshot from a shop, or pick the color yourself.
            </p>
          </div>
          <SeasonSelect id="check-season" label="Your season" value={season} />
        </div>

        {season ? (
          <>
            <CheckColor key={season} season={season} />
            <section aria-labelledby="by-hand">
              <h2 id="by-hand">Pick a color by hand</h2>
              <div className="hand-mirror mt-6">
                <div className="mirror p-6 md:p-10">
                  <PickColor season={season} />
                </div>
              </div>
            </section>
          </>
        ) : (
          <div className="tray items-start">
            <h2>Which season are you?</h2>
            <p className="max-w-prose">
              Choose it above and the checker opens here. If you don&apos;t know it yet, two selfies
              and a few drapes will tell you.
            </p>
            <Link href="/scan" className="button button-main">
              Find my season
            </Link>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
