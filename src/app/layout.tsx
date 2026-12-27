import type { Metadata } from "next";
import { Geist, Geist_Mono, Fraunces, Spectral } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SearchPalette } from "@/components/SearchPalette";
import { GlossaryProvider } from "@/components/torah/Words";
import { getSearchIndex } from "@/lib/kb";
import { loadTorah } from "@/lib/torah/load";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Display face — high optical size, expressive weights, real italics.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

// Prose face — the narrative body voice.
const spectral = Spectral({
  variable: "--font-spectral",
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: { default: "Canaan Academy", template: "%s · Canaan Academy" },
  description: "Who, what and when in the Torah and after: the stories, the family, the places, and how other traditions tell it.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [searchIndex, { glossary }] = await Promise.all([getSearchIndex(), loadTorah()]);
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} ${spectral.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <SiteHeader />
        <SearchPalette docs={searchIndex} />
        <GlossaryProvider words={glossary}><div className="flex-1">{children}</div></GlossaryProvider>
      </body>
    </html>
  );
}
