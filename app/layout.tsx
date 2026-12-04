import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Caveat, DM_Sans, Dancing_Script, Noto_Serif_Malayalam, Playfair_Display } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-display" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-body" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-hand" });
const dancingScript = Dancing_Script({ subsets: ["latin"], variable: "--font-brand", weight: ["500", "600", "700"] });
const notoMalayalam = Noto_Serif_Malayalam({ subsets: ["malayalam"], variable: "--font-malayalam", weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "Kahanni — The Digital Memory Book",
  description: "Kahanni — One batch. A thousand stories. A living scrapbook for the CSE ’29 (2025–2029) batch of TKM College of Engineering.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${dmSans.variable} ${caveat.variable} ${dancingScript.variable} ${notoMalayalam.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
