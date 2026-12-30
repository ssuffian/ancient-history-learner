import type { KnowledgeBase } from "../content";
import type { Graph } from "../graph";
import { formatYear } from "../format";
import { inTorah } from "./book";
import { buildProjections } from "../projections/build";
import type { EntityRef } from "../projections/types";
import type { Torah, TorahPlace, TorahStory } from "./schema";

export interface LineStop { id: string; order: number; title: string; line: string; reference?: string; ready: boolean }
export interface LineGroup { id: string; label: string; note?: string; /** Who was in charge. */ led?: string; stories: LineStop[] }

/** `later` stories are listed under their period, in later.yaml. `after` stories come last, by their `order`. */
const TORAH_GROUPS: Record<Exclude<TorahStory["group"], "later" | "after">, string> = {
  beginnings: "Beginnings", family: "The family", egypt: "Out of Egypt", wilderness: "The wilderness",
};

export const years = (from: number, to: number) =>
  from === to ? formatYear(from) : from < 0 && to < 0 ? `${-from}–${-to} BCE` : `${formatYear(from)} – ${formatYear(to)}`;

/** Every story in reading order: the Torah's own, then Joshua to 70 CE, then what came after the Bible. */
export function storyLine(torah: Torah, kb: KnowledgeBase): LineGroup[] {
  const own = (Object.keys(TORAH_GROUPS) as (keyof typeof TORAH_GROUPS)[]).map((g) => ({
    id: g,
    label: TORAH_GROUPS[g],
    stories: torah.stories.filter((s) => s.group === g).map((s) => ({
      id: s.id, order: s.order, title: s.title, line: s.line, reference: s.reference, ready: s.status === "ready",
    })),
  }));
  let order = torah.stories.filter(inTorah).length;
  const later = torah.later.map(({ period, led, stories }) => {
    const { era } = kb.eras.get(period)!;
    return {
      id: period,
      label: era.title,
      note: years(era.from, era.to),
      led,
      stories: stories.map((id) => {
        const told = torah.stories.find((s) => s.id === id);
        if (told) return { id, order: ++order, title: told.title, line: told.line, reference: told.reference, ready: true };
        const { story } = kb.stories.get(id)!;
        return { id, order: ++order, title: story.title, line: story.hook, ready: true };
      }),
    };
  });
  const after = torah.stories.filter((s) => s.group === "after").map((s) => ({
    id: s.id, order: ++order, title: s.title, line: s.line, reference: s.reference, ready: s.status === "ready",
  }));
  return [...own, ...later, ...(after.length > 0 ? [{ id: "after", label: "After the Bible", stories: after }] : [])];
}

export interface PeriodEvent {
  id: string; name: string; from: number; to: number; certainty: string;
  who: string; place?: { id: string; name: string };
  /** The same event as another chronology dates it. */
  others: { label: string; from: number; to: number }[];
}
export interface Period {
  id: string; title: string; hook: string; body: string; from: number; to: number; dating: string;
  others: PeriodEvent["others"];
  disputes: { id: string; label: string; description: string }[];
  places: TorahPlace[]; events: PeriodEvent[]; people: EntityRef[]; peoples: EntityRef[];
  stories: { id: string; title: string }[];
  prev?: { id: string; title: string }; next?: { id: string; title: string };
}

/** Everything known about one period, for When & where. */
export function periodData(torah: Torah, kb: KnowledgeBase, graph: Graph, id: string): Period | undefined {
  const all = buildProjections(kb, graph);
  const era = Object.hasOwn(all.eras, id) ? all.eras[id] : undefined;
  if (!era) return undefined;

  const alternates = (by?: Record<string, { from: number; to: number }>) =>
    Object.entries(by ?? {}).map(([fw, r]) => ({ label: kb.frameworks.get(fw)!.label, ...r }));
  const ranked = (list: EntityRef[]) =>
    [...list].sort((a, b) => graph.importanceOf(b.id) - graph.importanceOf(a.id) || a.name.localeCompare(b.name));

  const members = new Set(era.events.map((e) => e.id));
  const events = all.timeline.events.filter((e) => members.has(e.id)).sort((a, b) => a.from - b.from || a.to - b.to);
  const frameworks = new Set([...Object.keys(era.byFramework ?? {}), ...events.flatMap((e) => Object.keys(e.byFramework ?? {}))]);
  const extra = torah.later.find((p) => p.period === id)?.places ?? [];
  const placeIds = new Set([...era.cast.places.map((p) => p.id), ...extra]);

  return {
    id, title: era.title, hook: era.hook, body: era.body, from: era.from, to: era.to, dating: era.dating,
    others: alternates(era.byFramework),
    disputes: [...kb.frameworks.values()].filter((f) => frameworks.has(f.id)),
    places: all.map.places.filter((p) => placeIds.has(p.id)).map((p) => {
      const where = p.modernIdentification?.statement ?? "";
      return {
        id: p.id, name: p.name, lat: p.lat, lng: p.lng, voice: "torah", cites: [],
        note: [graph.get(p.id)!.entity.summary, where].filter(Boolean).join(" "),
        candidates: p.debated ? [{ name: p.name, lat: p.lat, lng: p.lng, note: where }] : [],
      };
    }),
    events: events.map((e) => ({
      id: e.id, name: e.name, from: e.from, to: e.to, certainty: e.certainty,
      who: all.timeline.lanes.find((l) => l.id === e.laneId)?.name ?? "",
      place: e.placeId && e.placeName ? { id: e.placeId, name: e.placeName } : undefined,
      others: alternates(e.byFramework),
    })),
    people: ranked(era.cast.people),
    peoples: ranked(era.cast.peoples),
    stories: era.stories.map(({ id: s, title }) => ({ id: s, title })),
    prev: era.prev, next: era.next,
  };
}
