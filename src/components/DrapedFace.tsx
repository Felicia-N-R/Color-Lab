"use client";

import { useEffect, useRef } from "react";
import { hexToLab } from "@/lib/color";
import { applyBlush, applyLipstick } from "@/lib/makeup";
import { makeCanvas, pixelsOf, type HairKind, type Shot } from "@/lib/shots";

const SIZE = { width: 480, height: 600 };

/** Paints the chosen makeup on a copy of the face. */
function withMakeup(shot: Shot, lips?: string | null, cheeks?: string | null): HTMLCanvasElement {
  if (!lips && !cheeks) return shot.cutout;
  const pixels = pixelsOf(shot.cutout);
  const { makeup, frame } = shot;
  if (cheeks) applyBlush(pixels, makeup.cheeks, frame.faceWidth * 0.2, hexToLab(cheeks));
  if (lips) applyLipstick(pixels, makeup.lips, hexToLab(lips), Math.max(1, frame.faceWidth * 0.006));
  const { canvas, context } = makeCanvas(pixels.width, pixels.height);
  context.putImageData(pixels as ImageData, 0, 0);
  return canvas;
}

/** The user's face over a flat drape, on neutral gray. */
export function DrapedFace({
  shot,
  hair,
  drape,
  lips,
  cheeks,
  label,
}: {
  shot: Shot;
  hair: HairKind;
  drape: string;
  lips?: string | null;
  cheeks?: string | null;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = ref.current?.getContext("2d");
    if (!context) return;
    const { width, height } = SIZE;
    const { centerX, top, chin, faceWidth } = shot.frame;
    const faceHeight = chin - top;
    const scale = height / (faceHeight * 1.9);
    const toX = (x: number) => width / 2 + (x - centerX) * scale;
    const toY = (y: number) => (y - (top - faceHeight * 0.45)) * scale;

    context.fillStyle = "#d9d9d9";
    context.fillRect(0, 0, width, height);
    context.imageSmoothingQuality = "high";

    if (hair === "covered") {
      // A head covering frames the face, so the drape goes around it.
      context.fillStyle = drape;
      context.beginPath();
      context.ellipse(
        width / 2,
        toY(top + faceHeight * 0.42),
        faceWidth * 0.64 * scale,
        faceHeight * 0.72 * scale,
        0,
        0,
        Math.PI * 2,
      );
      context.fill();
    }

    const face = withMakeup(shot, lips, cheeks);
    context.drawImage(face, toX(0), toY(0), face.width * scale, face.height * scale);

    const shoulder = toY(chin + faceHeight * 0.06);
    const neckline = toY(chin + faceHeight * (hair === "covered" ? 0.04 : 0.14));
    const neck = faceWidth * 0.5 * scale;
    context.fillStyle = drape;
    context.beginPath();
    context.moveTo(0, shoulder + 40);
    context.quadraticCurveTo(width / 2 - neck * 1.5, shoulder + 14, width / 2 - neck, shoulder);
    context.quadraticCurveTo(width / 2 - neck * 0.55, neckline, width / 2, neckline);
    context.quadraticCurveTo(width / 2 + neck * 0.55, neckline, width / 2 + neck, shoulder);
    context.quadraticCurveTo(width / 2 + neck * 1.5, shoulder + 14, width, shoulder + 40);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.fill();
  }, [shot, hair, drape, lips, cheeks]);

  return (
    <canvas ref={ref} {...SIZE} role="img" aria-label={label} className="block h-full w-full object-cover object-bottom" />
  );
}
