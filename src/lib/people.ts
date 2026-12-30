import { PALETTES } from "./palettes";
import type { Season } from "./seasons";

/** Colors for a drawn face. */
export type Coloring = {
  skin: string;
  /** Shadows on the skin. */
  shade: string;
  hair: string;
  /** Light on the hair. */
  shine: string;
  iris: string;
  /** Eyebrows, when they're darker than the hair. */
  brow?: string;
};

/**
 * Drawn examples for the home page and the looks. Skin color alone doesn't
 * decide a season, so these are people, not rules.
 */
export const PEOPLE = {
  "Light Summer": {
    skin: "#F8DCCF",
    shade: "#E3B5A5",
    hair: "#C4A57A",
    shine: "#EAD5AE",
    iris: "#5E8FB5",
    brow: "#A3855F",
  },
  "Deep Autumn": { skin: "#9A6040", shade: "#77452B", hair: "#23140F", shine: "#5A3626", iris: "#4A2A1A", style: "Curly" },
  "Warm Spring": { skin: "#F3CBA8", shade: "#DDA680", hair: "#B4602B", shine: "#E29A58", iris: "#76894A", style: "Shoulder" },
  "Deep Winter": { skin: "#C99169", shade: "#A8714B", hair: "#17100F", shine: "#443533", iris: "#33201A" },
  "Cool Winter": { skin: "#F5D8CA", shade: "#DEB3A3", hair: "#17141C", shine: "#474357", iris: "#35231F", style: "Short" },
} satisfies Partial<Record<Season, Coloring & { style?: "Short" | "Shoulder" | "Curly" }>>;

export type Example = keyof typeof PEOPLE;
export const EXAMPLES = Object.keys(PEOPLE) as Example[];

/** What each example wears: one drape, one lip and one blush from her palette. */
export const wearing = (season: Example) => {
  const { clothes, lips, cheeks } = PALETTES[season];
  const drape = { "Deep Autumn": 2, "Warm Spring": 4, "Deep Winter": 3, "Light Summer": 1, "Cool Winter": 3 }[season];
  return { drape: clothes[drape], lips: lips[season === "Light Summer" ? 1 : 0], blush: cheeks[0] };
};

type Skin = Pick<Coloring, "skin" | "shade">;
type Hair = Pick<Coloring, "hair" | "shine" | "brow">;

/** Choices for the model on the looks page. Any skin goes with any hair and eyes. */
export const SKINS = {
  Fair: { skin: "#F8DCCF", shade: "#E3B5A5" },
  Light: { skin: "#F0CDB0", shade: "#D6A585" },
  Medium: { skin: "#DDAE86", shade: "#BD8A62" },
  Tan: { skin: "#C08A60", shade: "#9C6A44" },
  Deep: { skin: "#8F5A3C", shade: "#6D412A" },
  Rich: { skin: "#5F3A29", shade: "#432618" },
} satisfies Record<string, Skin>;

export const HAIRS: Record<"Blonde" | "Red" | "Brown" | "Dark brown" | "Black" | "Silver", Hair> = {
  Blonde: { hair: "#C4A57A", shine: "#EAD5AE", brow: "#A3855F" },
  Red: { hair: "#A6522A", shine: "#D98C52", brow: "#8A4524" },
  Brown: { hair: "#6B4630", shine: "#9C7050" },
  "Dark brown": { hair: "#2E1C16", shine: "#64402F" },
  Black: { hair: "#17141C", shine: "#474357" },
  Silver: { hair: "#B4B1B6", shine: "#E6E4E7", brow: "#8C898E" },
};

export const EYES = {
  Blue: "#5E8FB5",
  Gray: "#8795A0",
  Green: "#6C8A57",
  Hazel: "#8A652F",
  Brown: "#3F261A",
};
