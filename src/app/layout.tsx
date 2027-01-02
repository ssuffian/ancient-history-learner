import type { Metadata } from "next";
import { Geist, Geist_Mono, Fraunces, Spectral } from "next/font/google";
import "./globals.css";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SearchPalette } from "@/components/SearchPalette";
import { GlossaryProvider } from "@/components/torah/Words";
import { buildEntries } from "@/lib/find/build";
import { withPages } from "@/lib/find/word-pages";
import { getGraph, getKB } from "@/lib/kb";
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
  description: "A wide range of information on Judaism, Christianity and Islam: stories, people, holidays, customs, and what historians think.",
};

async function findWords() {
  const [torah, kb, graph] = await Promise.all([loadTorah(), getKB(), getGraph()]);
  return withPages(torah.glossary, buildEntries(torah, kb, graph));
}
/** The same for every page, so a build works it out once. */
let built: ReturnType<typeof findWords> | undefined;
const glossaryWords = () => (process.env.NODE_ENV === "production" ? (built ??= findWords()) : findWords());

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const words = await glossaryWords();
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} ${spectral.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <SiteHeader />
        <SearchPalette />
        <GlossaryProvider words={words}><div className="flex-1">{children}</div></GlossaryProvider>
        <SiteFooter />
      </body>
    </html>
  );
}
