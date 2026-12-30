import type { Metadata } from "next";
import { ColorLab } from "@/components/ColorLab";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Find my season | ${APP_NAME}`,
  description: "Take two selfies and compare eight pairs of drapes. Your photos stay in your browser.",
};

export default function Page() {
  return <ColorLab />;
}
