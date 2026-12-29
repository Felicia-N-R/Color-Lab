import type { Metadata } from "next";
import { ColorLab } from "@/components/ColorLab";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Help test ${APP_NAME}`,
  robots: { index: false },
};

export default function Page() {
  return <ColorLab testing />;
}
