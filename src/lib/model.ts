import { clamp, labToHex, type Lab } from "./color";
import { CHIN_TIP, FACE_SIDE_LEFT, FACE_SIDE_RIGHT, FACE_TOP } from "./landmarks";
import type { FaceColors, Point } from "./measure";
import { HAIRS, type Coloring } from "./people";

/** The proportions of a drawn face, in drawing units from its center line. */
export type FaceShape = {
  /** Half the width at the cheekbones. */
  cheek: number;
  /** Half the width at the jaw. */
  jaw: number;
  /** Half the width of the chin. */
  chin: number;
  /** How far down the chin sits. */
  bottom: number;
  /** How rounded the jaw's corner is. Low is square. */
  curve: number;
};

export const AVERAGE: FaceShape = { cheek: 89, jaw: 81, chin: 24, bottom: 363, curve: 17 };

/** Shapes to choose by hand. None is a goal, they're just different. */
export const FACES = {
  Oval: AVERAGE,
  Round: { cheek: 94, jaw: 89, chin: 33, bottom: 357, curve: 15 },
  Square: { cheek: 90, jaw: 87, chin: 41, bottom: 360, curve: 6 },
  Heart: { cheek: 92, jaw: 75, chin: 15, bottom: 364, curve: 22 },
  Long: { cheek: 82, jaw: 76, chin: 24, bottom: 380, curve: 16 },
} satisfies Record<string, FaceShape>;

/** Half the width of the nose, in drawing units. */
export const NOSES = { Narrow: 10.5, Medium: 14, Wide: 20 };

export const HAIRSTYLES = ["Short", "Shoulder", "Long", "Curly", "Covered"] as const;
export type Hairstyle = (typeof HAIRSTYLES)[number];

/** Everything the drawn model needs to look like someone. */
export type Model = Coloring & { face: FaceShape; nose: number; style: Hairstyle };

// Mesh points: jaw corners, the sides of the chin, and the outer nostrils.
const JAW = [172, 397];
const CHIN = [149, 378];
const NOSTRILS = [129, 358];

/** The same ratios on the average face that ships with MediaPipe's face mesh. */
const TYPICAL = { width: 0.868, jaw: 0.775, chin: 0.419, nose: 0.233 };

/** Turns someone's face points into proportions for the drawing. */
export function proportions(landmarks: Point[]): Pick<Model, "face" | "nose"> {
  const span = ([a, b]: number[]) =>
    Math.hypot(landmarks[a].x - landmarks[b].x, landmarks[a].y - landmarks[b].y);
  const width = span([FACE_SIDE_RIGHT, FACE_SIDE_LEFT]);
  const wide = width / span([FACE_TOP, CHIN_TIP]) / TYPICAL.width;
  const jaw = span(JAW) / width / TYPICAL.jaw;
  const chin = span(CHIN) / width / TYPICAL.chin;
  const nose = span(NOSTRILS) / width / TYPICAL.nose;

  // A wider face is drawn a little wider and a little shorter, not twice as wide.
  const cheek = clamp(AVERAGE.cheek * Math.sqrt(wide), 80, 96);
  return {
    face: {
      cheek,
      jaw: clamp((AVERAGE.jaw / AVERAGE.cheek) * cheek * jaw, 70, cheek - 2),
      chin: clamp(AVERAGE.chin * chin ** 2, 14, 42),
      bottom: clamp(126 + 237 / Math.sqrt(wide), 354, 384),
      curve: clamp(AVERAGE.curve - (jaw - 1) * 90, 5, 23),
    },
    nose: clamp(NOSES.Medium * nose * (cheek / AVERAGE.cheek), 9.5, 22),
  };
}

const lighter = ({ L, a, b }: Lab, by: number): string => labToHex({ L: clamp(L + by, 4, 96), a, b });

/** Drawing colors from the colors measured in someone's photos. */
export function coloringFrom({ skin, hair, brow, iris }: FaceColors): Coloring {
  const strands = hair ?? brow;
  return {
    skin: labToHex(skin),
    shade: labToHex({ L: skin.L * 0.8, a: skin.a * 1.15, b: skin.b * 1.05 }),
    ...(strands ? { hair: lighter(strands, 0), shine: lighter(strands, 16) } : HAIRS["Dark brown"]),
    brow: brow ? lighter(brow, 0) : undefined,
    iris: iris ? lighter(iris, 6) : "#5A3B26",
  };
}
