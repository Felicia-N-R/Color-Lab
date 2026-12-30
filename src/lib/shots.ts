import { clamp, deltaE, type Rgb } from "./color";
import { cleanEdge } from "./edges";
import { findFaces, findRegions, refineFace, type Face, type FaceTools } from "./face";
import {
  CHEEK_LEFT,
  CHEEK_RIGHT,
  CHIN_TIP,
  FACE_OVAL,
  FACE_SIDE_LEFT,
  FACE_SIDE_RIGHT,
  FACE_TOP,
  LIPS_INNER,
  LIPS_OUTER,
} from "./landmarks";
import {
  correctPixels,
  MASK,
  mergeColors,
  readFace,
  readPaper,
  sharpness,
  trustedMask,
  type Box,
  type FaceColors,
  type Mask,
  type Pixels,
  type Point,
} from "./measure";
import { checkFrame } from "./quality";

export type HairKind = "natural" | "dyed" | "covered";

/** One photo, kept in memory only. */
export type Shot = {
  colors: FaceColors;
  /** How the white paper corrected red, green and blue. Null without paper. */
  gains: Rgb | null;
  /** Lightness difference between the cheeks. */
  cheekGap: number;
  /** The face on a transparent background, color-corrected. */
  cutout: HTMLCanvasElement;
  frame: { centerX: number; top: number; chin: number; faceWidth: number };
  /** Face points in cutout pixels, for placing makeup. */
  landmarks: Point[];
  /** Where makeup goes, in cutout pixels. */
  makeup: { lips: { outer: Point[]; inner: Point[] }; cheeks: Point[] };
};

export const FRAME = { width: 720, height: 960 };
/** Where the paper goes in the camera frame. The preview mirrors it. */
export const PAPER_GUIDE: Box = { x: 0.74, y: 0.44, width: 0.2, height: 0.2 };
export const FACE_GUIDE = { cx: 0.42, cy: 0.46, rx: 0.25, ry: 0.27 };

export const scaleBox = (box: Box, width: number, height: number): Box => ({
  x: box.x * width,
  y: box.y * height,
  width: box.width * width,
  height: box.height * height,
});

export function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser can't process photos.");
  return { canvas, context };
}

export const pixelsOf = (canvas: HTMLCanvasElement): Pixels =>
  canvas.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, canvas.width, canvas.height);

