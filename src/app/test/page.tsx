import type { Metadata } from "next";
import { ColorLab } from "@/components/ColorLab";

export const metadata: Metadata = {
  title: "Help test Color Lab",
  robots: { index: false },
};

export default function Page() {
  return <ColorLab testing />;
}
