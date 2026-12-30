"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { PALETTES } from "@/lib/palettes";
import { seasonSlug } from "@/lib/saved";
import { useSeason } from "@/lib/useHash";
import { Compact } from "./Compact";
import { KeepPalette } from "./KeepPalette";
import { PaletteView } from "./PaletteView";
import { SeasonPans } from "./SeasonPans";
import { SeasonSelect } from "./SeasonSelect";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** Any season's palette, for shopping or for people who know theirs. */
export function PaletteBook() {
  const season = useSeason();

  // Opening a pan replaces the pans, so focus moves to the new heading.
  const heading = useRef<HTMLHeadingElement>(null);
  const openedPan = useRef(false);
  useEffect(() => {
    if (!openedPan.current) return;
    openedPan.current = false;
    heading.current?.focus();
  }, [season]);

  return (
    <div className="page">
      <SiteHeader />
      <main id="main" className="wrap page-main">
        <Compact
          wide
          mirror={
            <div className="space-y-6 px-5 py-6 min-[52rem]:p-8">
              <div>
                <h1 ref={heading} tabIndex={-1}>
                  {season ? `${season} colors` : "Open a palette"}
                </h1>
                <p className="mt-2">
                  {season ? PALETTES[season].summary : "Choose the season you already know."}
                </p>
              </div>
              {season ? (
                <PaletteView season={season} />
              ) : (
                <SeasonPans
                  onOpen={() => {
                    openedPan.current = true;
                  }}
                />
              )}
            </div>
          }
        >
          {season ? (
            <>
              <SeasonSelect id="season" value={season} />
              <KeepPalette key={season} season={season} />
              <Link href={`/check#${seasonSlug(season)}`} className="button-text self-start">
                Check a color against it
              </Link>
            </>
          ) : (
            <>
              <h2>Don&apos;t know yours yet?</h2>
              <p>Find it with two selfies and a few drapes.</p>
              <Link href="/" className="button button-main self-start">
                Find my season
              </Link>
            </>
          )}
        </Compact>
      </main>
      <SiteFooter />
    </div>
  );
}