/** Draws the middle of the video, cropped to the shape of the mirror. */
export function drawVideo(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
  const scale = Math.max(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
  const width = canvas.width / scale;
  const height = canvas.height / scale;
  canvas
    .getContext("2d", { willReadFrequently: true })!
    .drawImage(
      video,
      (video.videoWidth - width) / 2,
      (video.videoHeight - height) / 2,
      width,
      height,
      0,
      0,
      canvas.width,
      canvas.height,
    );
}

const STENCIL_WIDTH = 150;

/**
 * Removes the background, the paper and the hand holding it. The face outline
 * comes from the landmarks, so a weak region map can never cut into the face.
 */
function cutOut(source: Pixels, landmarks: Point[], mask: Mask | null, hair: HairKind): HTMLCanvasElement {
  const { canvas, context } = makeCanvas(source.width, source.height);

  const chin = landmarks[CHIN_TIP];
  const top = landmarks[FACE_TOP];
  const right = landmarks[FACE_SIDE_RIGHT];
  const left = landmarks[FACE_SIDE_LEFT];
  const centerX = (left.x + right.x) / 2;
  const faceWidth = Math.abs(left.x - right.x);
  const faceHeight = chin.y - top.y;

  // A small stencil drops stray specks and gives a soft edge when enlarged.
  const height = Math.round((STENCIL_WIDTH * source.height) / source.width);
  const stencil = makeCanvas(STENCIL_WIDTH, height);
  const scale = STENCIL_WIDTH / source.width;

  // With covered hair only the face is kept, and the drape replaces the covering.
  if (hair !== "covered" && mask) {
    const regions = makeCanvas(mask.width, mask.height);
    const alpha = regions.context.createImageData(mask.width, mask.height);
    for (let i = 0; i < mask.data.length; i++) {
      const x = ((i % mask.width) / mask.width) * source.width;
      const y = (Math.floor(i / mask.width) / mask.height) * source.height;
      const offset = Math.abs(x - centerX);
      const kind = mask.data[i];
      const keep =
        kind === MASK.faceSkin ||
        kind === MASK.hair ||
        (kind === MASK.bodySkin && offset < faceWidth * 0.6) ||
        // Glasses, headbands and hats, but not the paper beside the face.
        ((kind === MASK.other || kind === MASK.clothes) &&
          offset < faceWidth * 0.62 &&
          y > top.y - faceHeight * 0.5 &&
          y < top.y + faceHeight * 0.6);
      alpha.data[i * 4 + 3] = keep ? 255 : 0;
    }
    regions.context.putImageData(alpha, 0, 0);
    stencil.context.imageSmoothingQuality = "high";
    stencil.context.drawImage(regions.canvas, 0, 0, STENCIL_WIDTH, height);
  } else if (hair !== "covered") {
    // Without a region map, keep a locket-shaped oval that includes the hair.
    stencil.context.beginPath();
    stencil.context.ellipse(
      centerX * scale,
      (top.y + faceHeight * 0.38) * scale,
      faceWidth * 0.78 * scale,
      faceHeight * 0.82 * scale,
      0,
      0,
      Math.PI * 2,
    );
    stencil.context.fill();
  }

  if (hair !== "covered") {
    // The landmark outline stops below the hairline, so fill the top of the
    // head too. Only the upper half, because the jaw is narrower.
    stencil.context.beginPath();
    stencil.context.ellipse(
      centerX * scale,
      (top.y + faceHeight * 0.44) * scale,
      faceWidth * 0.49 * scale,
      faceHeight * 0.62 * scale,
      0,
      Math.PI,
      Math.PI * 2,
    );
    stencil.context.fill();
  }

  stencil.context.beginPath();
  for (const i of FACE_OVAL) stencil.context.lineTo(landmarks[i].x * scale, landmarks[i].y * scale);
  stencil.context.fill();

  context.imageSmoothingQuality = "high";
  context.drawImage(stencil.canvas, 0, 0, source.width, source.height);
  const outline = pixelsOf(canvas).data.filter((_, i) => i % 4 === 3);
  cleanEdge(source, outline, clamp(Math.round(faceWidth * 0.02), 3, 8));
  context.putImageData(new ImageData(source.data as Uint8ClampedArray<ArrayBuffer>, source.width, source.height), 0, 0);
  return canvas;
}

function finishShot(
  best: { canvas: HTMLCanvasElement; face: Face; gains: Rgb | null },
  mask: Mask | null,
  reading: { colors: FaceColors; cheekGap: number },
  hair: HairKind,
): Shot {
  const pixels = pixelsOf(best.canvas);
  if (best.gains) correctPixels(pixels, best.gains);
  const { landmarks } = best.face;
  const right = landmarks[FACE_SIDE_RIGHT];
  const left = landmarks[FACE_SIDE_LEFT];
  return {
    ...reading,
    gains: best.gains,
    cutout: cutOut(pixels, landmarks, mask, hair),
    frame: {
      centerX: (left.x + right.x) / 2,
      top: landmarks[FACE_TOP].y,
      chin: landmarks[CHIN_TIP].y,
      faceWidth: Math.abs(left.x - right.x),
    },
    landmarks,
    makeup: {
      lips: {
        outer: LIPS_OUTER.map((i) => landmarks[i]),
        inner: LIPS_INNER.map((i) => landmarks[i]),
      },
      cheeks: [CHEEK_LEFT, CHEEK_RIGHT].map((ids) => ({
        x: ids.reduce((sum, i) => sum + landmarks[i].x, 0) / ids.length,
        y: ids.reduce((sum, i) => sum + landmarks[i].y, 0) / ids.length,
      })),
    },
  };
}

const FRAMES_TO_TRY = 12;
const FRAMES_TO_KEEP = 5;

/** Grabs a burst from the camera and keeps the median color of the sharpest frames. */
export async function shootVideo(tools: FaceTools, video: HTMLVideoElement, hair: HairKind): Promise<Shot> {
  const frames: { canvas: HTMLCanvasElement; pixels: Pixels; face: Face; gains: Rgb | null; detail: number }[] = [];
  const paperBox = scaleBox(PAPER_GUIDE, FRAME.width, FRAME.height);
  for (let i = 0; i < FRAMES_TO_TRY; i++) {
    const { canvas } = makeCanvas(FRAME.width, FRAME.height);
    drawVideo(video, canvas);
    const faces = findFaces(tools, canvas);
    const pixels = pixelsOf(canvas);
    const paper = readPaper(pixels, paperBox);
    if (!checkFrame(pixels, faces, paper).some((c) => c.blocking)) {
      const face = refineFace(tools, canvas, faces[0]);
      const { x, y } = face.landmarks[FACE_TOP];
      const height = face.landmarks[CHIN_TIP].y - y;
      frames.push({
        canvas,
        pixels,
        face,
        gains: "gains" in paper ? paper.gains : null,
        detail: sharpness(pixels, { x: x - height * 0.35, y, width: height * 0.7, height }),
      });
    }
    await new Promise((resolve) => setTimeout(resolve, 60));
  }

  // Frames with and without the paper reading can't be averaged together.
  const withPaper = frames.filter((f) => f.gains);
  const usable = (withPaper.length * 2 >= frames.length ? withPaper : frames.map((f) => ({ ...f, gains: null })))
    .sort((a, b) => b.detail - a.detail)
    .slice(0, FRAMES_TO_KEEP);
  if (!usable.length) throw new Error("You moved during the photo. Hold still for a second and try again.");

  const [best] = usable;
  const mask = trustedMask(findRegions(tools, best.canvas), best.face.landmarks, best.canvas);
  const readings = usable.flatMap((frame) => {
    const reading = readFace(frame.pixels, frame.face.landmarks, {
      gains: frame.gains ?? undefined,
      mask,
      skipHair: hair !== "natural",
    });
    return reading ? [reading] : [];
  });
  if (!readings.length) throw new Error("Your cheeks weren't clear enough to read. Tie your hair back and try again.");
  const reading = {
    colors: mergeColors(readings.map((r) => r.colors)),
    cheekGap: Math.max(...readings.map((r) => r.cheekGap)),
  };
  return finishShot(best, mask, reading, hair);
}

/** Skin chroma below this means the photo has no usable color. */
const COLORLESS = 5;

export type OpenedPhoto = { canvas: HTMLCanvasElement; face: Face };

const LONGEST_SIDE = 1280;

/** Opens a photo at a size that is quick to work with. */
export async function openImage(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("This browser can't open that file. Try a JPG or PNG.");
  });
  const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
  const { canvas, context } = makeCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

