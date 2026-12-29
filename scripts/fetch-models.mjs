// Puts the face models and the MediaPipe runtime in public/ so the app serves
// them itself. The browser then never has to contact Google.
import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = "https://storage.googleapis.com/mediapipe-models";

const models = [
  {
    file: "face_landmarker.task",
    url: `${base}/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
    sha256: "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff",
  },
  {
    file: "selfie_multiclass_256x256.tflite",
    url: `${base}/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite`,
    sha256: "c6748b1253a99067ef71f7e26ca71096cd449baefa8f101900ea23016507e0e0",
  },
];

const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");

async function fetchModel({ file, url, sha256: expected }) {
  const target = path.join(root, "public", "models", file);
  const existing = await readFile(target).catch(() => null);
  if (existing && sha256(existing) === expected) return;

  const response = await fetch(url);
  if (!response.ok) throw new Error(`${file}: download failed (${response.status})`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (sha256(buffer) !== expected) throw new Error(`${file}: checksum mismatch, not saved`);
  await writeFile(target, buffer);
  console.log(`Saved ${file} (${(buffer.length / 1e6).toFixed(1)} MB)`);
}

async function copyRuntime() {
  const from = path.join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
  const to = path.join(root, "public", "mediapipe");
  for (const name of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
    await copyFile(path.join(from, name), path.join(to, name));
  }
}

await mkdir(path.join(root, "public", "models"), { recursive: true });
await mkdir(path.join(root, "public", "mediapipe"), { recursive: true });
await Promise.all([...models.map(fetchModel), copyRuntime()]);
