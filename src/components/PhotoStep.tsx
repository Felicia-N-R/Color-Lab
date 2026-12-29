"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { loadFaceTools } from "@/lib/face";
import { readPaper, type Point } from "@/lib/measure";
import { openPhoto, paperBoxAt, pixelsOf, shootPhoto, type HairKind, type OpenedPhoto, type Shot } from "@/lib/shots";
import { Compact } from "./Compact";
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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [photo, setPhoto] = useState<OpenedPhoto | null>(null);
  const [marker, setMarker] = useState<Point | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const box = photo && marker ? paperBoxAt(photo, marker) : null;
  const paper = photo && box ? readPaper(pixelsOf(photo.canvas), box) : null;
  const gains = paper && "gains" in paper ? paper.gains : null;

  useEffect(() => {
    if (photo && canvasRef.current) canvasRef.current.getContext("2d")?.drawImage(photo.canvas, 0, 0);
  }, [photo]);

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

  const place = (event: PointerEvent<HTMLButtonElement>) => {
    if (!photo) return;
    const area = event.currentTarget.getBoundingClientRect();
    setMarker({
      x: ((event.clientX - area.left) / area.width) * photo.canvas.width,
      y: ((event.clientY - area.top) / area.height) * photo.canvas.height,
    });
  };

  const nudge = (event: KeyboardEvent<HTMLButtonElement>) => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!photo || !move) return;
    event.preventDefault();
    const { width, height } = photo.canvas;
    const step = width / 40;
    const from = marker ?? { x: width / 2, y: height / 2 };
    setMarker({
      x: Math.min(width, Math.max(0, from.x + move[0] * step)),
      y: Math.min(height, Math.max(0, from.y + move[1] * step)),
    });
  };

  return (
    <Compact
      mirror={
        photo ? (
          <button
            type="button"
            className="relative block w-full cursor-crosshair"
            aria-label="Your photo. Tap the white paper, or move the marker with the arrow keys."
            onPointerDown={place}
            onKeyDown={nudge}
          >
            <canvas
              ref={canvasRef}
              width={photo.canvas.width}
              height={photo.canvas.height}
              className="block h-auto w-full"
            />
            {box && (
              <span
                className="absolute border-3 border-white outline-3 outline-black"
                style={{
                  left: `${(box.x / photo.canvas.width) * 100}%`,
                  top: `${(box.y / photo.canvas.height) * 100}%`,
                  width: `${(box.width / photo.canvas.width) * 100}%`,
                  height: `${(box.height / photo.canvas.height) * 100}%`,
                }}
              />
            )}
          </button>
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
          <p aria-live="polite" className="min-h-[1.45em] font-bold">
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
            <span className="mb-2 block font-bold">{shotsTaken ? "Photo 2 of 2" : "Photo 1 of 2"}</span>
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
      <p role="alert" className="font-bold empty:hidden">
        {problem}
      </p>
      <button type="button" className="button-text self-start" onClick={onUseCamera}>
        Use my camera instead
      </button>
    </Compact>
  );
}
