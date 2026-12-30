import type { Metadata, Viewport } from "next";
import { Alegreya_Sans, Yeseva_One } from "next/font/google";
import { APP_NAME } from "@/lib/brand";
import "./globals.css";

// Yeseva One: a soft, high-contrast face that recalls vintage lipstick ads.
const display = Yeseva_One({ variable: "--font-display-face", subsets: ["latin"], weight: "400" });
// Alegreya Sans: calligraphic enough to sit beside it, plain enough to read.
const body = Alegreya_Sans({ variable: "--font-body-face", subsets: ["latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  title: `${APP_NAME}: find your color season`,
  description:
    "Take two selfies and compare eight pairs of drapes to find your closest color seasons. Photos stay in your browser.",
  // TODO: replace with a real icon once the product has a name and logo.
  icons: { icon: "data:," },
};

export const viewport: Viewport = { themeColor: "#4a0e22" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
