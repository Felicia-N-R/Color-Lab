import { list } from "./words";

export type Conditions = {
  onePhoto: boolean;
  photosDiffer: boolean;
  unevenLight: boolean;
  noPaper: boolean;
};

/** One warning that covers everything that made the reading shakier, or null. */
export function doubts({ onePhoto, photosDiffer, unevenLight, noPaper }: Conditions): string | null {
  const reasons = [
    ...(onePhoto ? ["it comes from one photo"] : []),
    ...(photosDiffer ? ["your two photos gave different skin colors"] : []),
    ...(unevenLight ? ["one cheek was much darker than the other"] : []),
    ...(noPaper ? ["there was no white paper to correct your light"] : []),
  ];
  if (!reasons.length) return null;
  return `Treat this as less certain, because ${list(reasons)}. For a steadier result, take two photos facing a window, with white paper beside your cheek.`;
}
