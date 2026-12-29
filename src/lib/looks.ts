import { hexToLab, labToHex, labToLch, type Lab } from "./color";
import { PALETTES, type Swatch } from "./palettes";
import { positionOf, type Position, type Season } from "./seasons";

export const EYELIDS = ["I see a crease", "Hooded", "Monolid", "Not sure"] as const;
export type Eyelid = (typeof EYELIDS)[number];

export type BlushPlace = "high" | "apples" | "nose" | "under-eye" | "temple";
export type LinerShape = "thin" | "wing" | "puppy" | "siren";
export type LipFinish = "full" | "gloss" | "gradient" | "lined";
export type HighlightPlace = "cheekbone" | "nose" | "lip" | "inner-eye" | "brow";

export type Look = {
  summary: string;
  /** What kind of coloring the look is built around, on the season axes. */
  position: Position;
  suits: string;
  blush: { place: BlushPlace; strength: number };
  contour: { cheeks: number; jaw: number; nose: number };
  highlight: { places: HighlightPlace[]; strength: number };
  eyes: { lid: number; crease: number; outer: number; under: "none" | "shimmer" | "smoky" };
  liner: LinerShape | null;
  lips: { finish: LipFinish; tone: "soft" | "strong" | "deep" | "red"; strength: number };
  /** The three steps that make the look, for days with little time. */
  key: [StepId, StepId, StepId];
};

const at = (warmth: number, depth: number, clarity: number): Position => ({ warmth, depth, clarity });

// Placements follow how makeup artists and 2026 style guides describe each
// look (see docs/competitors.md). `position` is our own starting guess at the
// coloring each look flatters, for a makeup artist to correct.
export const LOOKS = {
  "Clean girl": {
    summary: "Fresh skin, cream blush high on the cheekbones and a glossy lip.",
    position: at(-0.4, -0.1, -0.5),
    suits: "This look stays sheer and quiet, so gentle coloring isn't overpowered.",
    blush: { place: "high", strength: 0.32 },
    contour: { cheeks: 0, jaw: 0, nose: 0 },
    highlight: { places: ["cheekbone", "nose", "lip"], strength: 0.4 },
    eyes: { lid: 0.2, crease: 0, outer: 0, under: "none" },
    liner: null,
    lips: { finish: "gloss", tone: "soft", strength: 0.5 },
    key: ["blush", "highlight", "lips"],
  },
  "Soft girl": {
    summary: "Sun-kissed blush across the cheeks and nose, with a shiny lip.",
    position: at(0.2, -0.7, 0.1),
    suits: "This look is light and rosy, which echoes light coloring.",
    blush: { place: "nose", strength: 0.42 },
    contour: { cheeks: 0, jaw: 0, nose: 0 },
    highlight: { places: ["inner-eye", "nose", "lip"], strength: 0.45 },
    eyes: { lid: 0.35, crease: 0.15, outer: 0, under: "none" },
    liner: "thin",
    lips: { finish: "gloss", tone: "soft", strength: 0.6 },
    key: ["blush", "highlight", "lips"],
  },
  Douyin: {
    summary: "Shimmer under the eyes, soft liner and a blurred, gradient lip.",
    position: at(-0.4, -0.7, 0.2),
    suits: "This look uses clear, light color with sparkle, which echoes light, cool coloring.",
    blush: { place: "under-eye", strength: 0.42 },
    contour: { cheeks: 0.12, jaw: 0, nose: 0.14 },
    highlight: { places: ["nose", "inner-eye", "lip"], strength: 0.5 },
    eyes: { lid: 0.4, crease: 0.22, outer: 0.2, under: "shimmer" },
    liner: "puppy",
    lips: { finish: "gradient", tone: "strong", strength: 0.75 },
    key: ["blush", "shadow", "lips"],
  },
  "Soft glam": {
    summary: "Blended eyes, a light contour and a lined satin lip.",
    position: at(0.3, 0.6, -0.4),
    suits: "This look builds depth with blended shades, which echoes deep, soft coloring.",
    blush: { place: "temple", strength: 0.32 },
    contour: { cheeks: 0.3, jaw: 0.2, nose: 0.15 },
    highlight: { places: ["cheekbone", "inner-eye", "brow"], strength: 0.45 },
    eyes: { lid: 0.45, crease: 0.42, outer: 0.4, under: "none" },
    liner: "wing",
    lips: { finish: "lined", tone: "soft", strength: 0.75 },
    key: ["contour", "shadow", "lips"],
  },
  Latte: {
    summary: "Bronzed cheeks and one family of warm browns on eyes and lips.",
    position: at(0.8, 0.1, -0.5),
    suits: "This look is built from warm, blended browns, which echo warm coloring.",
    blush: { place: "temple", strength: 0.38 },
    contour: { cheeks: 0.28, jaw: 0.16, nose: 0 },
    highlight: { places: ["cheekbone", "nose"], strength: 0.35 },
    eyes: { lid: 0.45, crease: 0.45, outer: 0.35, under: "smoky" },
    liner: "thin",
    lips: { finish: "lined", tone: "soft", strength: 0.7 },
    key: ["blush", "shadow", "lips"],
  },
  "Siren eyes": {
    summary: "Long liner drawn outward, smoky corners and sculpted cheeks.",
    position: at(-0.5, 0.8, 0.3),
    suits: "This look relies on strong dark lines, which deep, cool coloring carries easily.",
    blush: { place: "temple", strength: 0.22 },
    contour: { cheeks: 0.38, jaw: 0.24, nose: 0.2 },
    highlight: { places: ["cheekbone", "nose"], strength: 0.4 },
    eyes: { lid: 0.35, crease: 0.42, outer: 0.55, under: "smoky" },
    liner: "siren",
    lips: { finish: "full", tone: "deep", strength: 0.75 },
    key: ["contour", "shadow", "liner"],
  },
  "Classic red lip": {
    summary: "A bold lip, a neat wing and very little else.",
    position: at(0, 0.1, 0.9),
    suits: "This look rests on one clear, saturated color, which bright coloring can hold.",
    blush: { place: "apples", strength: 0.2 },
    contour: { cheeks: 0.12, jaw: 0, nose: 0 },
    highlight: { places: ["cheekbone", "lip"], strength: 0.35 },
    eyes: { lid: 0.25, crease: 0.15, outer: 0, under: "none" },
    liner: "wing",
    lips: { finish: "full", tone: "red", strength: 0.9 },
    key: ["blush", "liner", "lips"],
  },
} satisfies Record<string, Look>;

