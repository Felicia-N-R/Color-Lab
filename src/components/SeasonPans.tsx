import Link from "next/link";
import { PALETTES } from "@/lib/palettes";
import { seasonSlug } from "@/lib/saved";
import { SEASONS } from "@/lib/seasons";

/** All twelve palettes as pans of color. */
export function SeasonPans({ onOpen }: { onOpen?: () => void }) {
  return (
    <ul className={`grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 ${onOpen ? "" : "lg:grid-cols-6"}`}>
      {SEASONS.map((season) => {
        const pan = (
          <>
            <span className="mb-2 flex h-16 overflow-hidden rounded-lg">
              {PALETTES[season].clothes.map(([name, hex]) => (
                <span key={name} className="flex-1" style={{ background: hex }} />
              ))}
            </span>
            {season}
          </>
        );
        return (
          <li key={season} className="text-base leading-tight">
            {onOpen ? (
              <a href={`#${seasonSlug(season)}`} className="swatch" onClick={onOpen}>
                {pan}
              </a>
            ) : (
              <Link href={`/palette#${seasonSlug(season)}`} className="swatch">
                {pan}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
