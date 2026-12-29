import type { Season } from "./seasons";

export type Swatch = [name: string, hex: string];
export type Palette = {
  summary: string;
  metal: string;
  lips: Swatch[];
  cheeks: Swatch[];
  eyes: Swatch[];
  clothes: Swatch[];
  sparing: Swatch[];
};

const BLACK: Swatch = ["Black", "#1B1B1B"];
const ORANGE: Swatch = ["Orange", "#E8702A"];
const MUSTARD: Swatch = ["Mustard", "#C99A2E"];
const NEON_PINK: Swatch = ["Neon pink", "#FF2F92"];

// Starting palettes, to be checked by a color consultant. Compared with the
// open 12-season set at github.com/huxy0822-max/12-season-color-analysis-palettes:
// 11 of 12 are closest to the same season there.
export const PALETTES: Record<Season, Palette> = {
  "Light Spring": {
    summary: "Light and warm, with nothing heavy near the face.",
    metal: "Light gold",
    lips: [["Peach", "#F2A38C"], ["Coral pink", "#F08A80"], ["Warm rose", "#E58C8A"]],
    cheeks: [["Apricot", "#F6B79A"], ["Light coral", "#F4A59A"]],
    eyes: [["Champagne", "#EFD9B8"], ["Soft gold", "#D9B97C"], ["Light bronze", "#B8906A"]],
    clothes: [["Cream", "#FBF1DC"], ["Butter", "#F8E29B"], ["Peach", "#F9C6A5"], ["Mint", "#BFE3C8"], ["Aqua", "#A9DEDC"]],
    sparing: [BLACK, ["Burgundy", "#6A1F35"]],
  },
  "Warm Spring": {
    summary: "Golden and sunny, at medium depth.",
    metal: "Yellow gold",
    lips: [["Coral", "#F0705A"], ["Poppy", "#E4533A"], ["Warm peach", "#EF8F6B"]],
    cheeks: [["Peach", "#F5A97F"], ["Coral", "#F08C74"]],
    eyes: [["Golden beige", "#E0BE8C"], ["Copper", "#B8693A"], ["Moss", "#8C8A45"]],
    clothes: [["Ivory", "#FAF0D7"], ["Golden yellow", "#F5C242"], ["Tangerine", "#F28C3C"], ["Leaf green", "#7FB24A"], ["Turquoise", "#2FB5AE"]],
    sparing: [["Dusty mauve", "#A58A9E"], ["Icy blue", "#CFE2F2"]],
  },
  "Bright Spring": {
    summary: "Clear, saturated color with a warm lean.",
    metal: "Shiny gold",
    lips: [["Hot coral", "#F4523F"], ["Bright pink", "#F0467E"], ["Clear red", "#E02B2B"]],
    cheeks: [["Bright coral", "#F57E6B"], ["Warm pink", "#F47C92"]],
    eyes: [["Gold", "#D9A93A"], ["Bright teal", "#149C9A"], ["Golden brown", "#A8733C"]],
    clothes: [["Warm white", "#FDF8EC"], ["Sunny yellow", "#FFD93B"], ["Hot coral", "#FF5E4D"], ["Kelly green", "#1FA84A"], ["Turquoise", "#00B8C4"]],
    sparing: [["Dusty rose", "#B98E8C"], ["Taupe", "#9A8B7C"]],
  },
  "Light Summer": {
    summary: "Light and cool, in gentle pastels.",
    metal: "Silver",
    lips: [["Soft pink", "#E79BAE"], ["Rose", "#D9808F"], ["Light berry", "#C9718F"]],
    cheeks: [["Baby pink", "#F3B9C4"], ["Cool rose", "#E5A0AE"]],
    eyes: [["Pearl", "#E9E2E4"], ["Lilac gray", "#B9AEC4"], ["Soft taupe", "#A2918E"]],
    clothes: [["Soft white", "#F5F5F2"], ["Powder blue", "#BCD4EA"], ["Lavender", "#CDC3E6"], ["Blush", "#F2CDD6"], ["Seafoam", "#BFE0D8"]],
    sparing: [ORANGE, BLACK],
  },
  "Cool Summer": {
    summary: "Clearly cool and a little hushed, at medium depth.",
    metal: "Silver",
    lips: [["Raspberry", "#B83A66"], ["Cool rose", "#C7607F"], ["Mauve pink", "#B56F8C"]],
    cheeks: [["Rose", "#D98BA0"], ["Cool pink", "#E09AB2"]],
    eyes: [["Dove gray", "#B4B4BC"], ["Slate blue", "#6C7C99"], ["Cool brown", "#6F5F62"]],
    clothes: [["Cool white", "#F2F4F6"], ["Sky blue", "#8FB4DC"], ["Raspberry", "#B5376A"], ["Slate blue", "#5D7199"], ["Sea green", "#4E9A92"]],
    sparing: [ORANGE, MUSTARD],
  },
  "Soft Summer": {
    summary: "Muted and slightly cool, with low contrast.",
    metal: "Brushed silver",
    lips: [["Dusty rose", "#B9737C"], ["Mauve", "#A56C7E"], ["Rosewood", "#9A5F65"]],
    cheeks: [["Muted pink", "#CF9A9F"], ["Mauve rose", "#C08A95"]],
    eyes: [["Mushroom", "#B5A79F"], ["Smoky plum", "#7B6673"], ["Cool taupe", "#8C7F7B"]],
    clothes: [["Oyster", "#E6E1DA"], ["Dusty blue", "#8FA3B5"], ["Sage", "#9CAB9B"], ["Mauve", "#A98A9B"], ["Slate", "#66717D"]],
    sparing: [["Bright orange", "#FF6A13"], NEON_PINK],
  },
  "Soft Autumn": {
    summary: "Muted and slightly warm, with low contrast.",
    metal: "Brushed gold",
    lips: [["Terracotta rose", "#B96F5C"], ["Warm nude", "#B98068"], ["Cinnamon", "#A35C45"]],
    cheeks: [["Soft apricot", "#D9A283"], ["Dusty peach", "#CF917A"]],
    eyes: [["Sand", "#CDB694"], ["Soft olive", "#8A865F"], ["Warm taupe", "#94806B"]],
    clothes: [["Oatmeal", "#E8DCC5"], ["Camel", "#C19A6B"], ["Sage olive", "#8E9470"], ["Terracotta", "#B9694C"], ["Muted teal", "#5F8784"]],
    sparing: [BLACK, NEON_PINK],
  },
  "Warm Autumn": {
    summary: "Rich, golden and earthy.",
    metal: "Antique gold",
    lips: [["Brick", "#A63D22"], ["Burnt orange", "#C2542A"], ["Caramel", "#A9653F"]],
    cheeks: [["Terracotta", "#C9724E"], ["Apricot", "#DE9160"]],
    eyes: [["Bronze", "#8F5E2C"], ["Copper", "#A9562B"], ["Olive", "#6C6B2C"]],
    clothes: [["Cream", "#F3E5C3"], ["Mustard", "#D09A22"], ["Rust", "#A8451F"], ["Olive", "#6B6E2D"], ["Teal", "#1F6D6A"]],
    sparing: [["Icy pink", "#F6D9E6"], ["Cool gray", "#A9B0BA"]],
  },
  "Deep Autumn": {
    summary: "Deep and warm, like spice and dark wood.",
    metal: "Gold or bronze",
    lips: [["Brick red", "#8E2A1E"], ["Mahogany", "#6E2A22"], ["Cinnamon", "#8F4A30"]],
    cheeks: [["Warm brick", "#B25B45"], ["Bronze rose", "#A9614C"]],
    eyes: [["Espresso", "#3B241A"], ["Antique gold", "#A77A2E"], ["Forest", "#2E4A32"]],
    clothes: [["Dark camel", "#A9783F"], ["Burnt orange", "#B64E1C"], ["Tomato red", "#B52E1F"], ["Forest green", "#27482F"], ["Chocolate", "#42281C"]],
    sparing: [["Baby pink", "#F7C9D6"], ["Powder blue", "#BCD4EA"]],
  },
  "Deep Winter": {
    summary: "Deep and cool, with strong contrast.",
    metal: "Silver or white gold",
    lips: [["Blue red", "#A3122E"], ["Black cherry", "#5A1026"], ["Deep berry", "#7D1740"]],
    cheeks: [["Berry", "#A84560"], ["Plum rose", "#94405E"]],
    eyes: [["Charcoal", "#33343A"], ["Silver", "#B9BCC4"], ["Aubergine", "#3E2338"]],
    clothes: [["Pure white", "#FFFFFF"], ["Black", "#111111"], ["Blue red", "#B0102F"], ["Emerald", "#00694B"], ["Royal purple", "#47267A"]],
    sparing: [["Camel", "#C19A6B"], ["Peach", "#F9C6A5"]],
  },
  "Cool Winter": {
    summary: "Icy and jewel-toned, with no yellow in it.",
    metal: "Silver",
    lips: [["Cherry", "#B3123E"], ["Fuchsia", "#C01C72"], ["Cool plum", "#7A2452"]],
    cheeks: [["Cool pink", "#DB6D93"], ["Berry", "#B84A70"]],
    eyes: [["Silver", "#C3C7D0"], ["Navy", "#1E2A52"], ["Charcoal", "#3A3B42"]],
    clothes: [["Pure white", "#FFFFFF"], ["Navy", "#16234D"], ["Royal blue", "#1F3FB0"], ["Fuchsia", "#C4157A"], ["Pine", "#0B5B4C"]],
    sparing: [ORANGE, MUSTARD],
  },
  "Bright Winter": {
    summary: "The clearest colors there are, with a cool lean.",
    metal: "Bright silver",
    lips: [["Hot pink", "#E5196F"], ["True red", "#D3112B"], ["Bright berry", "#B40F5E"]],
    cheeks: [["Bright pink", "#F0628F"], ["Clear rose", "#E85A7A"]],
    eyes: [["Black", "#161616"], ["Icy silver", "#DDE2EA"], ["Cobalt", "#1B47C4"]],
    clothes: [["Pure white", "#FFFFFF"], ["Black", "#111111"], ["Cobalt", "#0B4BD8"], ["Hot pink", "#F0187C"], ["Emerald", "#009B62"]],
    sparing: [["Dusty sage", "#9CAB9B"], ["Oatmeal", "#E8DCC5"]],
  },
};
