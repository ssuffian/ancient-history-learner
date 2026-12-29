import { buildChart, type Chart, type Spot } from "./chart";
import type { Cite } from "./cite";
import { torahPageData } from "./page-data";
import type { Gap, Timeline, Voice } from "./schema";
import { treeData } from "./tree-data";
import type { SourceNames } from "@/components/torah/Cites";

export interface Stretch extends Spot { title: string; to: number; href?: string }
export interface Moment extends Spot { id: string; title: string; label: string; href: string }
export interface Writing { title: string; voice: Voice; from: number; to: number; when: string; guess: boolean; text?: string; cites: Cite[] }
export interface ChartData {
  chart: Chart;
  stretches: Stretch[];
  moments: Moment[];
  writings: Writing[];
  lines: (Timeline["lines"][number])[];
  seam: Timeline["seam"];
  stories: Record<string, { id: string; title: string }[]>;
  sources: SourceNames;
}
export type { Gap };

export async function chartData(thisYear: number): Promise<ChartData> {
  const [{ torah, kb, sources }, { stories }] = await Promise.all([torahPageData(), treeData()]);
  const t = torah.timeline!;
  const pages = new Set([...kb.entities.values()].filter((e) => e.entity.type === "person").map((e) => e.entity.id));

  // Our own stretches, and between them the site's periods, cut where two overlap.
  const own = t.stretches.map((s) => ({ title: s.title, count: s.count, year: s.from, to: s.to ?? thisYear }));
  // The chart has only Solomon and Bathsheba before 930 BCE, where the kingdom divides.
  const covered = -930;
  const eras = [...kb.eras.values()].map(({ era }) => era).filter((e) => e.from >= covered).sort((a, b) => a.from - b.from)
    .map((e) => ({ title: e.title.replace(/^The /, ""), count: "history" as const, year: e.from, to: e.to, href: `/when-where/${e.id}` }));

  const ready = torah.stories.flatMap((s) => (s.status === "ready" ? [s] : []));
  const seen = new Set<string>();
  const told = ready.flatMap((s) => s.cast.filter((m) => m.voice !== "neighbors").flatMap((m) => m.entries.map((e) => ({ ...e, voice: m.voice as Voice }))))
    // The same work is dated in several stories; one bar is enough.
    .filter((e) => !seen.has(e.title) && seen.add(e.title));

  return {
    chart: buildChart(torah.people, t, pages, thisYear),
    stretches: [...own, ...eras].sort((a, b) => (a.count === b.count ? a.year - b.year : a.count === "text" ? -1 : 1)),
    moments: [
      ...ready.flatMap((s) => (s.torahTime.year === undefined ? [] : [{ id: s.id, title: s.title, count: "text" as const, year: s.torahTime.year, label: s.torahTime.label, href: `/stories/${s.id}` }])),
      ...t.moments.map((m) => ({ id: m.event, title: m.title, count: "history" as const, year: m.year, label: m.year < 0 ? `${-m.year} BCE` : `${m.year} CE`, href: `/events/${m.event}` })),
    ],
    writings: [...told, ...t.works].sort((a, b) => a.from - b.from).map(({ title, voice, from, to, when, guess, text, cites }) => ({ title, voice, from, to: Math.min(to, thisYear), when, guess, text, cites })),
    lines: t.lines, seam: t.seam, stories, sources,
  };
}
