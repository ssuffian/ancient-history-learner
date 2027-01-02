import { debateId } from "@/lib/torah/part";
import { once } from "../once";
import type { KnowledgeBase } from "../content";
import type { Graph } from "../graph";
import { getGraph, getKB } from "../kb";
import { citeHref, citeKey, citeLabel, type Cite } from "../torah/cite";
import { loadTorah } from "../torah/load";
import type { ReadyStory, PeopleMore, Torah } from "../torah/schema";
import { plain } from "./match";
import type { Entry, FindCite, FindLink, SceneText } from "./types";

const ROUTE: Record<string, [route: string, kind: string]> = {
  person: ["people", "Person"], people: ["peoples", "People"], place: ["places", "Place"], event: ["events", "Event"], deity: ["deities", "God"],
};
const CARD_KIND = { story: "Story", saying: "Saying", person: "Person", being: "Legend", idea: "Idea" } as const;
export const searchLink = (term: string) => `/search?q=${encodeURIComponent(term)}`;

export const readyStories = (torah: Torah) => torah.stories.filter((s): s is ReadyStory => s.status === "ready");
/** Every explained question on the site, with where it is answered. */
export function questionList(torah: Torah) {
  return {
    full: torah.questions.map((q) => ({ q: q.question, text: q.short, href: `/questions/${q.id}`, about: "" })),
    // A debate that is the long version of a full question is reached from there.
    stories: readyStories(torah).flatMap((s) => s.debates.flatMap((d, i) => torah.questions.some((q) => q.longer?.story === s.id && q.longer.debate === d.question) ? [] : [{ q: d.question, text: d.short, href: `/stories/${s.id}#${debateId(i)}`, about: s.title }])),
    table: [
      ...torah.holidays.flatMap((h) => h.asks.map((a) => ({ q: a.q, text: a.text, href: `/holidays/${h.id}#ask`, about: h.name }))),
      ...torah.portions.map((p) => ({ q: p.ask.q, text: p.ask.text, href: `/calendar/${p.id}#ask`, about: p.name })),
    ],
  };
}

/** The words of a story, step by step. */
export function buildScenes(torah: Torah): SceneText[] {
  return readyStories(torah).flatMap((s) => s.scenes.map((c, i) => ({
    story: s.title, title: c.title, href: `/stories/${s.id}#step-${i + 1}`,
    text: [c.text, ...c.accounts.flatMap((a) => [a.text, a.matters ?? "", ...(a.more?.telling ?? [])]), ...c.brief.map((b) => b.text)].filter(Boolean).join(" "),
  })));
}

/** How sure we are that a text answers "what is this?". A card is written for it; a tagline is not. */
const RANK = { note: 1, tagline: 2, word: 3, card: 4 } as const;