export type LookName = keyof typeof LOOKS;
export const LOOK_NAMES = Object.keys(LOOKS) as LookName[];
export const lookNamed = (name: LookName): Look => LOOKS[name];

/** The look whose colors and contrast sit closest to someone's own. */
export function lookFor(coloring: Position): LookName {
  const distance = (name: LookName) => {
    const { warmth, depth, clarity } = lookNamed(name).position;
    return Math.hypot(warmth - coloring.warmth, depth - coloring.depth, clarity - coloring.clarity);
  };
  return LOOK_NAMES.reduce((best, name) => (distance(name) < distance(best) ? name : best));
}

export type Shade = { name: string; hex: string };
export type Shades = Record<"blush" | "lid" | "crease" | "outer" | "liner" | "lips" | "contour" | "highlight", Shade>;

const shade = ([name, hex]: Swatch): Shade => ({ name, hex });
/** Browns, taupes and grays: the shades that shape an eye without coloring it. */
const isNatural = (hex: string) => {
  const { C, h } = labToLch(hexToLab(hex));
  return C < 14 || (h > 20 && h < 85);
};
/** How far a lip color is from true red, in degrees of hue. */
const fromRed = (hex: string) => {
  const h = labToLch(hexToLab(hex)).h;
  return Math.abs((h > 180 ? h - 360 : h) - 25);
};
const byLightness = (items: Swatch[]) => [...items].sort((a, b) => hexToLab(b[1]).L - hexToLab(a[1]).L);

/** Picks each product's color: the season's palette, plus the person's own skin. */
export function shadesFor(look: Look, season: Season, skin: Lab): Shades {
  const { lips, cheeks, eyes } = PALETTES[season];
  const [light, ...darker] = byLightness(eyes);
  const natural = darker.filter(([, hex]) => isNatural(hex));
  const main = shade(natural[0] ?? darker[0]);
  const mainLab = hexToLab(main.hex);
  // Black is too strong to blend across a crease, so it goes on sheer there.
  const isBlack = mainLab.L < 20;
  const crease = isBlack
    ? { name: `Sheer ${main.name.toLowerCase()}`, hex: labToHex({ ...mainLab, L: mainLab.L + 25 }) }
    : main;
  const deepest = isBlack ? ([main.name, main.hex] satisfies Swatch) : (natural[1] ?? null);
  const creaseLab = hexToLab(crease.hex);
  const lipOrder = byLightness(lips);
  const lip = {
    soft: lipOrder[0],
    deep: lipOrder[lipOrder.length - 1],
    strong: [...lips].sort((a, b) => labToLch(hexToLab(b[1])).C - labToLch(hexToLab(a[1])).C)[0],
    red: [...lips].sort((a, b) => fromRed(a[1]) - fromRed(b[1]))[0],
  }[look.lips.tone];

  return {
    blush: shade(cheeks[0]),
    lid: shade(light),
    crease,
    outer: deepest
      ? shade(deepest)
      : { name: `Deeper ${crease.name.toLowerCase()}`, hex: labToHex({ ...creaseLab, L: creaseLab.L * 0.6 }) },
    // Liner has to be dark to read as a line.
    liner:
      deepest && hexToLab(deepest[1]).L < 30
        ? shade(deepest)
        : positionOf(season).warmth > 0
          ? { name: "Dark brown", hex: "#3A261C" }
          : { name: "Soft black", hex: "#2B2928" },
    lips: shade(lip),
    contour: {
      name: "A shade or two deeper than your skin",
      hex: labToHex({ L: skin.L * 0.76, a: skin.a * 0.85, b: skin.b * 0.8 }),
    },
    highlight: {
      name: "A shimmer lighter than your skin",
      hex: labToHex({ L: Math.min(96, skin.L + 16), a: skin.a * 0.6, b: skin.b * 0.8 }),
    },
  };
}

