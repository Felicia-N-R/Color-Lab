import type { Face } from "./face";
import { CHIN_TIP, FACE_TOP } from "./landmarks";
import { readFace, sharpness, type Paper, type Pixels } from "./measure";

export type Check = {
  id: "face" | "angle" | "light" | "sharp" | "paper";
  label: string;
  ok: boolean;
  /** What to do about it. Only shown when the check fails. */
  hint: string;
  /** A photo can't be taken until this passes. */
  blocking: boolean;
};

const pass = (id: Check["id"], label: string): Check => ({ id, label, ok: true, hint: "", blocking: false });
const fail = (id: Check["id"], label: string, hint: string, blocking: boolean): Check => ({
  id,
  label,
  ok: false,
  hint,
  blocking,
});

export function checkFrame(pixels: Pixels, faces: Face[], paper: Paper): Check[] {
  const labels = {
    face: "Face in the oval",
    angle: "Looking straight ahead",
    light: "Soft, even light",
    sharp: "Sharp picture",
    paper: "White paper in the box",
  };
  const paperCheck =
    "gains" in paper ? pass("paper", labels.paper) : fail("paper", labels.paper, paper.problem, false);

  if (faces.length !== 1) {
    const hint = faces.length ? "Only one person at a time." : "Move your face into the oval.";
    return [
      fail("face", labels.face, hint, true),
      fail("angle", labels.angle, "", true),
      fail("light", labels.light, "", true),
      fail("sharp", labels.sharp, "", false),
      paperCheck,
    ];
  }

  const [face] = faces;
  const top = face.landmarks[FACE_TOP];
  const chin = face.landmarks[CHIN_TIP];
  const size = Math.hypot(chin.x - top.x, chin.y - top.y) / pixels.height;
  const faceCheck =
    size < 0.3
      ? fail("face", labels.face, "Come closer.", true)
      : size > 0.72
        ? fail("face", labels.face, "Move back a little.", true)
        : pass("face", labels.face);

  const { jawOpen = 0, mouthSmileLeft = 0, mouthSmileRight = 0, eyeBlinkLeft = 0, eyeBlinkRight = 0 } =
    face.expression;
  const angleCheck =
    face.tilt > 14
      ? fail("angle", labels.angle, "Hold your head level and look at the camera.", true)
      : Math.max(eyeBlinkLeft, eyeBlinkRight) > 0.6
        ? fail("angle", labels.angle, "Open your eyes.", true)
        : jawOpen > 0.3 || (mouthSmileLeft + mouthSmileRight) / 2 > 0.6
          ? fail("angle", labels.angle, "Relax your face and close your mouth.", false)
          : pass("angle", labels.angle);

  const reading = readFace(pixels, face.landmarks);
  const lightCheck =
    !reading || reading.clipped > 0.04
      ? fail("light", labels.light, "Too bright. Step back from the window.", true)
      : reading.colors.skin.L < 14
        ? fail("light", labels.light, "Too dark. Face a window.", true)
        : reading.cheekGap > 9
          ? fail("light", labels.light, "One cheek is darker. Turn to face the light.", false)
          : pass("light", labels.light);

  const height = chin.y - top.y;
  const detail = sharpness(pixels, {
    x: top.x - height * 0.35,
    y: top.y + height * 0.15,
    width: height * 0.7,
    height: height * 0.7,
  });
  const sharpCheck =
    detail < 8
      ? fail("sharp", labels.sharp, "Blurry. Hold still and wipe the lens.", false)
      : pass("sharp", labels.sharp);

  return [faceCheck, angleCheck, lightCheck, sharpCheck, paperCheck];
}
