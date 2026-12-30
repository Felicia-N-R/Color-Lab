import type { Metadata } from "next";
import { LookBook } from "@/components/LookBook";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Makeup looks | ${APP_NAME}`,
  description: "Seven makeup looks, with where each product goes and the shades for your season.",
};

export default function Page() {
  return <LookBook />;
}