export async function openPhoto(tools: FaceTools, file: File): Promise<OpenedPhoto> {
  const canvas = await openImage(file);
  const faces = findFaces(tools, canvas);
  if (!faces.length) throw new Error("No face found. Use a close-up where you face the camera.");
  if (faces.length > 1) throw new Error("That photo has more than one face. Use one with just you.");
  return { canvas, face: refineFace(tools, canvas, faces[0]) };
}

/** A square around the tapped point, sized to the face. */
export function paperBoxAt({ face }: OpenedPhoto, point: Point): Box {
  const width = Math.abs(face.landmarks[FACE_SIDE_LEFT].x - face.landmarks[FACE_SIDE_RIGHT].x);
  const side = Math.max(14, width * 0.18);
  return { x: point.x - side / 2, y: point.y - side / 2, width: side, height: side };
}

export function shootPhoto(tools: FaceTools, photo: OpenedPhoto, gains: Rgb | null, hair: HairKind): Shot {
  const mask = trustedMask(findRegions(tools, photo.canvas), photo.face.landmarks, photo.canvas);
  const reading = readFace(pixelsOf(photo.canvas), photo.face.landmarks, {
    gains: gains ?? undefined,
    mask,
    skipHair: hair !== "natural",
  });
  if (!reading) throw new Error("Your cheeks aren't clear enough in that photo. Try another one.");
  const { a, b } = reading.colors.skin;
  if (Math.hypot(a, b) < COLORLESS) throw new Error("That photo looks black and white. Use a color photo.");
  return finishShot({ ...photo, gains }, mask, reading, hair);
}

/** Above this CIEDE2000 distance, two photos disagree about the same skin. */
const AGREEMENT_LIMIT = 4;
/** Above this lightness difference between cheeks, the light came from one side. */
const SIDE_LIGHT_LIMIT = 12;

export function combineShots(shots: Shot[]) {
  const [first, second] = shots;
  const difference = second ? deltaE(first.colors.skin, second.colors.skin) : null;
  return {
    colors: mergeColors(shots.map((s) => s.colors)),
    paper: shots.every((s) => s.gains !== null),
    evenLight: shots.every((s) => s.cheekGap <= SIDE_LIGHT_LIMIT),
    photosAgree: difference !== null && difference <= AGREEMENT_LIMIT,
    difference,
  };
}
