import type { Metadata } from "next";
import { ResultsReader } from "@/components/ResultsReader";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `${APP_NAME} tester results`,
  robots: { index: false },
};

export default function Page() {
  return <ResultsReader />;
}
