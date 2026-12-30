import type { Metadata } from "next";
import { PaletteBook } from "@/components/PaletteBook";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Palettes | ${APP_NAME}`,
  description: "Clothes, lips, cheeks, eyes and jewelry for all twelve color seasons.",
};

export default function Page() {
  return <PaletteBook />;
}