/** Everything the site can explain, one entry for each name. */
export function buildEntries(torah: Torah, kb: KnowledgeBase, graph: Graph): Entry[] {
  const cite = (c: Cite): FindCite => ({ cite: citeKey(c), label: citeLabel(c.sourceId, c.locus, kb.sources.get(c.sourceId)?.reference), href: citeHref(c.sourceId, c.locus) });
  const out: Entry[] = [];
  const things = new Map<string, Entry>();
  const ranks = new Map<Entry, number>();
  /** The exact forms to look for in the stories, capitals and all. */
  const forms = new Map<Entry, Set<string>>();

  type Part = Omit<Partial<Entry>, "cites" | "more"> & { kind: string; name: string; rank?: number; cites?: Cite[]; link?: FindLink; match?: string[] };
  function add(p: Part, alone = false): Entry {
    const keys = [p.name, ...(p.match ?? [])].map(plain);
    let e = alone ? undefined : keys.map((k) => things.get(k)).find(Boolean);
    if (!e) {
      e = { id: `${p.kind}-${p.name}`, kind: p.kind, name: p.name, also: [], weight: 0 };
      out.push(e);
      if (!alone) for (const k of keys) if (!things.has(k)) things.set(k, e);
    }
    const rank = p.rank ?? RANK.tagline;
    if (p.text && rank > (ranks.get(e) ?? 0)) {
      e.text = p.text;
      e.cites = p.cites?.map(cite);
      ranks.set(e, rank);
    }
    const names = new Set([e.name, ...e.also].map(plain));
    for (const a of [p.name, ...(p.match ?? []), ...(p.also ?? [])]) if (!names.has(plain(a))) { names.add(plain(a)); e.also.push(a); }
    if (!alone) forms.set(e, new Set([...(forms.get(e) ?? []), p.name, ...(p.match ?? [])]));
    e.hebrew ??= p.hebrew;
    e.href ??= p.href;
    if (p.link && p.link.href !== e.href && !e.more?.some((m) => m.href === p.link!.href)) (e.more ??= []).push(p.link);
    if (p.stories) for (const s of p.stories) if (!e.stories?.some((x) => x.href === s.href)) (e.stories ??= []).push(s);
    e.weight = Math.max(e.weight, p.weight ?? 0);
    return e;
  }

  const title = new Map(readyStories(torah).map((s) => [s.id, { label: s.title, href: `/stories/${s.id}` }]));
  const storyLinks = (ids: string[]) => ids.flatMap((id) => title.get(id) ?? []);

  for (const { entity: e } of kb.entities.values()) {
    const [route, kind] = ROUTE[e.type] ?? [e.type, e.type];
    add({ kind, name: e.name, also: e.aka, text: e.tagline ?? e.summary, href: `/${route}/${e.id}`, weight: Math.min(60, graph.importanceOf(e.id) / 8) }, e.type === "event");
  }
  for (const p of torah.people) add({ kind: "Person", name: p.name, text: p.note, rank: RANK.note, cites: p.cites, link: { label: "In the family tree", href: `/tree/${p.id}` }, weight: 12 });
  for (const p of torah.timeline?.people ?? []) add({ kind: "Person", name: p.name, text: p.note, rank: RANK.note, cites: p.cites, link: { label: "On the timeline", href: `/timeline#${p.id}` }, weight: 10 });
  for (const w of torah.glossary) add({ kind: "Word", name: w.term, match: w.match, text: w.text, rank: RANK.word, hebrew: w.hebrew, weight: 20 });
  for (const h of torah.holidays) add({ kind: "Holiday", name: h.name, match: h.also, also: [h.means], text: `${h.line} ${h.rests} When: ${h.when}.`, rank: RANK.card, cites: h.story[0].cites, hebrew: h.hebrew, href: `/holidays/${h.id}`, stories: storyLinks([...h.tells, ...h.stories]), weight: 52 });
  const cards = new Map((torah.cards ?? []).map((c) => [c.term, c]));
  for (const c of cards.values()) add({ kind: CARD_KIND[c.kind], name: c.term, also: c.also, text: c.text, rank: RANK.card, cites: c.cites, stories: storyLinks(c.stories), link: c.when && { label: "On the story timeline", href: `/timeline/stories#${c.id}` }, weight: 50 })
    .more = [...(things.get(plain(c.term))!.more ?? []), ...c.questions.map((id) => ({ label: torah.questions.find((q) => q.id === id)!.question, href: `/questions/${id}` }))];
  for (const c of torah.customs ?? []) {
    add({ kind: "Rules and customs", name: c.title, also: c.also, text: c.short, rank: RANK.card, cites: c.steps[0].cites, href: `/customs/${c.id}`, weight: 48 }, true);
  }
  for (const g of torah.branches?.groups ?? []) add({ kind: "Branch", name: g.name, match: g.short ? [g.short] : [], text: g.split, rank: RANK.note, cites: g.cites, link: { label: "On the chart of branches", href: `/branches#${g.id}` }, weight: 30 });
  for (const t of torah.traditions ?? []) {
    const card = cards.get(t.story);
    const e = add({ kind: "Tradition", name: t.name, also: t.also, text: `${t.text} When: ${t.when}.`, rank: RANK.card, cites: t.cites, stories: storyLinks([t.story]), link: card && { label: `The story: ${card.term}`, href: searchLink(card.term) }, weight: 46 });
    if (e.kind === "Word") e.kind = "Holiday";
  }
  for (const c of torah.customs ?? []) for (const k of c.cards) (things.get(plain(k))!.more ??= []).push({ label: `${c.title}: three religions compared`, href: `/customs/${c.id}` });
  for (const f of torah.rabbis ?? []) if (!["moses", "joshua"].includes(f.id)) add({ kind: "Person", name: f.title ?? f.name, match: [f.name, ...f.also], text: `${f.line} ${f.text}`, rank: RANK.word, cites: f.cites, link: { label: "The chain of the rabbis", href: `/rabbis#${f.id}` }, weight: 40 });
  for (const f of torah.companions ?? []) if (f.id !== "muhammad") add({ kind: "Person", name: f.title ?? f.name, match: [f.name, ...f.also], text: `${f.line} ${f.text}`, rank: RANK.word, cites: f.cites, link: { label: "Muhammad’s companions", href: `/companions#${f.id}` }, weight: 42 });
  for (const f of torah.followers ?? []) if (f.id !== "jesus") add({ kind: "Person", name: f.title ?? f.name, match: [f.name, ...f.also].filter((x) => x !== "James" && x !== "John"), text: `${f.line} ${f.text}`, rank: RANK.word, cites: f.cites, link: { label: "The followers of Jesus", href: `/followers#${f.id}` }, weight: 44 });
  for (const n of torah.names) add({ kind: "Name", name: n.name, text: n.torah.text, rank: RANK.note, hebrew: n.hebrew, cites: n.torah.cites, link: { label: "What the name means", href: `/names#${n.id}` }, weight: 14 });
  for (const n of torah.neighbors) add({ kind: "People", name: n.name, text: n.line, rank: RANK.note, link: { label: "Israel’s neighbors", href: `/neighbors#${n.id}` }, weight: 14 });
  for (const t of torah.map?.territories ?? []) add({ kind: t.kind === "people" ? "People" : "Kingdom", name: t.name, text: t.text, rank: RANK.note, cites: t.cites, link: { label: "Who they were, and where", href: `/places#about=${t.id}` }, weight: 13 });
  for (const p of torah.places) add({ kind: "Place", name: p.name, text: p.note, rank: RANK.note, cites: p.cites, weight: 8 });
  if (torah.authors) add({ kind: "Question", name: "Who wrote the Torah?", match: ["Documentary Hypothesis", "JEDP", "Wellhausen"], also: ["who wrote the bible", "authors of the Torah", "Moses wrote the Torah", "Yahwist", "Elohist", "Priestly source", "Deuteronomist"], text: "Jewish and Christian tradition says Moses. Most scholars think that several writers did, over hundreds of years. They call them J, E, D and P.", rank: RANK.card, cites: torah.authors.views[0].cites, href: "/authors", weight: 50 });
  if (torah.josephus) add({ kind: "Person", name: "Josephus", match: ["Flavius Josephus"], also: ["Yosef ben Matityahu", "Testimonium Flavianum"], text: "A Jewish priest who fought against Rome, surrendered, and wrote the history of the Jews in Rome. He lived from about 37 to 100 CE. Much of what we know about Judea in the time of Jesus comes only from him.", rank: RANK.card, cites: torah.josephus.life[0].cites, href: "/josephus", weight: 50 });
  for (const w of torah.works) add({ kind: "Ancient text", name: w.name, text: [`${w.who}. ${w.when}.`, w.about[0]].join(" "), rank: RANK.tagline, cites: w.cites, weight: 9 });

  // Stories, questions and readings keep their own entry, even when a name is shared.
  const told = new Set([...cards.values()].map((c) => c.tells));
  for (const s of torah.stories) {
    // A card with the story's own name answers for it, and opens it.
    if (s.status === "ready") add({ kind: "Story", name: s.title, text: s.line, href: `/stories/${s.id}`, weight: 70 }, !cards.has(s.title));
    else if (!told.has(s.id)) add({ kind: "Story", name: s.title, text: `${s.line} It is in ${s.reference}. We have not written this one yet.`, weight: 20 }, true);
  }
  for (const { era } of kb.eras.values()) add({ kind: "Period", name: era.title, text: era.hook, href: `/when-where/${era.id}`, weight: 11 }, true);
  for (const p of torah.portions) add({ kind: "Weekly reading", name: p.name, also: [p.means], text: p.line, hebrew: p.hebrew, href: `/calendar/${p.id}`, weight: 7 }, true);
  const asked = questionList(torah);
  for (const [list, weight] of [[asked.full, 25], [asked.stories, 16], [asked.table, 6]] as const)
    for (const q of list) add({ kind: q.about ? `Question · ${q.about}` : "Question", name: q.q, also: q.about ? [`${q.q} ${q.about}`] : [], text: q.text, href: q.href, weight }, true);

  const missing: string[] = [];
  for (const [name, also] of Object.entries(torah.also ?? {})) {
    const e = out.find((x) => x.kind === "Story" && x.name === name && x.href) ?? things.get(plain(name)) ?? out.find((x) => x.name === name);
    if (!e) { missing.push(name); continue; }
    for (const a of also) if (![e.name, ...e.also].some((x) => plain(x) === plain(a))) e.also.push(a);
  }

  if (missing.length > 0) throw new Error(`search-words.yaml: nothing on the site is called: ${missing.join(", ")}`);

  // Where each name comes up in the stories, and in the questions.
  const whole = new Map<string, string>();
  for (const s of buildScenes(torah)) { const id = s.href.slice(9, s.href.indexOf("#")); whole.set(id, `${whole.get(id) ?? ""} ${s.title}. ${s.text}`); }
  const questions = [...asked.full, ...asked.stories];
  for (const [e, names] of forms) {
    const list = [...names].filter((n) => n.length > 2 && /^\p{Lu}/u.test(n)).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (list.length === 0) continue;
    const re = new RegExp(`(?<![\\p{L}\\p{N}-])(?:${list.join("|")})(?![\\p{L}\\p{N}-])`, "gu");
    const seen = [...whole].map(([id, text]) => ({ id, n: text.match(re)?.length ?? 0 })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
    for (const l of storyLinks(seen.map((x) => x.id))) if ((e.stories?.length ?? 0) < 5 && !e.stories?.some((x) => x.href === l.href)) (e.stories ??= []).push(l);
    for (const q of questions) if (q.q.match(re) && (e.more?.length ?? 0) < 5) (e.more ??= []).push({ label: q.q, href: q.href });
  }
  return out;
}

export interface PeopleAbout {
  parts: PeopleMore["parts"];
  cards: { name: string; kind: string; text: string; href: string }[];
  neighbor?: string;
}
/** The explainers for the places map, each with the cards it points to. */
export function peoplesAbout(torah: Torah, entries: Entry[]): Record<string, PeopleAbout> {
  const known = new Map<string, Entry>();
  const usable = entries.filter((e) => e.text && !e.kind.startsWith("Question") && !["Weekly reading", "Period"].includes(e.kind));
  for (const e of usable) if (!known.has(plain(e.name))) known.set(plain(e.name), e);
  for (const e of usable) for (const a of e.also) if (!known.has(plain(a))) known.set(plain(a), e);
  const land = new Map((torah.map?.territories ?? []).map((t) => [t.id, plain(t.name)]));
  const missing: string[] = [];
  const all = Object.fromEntries((torah.peoples ?? []).map((p) => [p.id, {
    parts: p.parts, neighbor: p.neighbor,
    cards: p.see.flatMap((name) => {
      const e = known.get(plain(name));
      if (!e) { missing.push(`${p.id}: ${name}`); return []; }
      // The window is already about this one.
      if (plain(e.name) === land.get(p.id)) return [];
      return [{ name: e.name, kind: e.kind, text: e.text!, href: e.href ?? searchLink(e.name) }];
    }),
  }]));
  if (missing.length > 0) throw new Error(`peoples.yaml: no card is called: ${missing.join("; ")}`);
  return all;
}

export const getEntries = once(async () => buildEntries(await loadTorah(), await getKB(), await getGraph()));
