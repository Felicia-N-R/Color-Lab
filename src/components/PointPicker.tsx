"use client";

import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import type { Box, Point } from "@/lib/measure";

const MOVES: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

type Props = {
  image: HTMLCanvasElement;
  label: string;
  /** The current spot, which the arrow keys move. */
  point: Point | null;
  boxes: { box: Box; dashed?: boolean }[];
  onPoint: (point: Point) => void;
};

/** A photo you can tap to pick a spot, or move the marker with arrow keys. */
export function PointPicker({ image, label, point, boxes, onPoint }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { width, height } = image;

  useEffect(() => {
    ref.current?.getContext("2d")?.drawImage(image, 0, 0);
  }, [image]);

  const place = (event: PointerEvent<HTMLButtonElement>) => {
    const area = event.currentTarget.getBoundingClientRect();
    onPoint({
      x: ((event.clientX - area.left) / area.width) * width,
      y: ((event.clientY - area.top) / area.height) * height,
    });
  };

  const nudge = (event: KeyboardEvent<HTMLButtonElement>) => {
    const move = MOVES[event.key];
    if (!move) return;
    event.preventDefault();
    const from = point ?? { x: width / 2, y: height / 2 };
    const step = width / 40;
    onPoint({
      x: Math.min(width, Math.max(0, from.x + move[0] * step)),
      y: Math.min(height, Math.max(0, from.y + move[1] * step)),
    });
  };

  return (
    <button
      type="button"
      className="relative block w-full cursor-crosshair"
      aria-label={`${label} You can also move the marker with the arrow keys.`}
      onPointerDown={place}
      onKeyDown={nudge}
    >
      <canvas ref={ref} width={width} height={height} className="block h-auto w-full" />
      {boxes.map(({ box, dashed }, i) => (
        <span
          key={i}
          className={`absolute border-3 border-white outline-3 outline-black ${dashed ? "border-dashed" : ""}`}
          style={{
            left: `${(box.x / width) * 100}%`,
            top: `${(box.y / height) * 100}%`,
            width: `${(box.width / width) * 100}%`,
            height: `${(box.height / height) * 100}%`,
          }}
        />
      ))}
    </button>
  );
}
