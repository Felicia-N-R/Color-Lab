import type { FaceLandmarker, ImageSegmenter } from "@mediapipe/tasks-vision";
import type { Mask, Point } from "./measure";

export type FaceTools = { landmarker: FaceLandmarker; segmenter: ImageSegmenter };

export type Face = {
  /** 478 points in image pixels. */
  landmarks: Point[];
  /** Largest turn, nod or tilt away from straight ahead, in degrees. */
  tilt: number;
  expression: Record<string, number>;
};

let tools: Promise<FaceTools> | null = null;

/** Loads both models once. They are served by this app, not by Google. */
export function loadFaceTools(): Promise<FaceTools> {
  tools ??= load().catch((error) => {
    tools = null;
    throw error;
  });
  return tools;
}

async function load(): Promise<FaceTools> {
  const vision = await import("@mediapipe/tasks-vision");
  const runtime = await vision.FilesetResolver.forVisionTasks("/mediapipe");
  const [landmarker, segmenter] = await Promise.all([
    vision.FaceLandmarker.createFromOptions(runtime, {
      baseOptions: { modelAssetPath: "/models/face_landmarker.task", delegate: "CPU" },
      runningMode: "IMAGE",
      numFaces: 2,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
    }),
    vision.ImageSegmenter.createFromOptions(runtime, {
      baseOptions: { modelAssetPath: "/models/selfie_multiclass_256x256.tflite", delegate: "CPU" },
      runningMode: "IMAGE",
      outputCategoryMask: true,
      outputConfidenceMasks: false,
    }),
  ]);
  return { landmarker, segmenter };
}

export function findFaces({ landmarker }: FaceTools, image: HTMLCanvasElement): Face[] {
  const result = landmarker.detect(image);
  return result.faceLandmarks.map((points, i) => {
    const m = result.facialTransformationMatrixes[i]?.data;
    const degrees = 180 / Math.PI;
    const tilt = m
      ? Math.max(
          Math.abs(Math.asin(Math.max(-1, Math.min(1, -m[2]))) * degrees),
          Math.abs(Math.atan2(m[6], m[10]) * degrees),
          Math.abs(Math.atan2(m[1], m[0]) * degrees),
        )
      : 0;
    return {
      landmarks: points.map((p) => ({ x: p.x * image.width, y: p.y * image.height })),
      tilt,
      expression: Object.fromEntries(
        (result.faceBlendshapes[i]?.categories ?? []).map((c) => [c.categoryName, c.score]),
      ),
    };
  });
}

/**
 * Finds the landmarks again on a close crop of the face. On a small face in a
 * wide photo the first pass can be several pixels off, enough to read an
 * eyelid as the iris.
 */
export function refineFace(tools: FaceTools, image: HTMLCanvasElement, face: Face): Face {
  const xs = face.landmarks.map((p) => p.x);
  const ys = face.landmarks.map((p) => p.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const width = Math.max(...xs) - left;
  const height = Math.max(...ys) - top;
  const side = Math.max(width, height) * 1.9;
  const x = left + width / 2 - side / 2;
  const y = top + height / 2 - side / 2;

  const crop = document.createElement("canvas");
  crop.width = crop.height = 640;
  const context = crop.getContext("2d");
  if (!context) return face;
  context.imageSmoothingQuality = "high";
  const scale = crop.width / side;
  context.drawImage(image, -x * scale, -y * scale, image.width * scale, image.height * scale);

  const found = findFaces(tools, crop);
  if (found.length !== 1) return face;
  return {
    ...found[0],
    landmarks: found[0].landmarks.map((p) => ({ x: p.x / scale + x, y: p.y / scale + y })),
  };
}

export function findRegions({ segmenter }: FaceTools, image: HTMLCanvasElement): Mask | null {
  const result = segmenter.segment(image);
  const category = result.categoryMask;
  const mask = category && {
    data: category.getAsUint8Array().slice(),
    width: category.width,
    height: category.height,
  };
  result.close();
  return mask ?? null;
}
