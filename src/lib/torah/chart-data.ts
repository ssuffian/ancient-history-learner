import { buildChart, type Chart, type Spot } from "./chart";
import { torahPageData } from "./page-data";
import type { Gap, Timeline } from "./schema";
import { treeData } from "./tree-data";
import type { SourceNames } from "@/components/torah/Cites";

export interface Stretch extends Spot { title: string; to: number; href?: string }
export interface Moment extends Spot { id: string; title: string; label: string; href: string }
export interface ChartData {
  chart: Chart;
  stretches: Stretch[];
  moments: Moment[];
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
  return {
    chart: buildChart(torah.people, t, pages, thisYear),
    stretches: [...own, ...eras].sort((a, b) => (a.count === b.count ? a.year - b.year : a.count === "text" ? -1 : 1)),
    moments: [
      ...ready.flatMap((s) => (s.torahTime.year === undefined ? [] : [{ id: s.id, title: s.title, count: "text" as const, year: s.torahTime.year, label: s.torahTime.label, href: `/stories/${s.id}` }])),
      ...t.moments.map((m) => ({ id: m.event, title: m.title, count: "history" as const, year: m.year, label: m.year < 0 ? `${-m.year} BCE` : `${m.year} CE`, href: `/events/${m.event}` })),
    ],
    lines: t.lines, seam: t.seam, stories, sources,
  };
}
