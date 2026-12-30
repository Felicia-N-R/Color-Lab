"use client";

import { useState, useSyncExternalStore } from "react";
import { drawPaletteCard, toBlob } from "@/lib/card";
import { downloadBlob } from "@/lib/download";
import { onSavedSeasonChange, readSavedSeason, saveSeason, seasonSlug } from "@/lib/saved";
import type { Season } from "@/lib/seasons";

/** Ways to take a palette away: on this device, or as a picture. */
export function KeepPalette({ season }: { season: Season }) {
  const saved = useSyncExternalStore(onSavedSeasonChange, readSavedSeason, () => null);
  const [message, setMessage] = useState("");
  const isSaved = saved === season;

  const toggle = () => {
    const worked = saveSeason(isSaved ? null : season);
    setMessage(
      !worked
        ? "Your browser doesn't allow saving here. Download the card instead."
        : isSaved
          ? "Removed from this device."
          : "Saved on this device. Only the season's name is kept, never your photos.",
    );
  };

  const download = async () => {
    try {
      downloadBlob(await toBlob(await drawPaletteCard(season)), `${seasonSlug(season)}-palette.png`);
      setMessage("Card downloaded. It has no photo on it, so it's safe to share.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The card didn't save. Try again.");
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="button button-main" onClick={download}>
          Download the palette card
        </button>
        <button type="button" className="button button-quiet" onClick={toggle}>
          {isSaved ? "Remove from this device" : "Keep it on this device"}
        </button>
      </div>
      <p role="status" className="mt-3 font-medium empty:hidden">
        {message}
      </p>
    </div>
  );
}
