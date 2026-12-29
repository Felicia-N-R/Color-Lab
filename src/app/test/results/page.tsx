import type { Metadata } from "next";
import { ResultsReader } from "@/components/ResultsReader";

export const metadata: Metadata = {
  title: "Color Lab tester results",
  robots: { index: false },
};

export default function Page() {
  return <ResultsReader />;
}
