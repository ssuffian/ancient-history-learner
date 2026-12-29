import fs from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import * as yaml from "js-yaml";
import { z } from "zod";
import { citeHref, citeKey, citeLabel, parseCite, type Cite } from "./cite";
import type { Source } from "../schema";
import type { ReadyStory, Torah } from "./schema";
import { strandRuns } from "./strands";

const Line = z.object({
  /** Verse, line or paragraph number, as readers would look it up. */
  n: z.string().optional(),
  text: z.string(),
  /** The original Hebrew, Aramaic or Arabic. */
  original: z.string().optional(),
});
export type Line = z.infer<typeof Line>;

/** The words of one cited passage. */
const Passage = z.object({
  lines: z.array(Line).default([]),
  /** Said in place of the words, when no free text of them can be shown. */
  note: z.string().optional(),
  edition: z.string().optional(),
  link: z.string().url().optional(),
});
export type Passage = z.infer<typeof Passage>;

/** What a source is, written once and shown with every passage from it. */
const About = z.object({
  about: z.string(),
  link: z.string().url().optional(),
  linkText: z.string().optional(),
  photo: z.object({ src: z.string(), alt: z.string(), credit: z.string(), href: z.string().url() }).optional(),
});
export type About = z.infer<typeof About>;

const Chosen = z.object({ about: z.record(z.string(), About), passages: z.record(z.string(), Passage) });

export interface PassageView {
  title: string;
  reference: string;
  about?: string;
  photo?: About["photo"];
  lines: Line[];
  note?: string;
  edition?: string;
  link?: string;
  linkText: string;
}

/**
 * passages.json is collected by scripts/fetch-passages.ts from public texts.
 * sources.yaml is written by hand, for texts that script cannot reach.
 */
export const loadPassages = cache(async (root: string = process.cwd()) => {
  const dir = path.join(root, "content", "torah");
  const [fetched, chosen] = await Promise.all([
    fs.readFile(path.join(dir, "passages.json"), "utf8"),
    fs.readFile(path.join(dir, "sources.yaml"), "utf8"),
  ]);
  const byHand = Chosen.parse(yaml.load(chosen));
  return {
    about: byHand.about,
    passages: { ...z.record(z.string(), Passage).parse(JSON.parse(fetched)), ...byHand.passages },
  };
});

/** Every citation anywhere in the Torah content, once each. */
export function everyCite(torah: Torah): string[] {
  const found = new Set<string>();
  const walk = (x: unknown) => {
    if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === "object") {
      if ("sourceId" in x) found.add(citeKey(x as Cite));
      Object.values(x).forEach(walk);
    }
  };
  walk(torah);
  return [...found];
}

const WIKIPEDIA = "wikipedia";
const site = (url: string) => new URL(url).hostname.replace(/^www\./, "");

export async function passageView(raw: string, sources: Map<string, Source>): Promise<PassageView | undefined> {
  const { sourceId, locus } = parseCite(raw);
  const source = sources.get(sourceId);
  if (!source) return undefined;
  const { reference } = source;
  const { about, passages } = await loadPassages();
  const card = about[sourceId];
  const passage = passages[raw];
  const link = (sourceId === WIKIPEDIA && locus ? `https://en.wikipedia.org/wiki/${encodeURIComponent(locus.replace(/ /g, "_"))}` : undefined) ?? passage?.link ?? citeHref(sourceId, locus) ?? card?.link ?? source.url;
  return {
    title: citeLabel(sourceId, locus, reference),
    reference,
    about: card?.about,
    photo: card?.photo,
    lines: passage?.lines ?? [],
    note: passage?.note ?? (sourceId === WIKIPEDIA ? `We used the article “${locus}” for background and dates. We read it in December 2026.` : undefined),
    edition: passage?.edition,
    link,
    linkText: (link === card?.link && card?.linkText) || (link ? `Open it at ${site(link)}` : ""),
  };
}

/** The story's own text, cut into the accounts scholars find in it. */
export async function storyRuns(story: ReadyStory) {
  if (!story.strands) return undefined;
  const { passages } = await loadPassages();
  return strandRuns(story.strands, story.strands.text.flatMap((c) => passages[citeKey(c)]?.lines ?? []));
}
