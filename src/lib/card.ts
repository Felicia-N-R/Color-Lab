import { APP_NAME } from "./brand";
import { PALETTES, type Swatch } from "./palettes";
import type { Season } from "./seasons";

const WIDTH = 1080;
const HEIGHT = 1640;
const MARGIN = 80;
const INK = "#4a0e22";

/** Draws a palette to keep on a phone for shopping. It has no photo on it. */
export async function drawPaletteCard(season: Season): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't draw the card.");

  const root = getComputedStyle(document.documentElement);
  const font = (size: number, kind: "display" | "body", weight = 400) =>
    `${weight} ${size}px ${root.getPropertyValue(`--font-${kind}-face`) || "serif"}`;
  await Promise.all(
    [font(96, "display"), font(34, "body"), font(34, "body", 700)].map((f) => document.fonts.load(f)),
  );

  const palette = PALETTES[season];
  context.fillStyle = "#fff4ee";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = INK;
  context.fillRect(0, 0, WIDTH, 28);

  const write = (text: string, x: number, y: number, style: string) => {
    context.fillStyle = INK;
    context.font = style;
    context.fillText(text, x, y);
  };
  /** Writes a color name under its swatch, on two lines when it's long. */
  const label = (name: string, x: number, y: number, width: number) => {
    const style = font(30, "body");
    context.font = style;
    const words = name.split(" ");
    if (words.length > 1 && context.measureText(name).width > width) {
      write(words.slice(0, -1).join(" "), x, y, style);
      write(words[words.length - 1], x, y + 34, style);
    } else write(name, x, y, style);
  };

  write(season, MARGIN, 160, font(96, "display"));
  write(palette.summary, MARGIN, 220, font(36, "body"));

  write("Clothes near your face", MARGIN, 310, font(44, "display"));
  const gap = 20;
  const ribbon = (WIDTH - MARGIN * 2 - gap * 4) / 5;
  palette.clothes.forEach(([name, hex], i) => {
    const x = MARGIN + i * (ribbon + gap);
    context.beginPath();
    context.moveTo(x, 340);
    context.lineTo(x + ribbon, 340);
    context.lineTo(x + ribbon, 620);
    context.lineTo(x + ribbon / 2, 585);
    context.lineTo(x, 620);
    context.closePath();
    context.fillStyle = hex;
    context.fill();
    context.strokeStyle = "rgba(74, 14, 34, 0.35)";
    context.lineWidth = 2;
    context.stroke();
    label(name, x, 662, ribbon);
  });

  const row = (title: string, items: Swatch[], x: number, y: number, shape: "circle" | "square") => {
    write(title, x, y, font(44, "display"));
    items.forEach(([name, hex], i) => {
      const left = x + i * 165;
      context.beginPath();
      if (shape === "circle") context.arc(left + 60, y + 90, 60, 0, Math.PI * 2);
      else context.roundRect(left, y + 30, 120, 120, 18);
      context.fillStyle = hex;
      context.fill();
      context.stroke();
      label(name, left, y + 192, 155);
    });
  };
  row("Lips", palette.lips, MARGIN, 790, "square");
  row("Cheeks", palette.cheeks, 640, 790, "circle");
  row("Eyes", palette.eyes, MARGIN, 1090, "square");
  row("Wear sparingly", palette.sparing, 640, 1090, "square");

  write("Jewelry", MARGIN, 1400, font(44, "display"));
  write(palette.metal, MARGIN, 1450, font(36, "body"));
  write(APP_NAME, MARGIN, HEIGHT - 60, font(36, "display"));
  return canvas;
}

export const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The card didn't save."))), "image/png"),
  );
