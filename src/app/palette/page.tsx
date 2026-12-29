import type { Metadata } from "next";
import { PaletteBook } from "@/components/PaletteBook";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Palettes and color check | ${APP_NAME}`,
  description: "See the colors for each season and check an item from a photo or screenshot before you buy it.",
};

export default function Page() {
  return <PaletteBook />;
}