export type StepId = "contour" | "blush" | "highlight" | "shadow" | "liner" | "lips";
export type Step = { id: StepId; title: string; where: string; shades: Shade[]; amount: string };

const amount = (strength: number) => (strength < 0.3 ? "Sheer" : strength < 0.5 ? "Medium" : "Strong");

const BLUSH: Record<BlushPlace, string> = {
  high: "High on your cheekbones, blended up toward your temples.",
  apples: "On the round of your cheeks, where they lift when you smile.",
  nose: "On the round of your cheeks and lightly across the bridge of your nose.",
  "under-eye": "High on your cheeks, just below your under-eye area.",
  temple: "Along your cheekbones and back to your temples.",
};

const HIGHLIGHT: Record<HighlightPlace, string> = {
  cheekbone: "the top of your cheekbones",
  nose: "the bridge of your nose",
  lip: "the dip above your upper lip",
  "inner-eye": "your inner eye corners",
  brow: "under the tail of your brows",
};

const LINER: Record<LinerShape, string> = {
  thin: "A thin line along your upper lashes, with no wing.",
  wing: "Along your upper lashes, ending in a small wing that lifts past the outer corner.",
  puppy: "Along your upper lashes, then slightly down past the outer corner.",
  siren: "Along your upper lashes and straight out past the corner, with a touch at the inner corner.",
};

const LIPS: Record<LipFinish, string> = {
  full: "Over your whole lip, with a crisp edge.",
  gloss: "A sheer layer over your whole lip, with gloss in the middle.",
  gradient: "Pressed into the center of your lips and blurred out toward the edges.",
  lined: "Line your natural lip edge, then fill in and blend the two.",
};

const list = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const CREASE: Record<Eyelid, string> = {
  "I see a crease": "Blend the middle shade into your crease.",
  Hooded: "Blend the middle shade just above your crease, on the fold, so it shows with your eyes open.",
  Monolid: "Blend the middle shade in a soft band above your lashes, as high as you can see with your eyes open.",
  "Not sure": "Look straight ahead and blend the middle shade where you can still see it.",
};

/** The look as steps, in the order you'd apply them. */
export function stepsFor(look: Look, shades: Shades, eyelid: Eyelid): Step[] {
  const { contour, eyes } = look;
  const steps: (Step | null)[] = [
    contour.cheeks || contour.jaw || contour.nose
      ? {
          id: "contour",
          title: "Contour",
          where: `Blend it ${list([
            ...(contour.cheeks ? ["in the hollow under your cheekbones"] : []),
            ...(contour.jaw ? ["along your jaw"] : []),
            ...(contour.nose ? ["down the sides of your nose"] : []),
          ])}.`,
          shades: [shades.contour],
          amount: amount(Math.max(contour.cheeks, contour.jaw, contour.nose)),
        }
      : null,
    {
      id: "blush",
      title: "Blush",
      where: BLUSH[look.blush.place],
      shades: [shades.blush],
      amount: amount(look.blush.strength),
    },
    {
      id: "highlight",
      title: "Highlight",
      where: `Tap it on ${list(look.highlight.places.map((p) => HIGHLIGHT[p]))}.`,
      shades: [shades.highlight],
      amount: amount(look.highlight.strength),
    },
    {
      id: "shadow",
      title: "Eyeshadow",
      where: [
        "Sweep the lightest shade over your lid.",
        ...(eyes.crease ? [CREASE[eyelid]] : []),
        ...(eyes.outer ? ["Press the deepest shade on the outer corner and blend it up and out."] : []),
        ...(eyes.under === "shimmer" ? ["Tap the lightest shade right under your lower lashes."] : []),
        ...(eyes.under === "smoky" ? ["Smudge a little along your lower lashes."] : []),
      ].join(" "),
      shades: [shades.lid, ...(eyes.crease ? [shades.crease] : []), ...(eyes.outer ? [shades.outer] : [])],
      amount: amount(Math.max(eyes.lid, eyes.crease, eyes.outer)),
    },
    look.liner
      ? {
          id: "liner",
          title: "Eyeliner",
          where:
            LINER[look.liner] +
            (eyelid === "Hooded" || eyelid === "Monolid" ? " Keep it thin so your lid still shows." : ""),
          shades: [shades.liner],
          amount: look.liner === "thin" ? "Sheer" : "Strong",
        }
      : null,
    {
      id: "lips",
      title: "Lips",
      where: LIPS[look.lips.finish],
      shades: [shades.lips],
      amount: amount(look.lips.strength),
    },
  ];
  return steps.filter((step) => step !== null);
}
