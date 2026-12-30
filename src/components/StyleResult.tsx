import type { Ref } from "react";
import { favoriteIn, rankedTaste, type Taste } from "@/lib/taste";

/** What the style quiz found, with how sure it is. */
export function StyleResult({ taste, headingRef }: { taste: Taste; headingRef: Ref<HTMLHeadingElement> }) {
  const [first, second, third] = rankedTaste(taste);
  const found = favoriteIn(taste);
  return (
    <div className="mb-5 max-w-md">
      <h3 ref={headingRef} tabIndex={-1}>
        {!found
          ? "Your picks didn't point to one style"
          : first.chance - second.chance < 0.1
            ? `Your picks sit between ${first.name} and ${second.name}`
            : `Your picks point to ${first.name}`}
      </h3>
      {found ? (
        <>
          <ol className="mt-3 space-y-3" aria-label="The styles closest to your picks">
            {[first, second, third].map(({ name, chance }) => (
              <li key={name}>
                <div className="flex justify-between gap-4">
                  <span>{name}</span>
                  <span className="lining-nums tabular-nums">{Math.round(chance * 100)}%</span>
                </div>
                <div className="mt-1 h-3 rounded-sm bg-white outline outline-ink" aria-hidden="true">
                  <div className="h-full rounded-sm bg-ink" style={{ width: `${chance * 100}%` }} />
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-base">The percentages show how sure the quiz is after your picks.</p>
        </>
      ) : (
        <p className="mt-2">Try again, or choose a favorite from the list.</p>
      )}
    </div>
  );
}
