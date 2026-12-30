"use client";

import { useState } from "react";
import { loadFaceTools } from "@/lib/face";
import { readPaper, type Point } from "@/lib/measure";
import { openPhoto, paperBoxAt, pixelsOf, shootPhoto, type HairKind, type OpenedPhoto, type Shot } from "@/lib/shots";
import { Compact } from "./Compact";
import { PointPicker } from "./PointPicker";
import { SetupDrawing } from "./SetupDrawing";
import { StepHeading } from "./StepHeading";

type Props = {
  hair: HairKind;
  shotsTaken: number;
  onShot: (shot: Shot) => void;
  onFinishEarly: () => void;
  onUseCamera: () => void;
};

export function PhotoStep({ hair, shotsTaken, onShot, onFinishEarly, onUseCamera }: Props) {
  const [photo, setPhoto] = useState<OpenedPhoto | null>(null);
  const [marker, setMarker] = useState<Point | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const box = photo && marker ? paperBoxAt(photo, marker) : null;
  const paper = photo && box ? readPaper(pixelsOf(photo.canvas), box) : null;
  const gains = paper && "gains" in paper ? paper.gains : null;

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setProblem("");
    setMarker(null);
    setPhoto(null);
    try {
      setPhoto(await openPhoto(await loadFaceTools(), file));
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "That photo didn't open. Try another one.");
    }
    setBusy(false);
  };

  const read = async (withPaper: boolean) => {
    if (!photo) return;
    setProblem("");
    try {
      const shot = shootPhoto(await loadFaceTools(), photo, withPaper ? gains : null, hair);
      setPhoto(null);
      setMarker(null);
      onShot(shot);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "That photo didn't work. Try another one.");
    }
  };

  return (
    <Compact
      mirror={
        photo ? (
          <PointPicker
            image={photo.canvas}
            label="Your photo. Tap the white paper."
            point={marker}
            boxes={box ? [{ box }] : []}
            onPoint={setMarker}
          />
        ) : (
          <SetupDrawing />
        )
      }
    >
      <StepHeading>
        {photo ? "Tap the white paper" : shotsTaken ? "Add a second photo" : "Choose a photo of your face"}
      </StepHeading>

      {photo ? (
        <>
          <p>We use the paper to work out the color of your light.</p>
          <p aria-live="polite" className="min-h-[1.45em] font-medium">
            {paper && ("gains" in paper ? "Paper found." : `${paper.problem} Tap another spot.`)}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="button button-main" disabled={!gains} onClick={() => read(true)}>
              Read this photo
            </button>
            <button type="button" className="button button-quiet" onClick={() => read(false)}>
              There&apos;s no paper
            </button>
          </div>
        </>
      ) : (
        <>
          <p>
            {shotsTaken
              ? "A second photo from the same spot shows whether the reading holds. You can also carry on with one."
              : "Use a daylight photo with no makeup or filter, facing the camera, with white paper beside your cheek."}
          </p>
          <label className="block">
            <span className="mb-2 block font-medium">{shotsTaken ? "Photo 2 of 2" : "Photo 1 of 2"}</span>
            <input
              key={shotsTaken}
              type="file"
              accept="image/*"
              disabled={busy}
              className="block w-full rounded-xl border-2 border-current p-3 file:mr-4 file:rounded-lg file:border-0 file:bg-(--action) file:px-4 file:py-2 file:font-bold file:text-white"
              onChange={(event) => choose(event.target.files?.[0])}
            />
          </label>
          {shotsTaken > 0 && (
            <button type="button" className="button button-quiet self-start" onClick={onFinishEarly}>
              Carry on with one photo
            </button>
          )}
        </>
      )}

      {busy && <p role="status">Loading the face reader (34 MB on the first visit) and finding your face.</p>}
      <p role="alert" className="font-medium empty:hidden">
        {problem}
      </p>
      <button type="button" className="button-text self-start" onClick={onUseCamera}>
        Use my camera instead
      </button>
    </Compact>
  );
}
