"use client";

import { useEffect, useRef } from "react";
import type { Shades, StepId } from "@/lib/looks";
import { applyLook } from "@/lib/makeup";
import type { Point } from "@/lib/measure";
import type { Zone } from "@/lib/placement";
import { makeCanvas, pixelsOf, type Shot } from "@/lib/shots";

const SIZE = { width: 640, height: 768 };
const BADGE = 17;

const middle = ({ shape }: Zone): Point =>
  shape.kind === "blob"
    ? shape.center
    : {
        x: shape.points.reduce((sum, p) => sum + p.x, 0) / shape.points.length,
        y: shape.points.reduce((sum, p) => sum + p.y, 0) / shape.points.length,
      };

type Props = {
  shot: Shot;
  zones: Zone[];
  shades: Shades;
  /** Steps in order. Their position is the number on the map. */
  steps: StepId[];
  view: "map" | "blended";
  label: string;
};

/** A close-up of the face with a look mapped out or blended on. */
export function PlacedFace({ shot, zones, shades, steps, view, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = ref.current?.getContext("2d");
    if (!context) return;
    const { width, height } = SIZE;
    const { centerX, top, chin } = shot.frame;
    const faceHeight = chin - top;
    const scale = height / (faceHeight * 1.3);
    const toX = (x: number) => width / 2 + (x - centerX) * scale;
    const toY = (y: number) => (y - (top - faceHeight * 0.17)) * scale;

    let face = shot.cutout;
    if (view === "blended") {
      const pixels = pixelsOf(shot.cutout);
      applyLook(pixels, zones, shades);
      const copy = makeCanvas(pixels.width, pixels.height);
      copy.context.putImageData(pixels as ImageData, 0, 0);
      face = copy.canvas;
    }
    context.fillStyle = "#d9d9d9";
    context.fillRect(0, 0, width, height);
    context.imageSmoothingQuality = "high";
    context.drawImage(face, toX(0), toY(0), face.width * scale, face.height * scale);
    if (view === "blended") return;

    const trace = (points: Point[], close: boolean) => {
      points.forEach((p, i) => (i ? context.lineTo(toX(p.x), toY(p.y)) : context.moveTo(toX(p.x), toY(p.y))));
      if (close) context.closePath();
    };
    context.lineJoin = "round";
    context.lineCap = "round";
    context.save();
    if (zones.length) {
      context.beginPath();
      trace(zones[0].within, true);
      context.clip();
    }
    for (const { shape, shade } of zones) {
      context.beginPath();
      if (shape.kind === "blob") {
        const { center, rx, ry, angle } = shape;
        context.ellipse(toX(center.x), toY(center.y), rx * scale * 0.85, ry * scale * 0.85, angle, 0, Math.PI * 2);
      } else {
        trace(shape.points, shape.kind === "area");
        if (shape.kind === "area" && shape.hole) trace(shape.hole, true);
      }
      if (shape.kind === "line") {
        context.strokeStyle = "#ffffff";
        context.lineWidth = Math.max(3, shape.width * scale) + 4;
        context.stroke();
        context.strokeStyle = shades[shade].hex;
        context.lineWidth = Math.max(3, shape.width * scale);
        context.stroke();
        continue;
      }
      context.globalAlpha = 0.6;
      context.fillStyle = shades[shade].hex;
      context.fill("evenodd");
      context.globalAlpha = 1;
      context.strokeStyle = "#ffffff";
      context.lineWidth = 2.5;
      context.stroke();
    }
    context.restore();

    // One number per step, on the left of the picture and clear of each other.
    const placed: Point[] = [];
    steps.forEach((step, i) => {
      const own = zones.filter((z) => z.step === step).map(middle).filter((p) => p.x < centerX + faceHeight * 0.02);
      if (!own.length) return;
      const anchor = own.reduce((a, b) => (b.x < a.x ? b : a));
      const spot = { x: toX(anchor.x) - (step === "lips" ? 0 : BADGE * 1.6), y: toY(anchor.y) };
      while (placed.some((q) => Math.hypot(q.x - spot.x, q.y - spot.y) < BADGE * 2.2)) spot.y -= BADGE * 0.7;
      placed.push(spot);
      context.beginPath();
      context.arc(spot.x, spot.y, BADGE, 0, Math.PI * 2);
      context.fillStyle = "#4a0e22";
      context.fill();
      context.strokeStyle = "#ffffff";
      context.lineWidth = 2.5;
      context.stroke();
      context.fillStyle = "#ffffff";
      context.font = "700 21px system-ui, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String(i + 1), spot.x, spot.y + 1);
    });
  }, [shot, zones, shades, steps, view]);

  return <canvas ref={ref} {...SIZE} role="img" aria-label={label} className="block h-auto w-full" />;
}
