"use client";

import { useState } from "react";
import { labToHex, labToLch, type Rgb } from "@/lib/color";
import { matchColor } from "@/lib/match";
import { readColor, readPaper, type Box, type Point } from "@/lib/measure";
import type { Season } from "@/lib/seasons";
import { openImage, pixelsOf } from "@/lib/shots";
import { HEADLINES } from "./PickColor";
import { PointPicker } from "./PointPicker";

const boxAround = (point: Point, image: HTMLCanvasElement): Box => {
  const side = Math.max(12, Math.min(image.width, image.height) * 0.05);
  return { x: point.x - side / 2, y: point.y - side / 2, width: side, height: side };
};

/** Works out how the light tinted a white object, if the tap found one. */
function readLight(image: HTMLCanvasElement, box: Box): { gains: Rgb | null; note: string } {
  const color = readColor(pixelsOf(image), box);
  if (color.L > 96 && labToLch(color).C < 4) {
    return { gains: null, note: "That's already pure white, so the light needs no correction." };
  }
  const paper = readPaper(pixelsOf(image), box);
  return "gains" in paper
    ? { gains: paper.gains, note: "Light corrected." }
    : { gains: null, note: "That spot isn't plain white. Tap another one, or leave this out." };
}

/** Tells whether the color of a thing in a photo suits the season. */
export function CheckColor({ season }: { season: Season }) {
  const [image, setImage] = useState<HTMLCanvasElement | null>(null);
  const [item, setItem] = useState<Point | null>(null);
  const [white, setWhite] = useState<Point | null>(null);
  const [tapping, setTapping] = useState<"item" | "white">("item");
  const [problem, setProblem] = useState("");

  const open = async (file: File | undefined) => {
    if (!file) return;
    setProblem("");
    setItem(null);
    setWhite(null);
    setTapping("item");
    try {
      setImage(await openImage(file));
    } catch (error) {
      setImage(null);
      setProblem(error instanceof Error ? error.message : "That photo didn't open. Try another one.");
    }
  };

  const light = image && white ? readLight(image, boxAround(white, image)) : null;
  const color = image && item ? readColor(pixelsOf(image), boxAround(item, image), light?.gains ?? undefined) : null;
  const result = color && matchColor(color, season);

  return (
    <section aria-labelledby="check">
      <h2 id="check">From a photo or screenshot</h2>
      <p className="mt-2 max-w-prose">Your picture stays on this device.</p>
      <div className="mt-6 grid items-start gap-8 md:grid-cols-2">
        <div className="space-y-4">
          <label className="block">
            <span className="mb-2 block font-medium">{image ? "Check another item" : "Photo or screenshot"}</span>
            <input
              type="file"
              accept="image/*"
              className="block w-full rounded-xl border-2 border-current bg-white p-3 file:mr-4 file:rounded-lg file:border-0 file:bg-(--action) file:px-4 file:py-2 file:font-bold file:text-white"
              onChange={(event) => {
                void open(event.target.files?.[0]);
              }}
            />
          </label>
          <p role="alert" className="font-medium empty:hidden">
            {problem}
          </p>
          {image && (
            <div className="overflow-hidden rounded-3xl">
              <PointPicker
                image={image}
                label={tapping === "item" ? "Tap the item's color." : "Tap something plain white."}
                point={tapping === "item" ? item : white}
                boxes={[
                  ...(item ? [{ box: boxAround(item, image) }] : []),
                  ...(white ? [{ box: boxAround(white, image), dashed: true }] : []),
                ]}
                onPoint={tapping === "item" ? setItem : setWhite}
              />
            </div>
          )}
        </div>

        {image && (
          <div className="space-y-5">
            <div aria-live="polite">
              {result && color ? (
                <>
                  <h3 className="text-3xl">{HEADLINES[result.verdict]}</h3>
                  <p className="mt-1">{result.reason}</p>
                  <dl className="mt-4 grid max-w-sm grid-cols-2 gap-4">
                    <div>
                      <dt className="mb-2">This item</dt>
                      <dd className="h-20 rounded-lg border border-ink/30" style={{ background: labToHex(color) }}>
                        <span className="sr-only">{labToHex(color)}</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="mb-2">Your {result.nearest.name.toLowerCase()}</dt>
                      <dd className="h-20 rounded-lg border border-ink/30" style={{ background: result.nearest.hex }}>
                        <span className="sr-only">{result.nearest.hex}</span>
                      </dd>
                    </div>
                  </dl>
                </>
              ) : (
                <p className="font-medium">Tap a plain, evenly lit part of the item.</p>
              )}
            </div>
            <fieldset>
              <legend className="mb-1 font-medium">What are you tapping?</legend>
              <div className="flex flex-wrap gap-x-6">
                {(["item", "white"] as const).map((kind) => (
                  <label key={kind} className="flex min-h-11 items-center gap-2">
                    <input
                      type="radio"
                      name="tapping"
                      checked={tapping === kind}
                      onChange={() => setTapping(kind)}
                    />
                    {kind === "item" ? "The item" : "Something white"}
                  </label>
                ))}
              </div>
              <p className="text-base">
                {light?.note ??
                  "Shop lights tint colors. If the photo shows a white label or paper, tap that too. Screenshots don't need it."}
              </p>
            </fieldset>
          </div>
        )}
      </div>
    </section>
  );
}
