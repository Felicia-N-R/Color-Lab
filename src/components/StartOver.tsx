"use client";

import { useEffect, useState } from "react";

/** Deletes the photos, but only on a second press, so one slip can't lose a result. */
export function StartOver({ onConfirm, className = "" }: { onConfirm: () => void; className?: string }) {
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    if (!asked) return;
    const timer = setTimeout(() => setAsked(false), 5000);
    return () => clearTimeout(timer);
  }, [asked]);

  return (
    <button
      type="button"
      className={`button-text ${className}`}
      aria-live="polite"
      onClick={() => (asked ? onConfirm() : setAsked(true))}
      onBlur={() => setAsked(false)}
    >
      {asked ? "Press again to delete everything" : "Delete photos and start over"}
    </button>
  );
}
