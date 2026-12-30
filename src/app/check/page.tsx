import type { Metadata } from "next";
import { ColorCheck } from "@/components/ColorCheck";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Color check | ${APP_NAME}`,
  description: "Check an item from a photo, a shop screenshot or a color you pick, before you buy it.",
};

export default function Page() {
  return <ColorCheck />;
}
