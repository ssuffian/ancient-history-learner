import { partOf } from "./part";
import type { KnowledgeBase } from "../content";
import type { LintIssue } from "../linter";
import { citeKey, type Cite } from "./cite";
import { VOICES, type Torah } from "./schema";

const WHOLE_WORK_OK = new Set(["scholarly-work", "archaeological-report", "inscription"]);

/** Every citation in the layer, with the name of the entry that carries it. */
function* citations(t: Torah): Generator<{ owner: string; cites: Cite[] }> {
  for (const p of t.people) yield { owner: `person "${p.id}"`, cites: p.cites };
  for (const p of t.places) yield { owner: `place "${p.id}"`, cites: p.cites };
  for (const v of t.tellers) yield { owner: `teller "${v.voice}"`, cites: v.cites };
  if (t.authors) {
    const { writers, name, clues, examples, views } = t.authors;
    for (const w of writers) yield { owner: `writer "${w.id}"`, cites: w.cites };
    for (const n of name) yield { owner: "authors (the name of God)", cites: n.cites };
    for (const x of [...clues, ...examples, ...views]) yield { owner: `authors "${x.title}"`, cites: x.cites };
  }
  for (const c of t.cycles ?? []) yield { owner: `cycle "${c.title}"`, cites: c.cites };
  for (const c of t.customs ?? []) {
    for (const x of c.rows) for (const f of ["jewish", "christian", "islamic"] as const) yield { owner: `custom "${c.id}" (${x.ask}, ${f})`, cites: x[f].cites };
    for (const x of [...c.shared, ...c.steps, ...c.differ, ...c.why]) yield { owner: `custom "${c.id}" (${x.title})`, cites: x.cites };
  }
  for (const g of [...(t.branches?.groups ?? []).map((g) => ({ title: g.name, cites: g.cites })), ...(t.branches?.others ?? [])]) yield { owner: `branch "${g.title}"`, cites: g.cites };
  if (t.josephus) for (const x of Object.values(t.josephus).flat()) yield { owner: `josephus "${x.title}"`, cites: x.cites };
  for (const n of t.names) {
    yield { owner: `name "${n.id}"`, cites: n.torah.cites };
    if (n.scholars) yield { owner: `name "${n.id}" (scholars)`, cites: n.scholars.cites };
    for (const f of n.forms) yield { owner: `name "${n.id}" (${f.voice})`, cites: f.cites };
  }
  for (const n of t.neighbors) for (const s of n.says) yield { owner: `neighbor "${n.id}" (${s.title})`, cites: s.cites };
  for (const w of t.works) yield { owner: `work "${w.id}"`, cites: w.cites };
  for (const q of t.questions) for (const p of [...q.steps, ...q.positions]) yield { owner: `question "${q.id}" (${p.title})`, cites: p.cites };
  for (const h of t.holidays) {
    for (const x of [...h.story, ...h.changed, ...h.around]) yield { owner: `holiday "${h.id}" (${x.title})`, cites: x.cites };
    for (const x of h.disputed) yield { owner: `holiday "${h.id}" (${x.claim})`, cites: x.cites };
    for (const x of h.asks) yield { owner: `holiday "${h.id}" (${x.q})`, cites: x.cites };
  }
  for (const p of t.portions) {
    for (const x of p.parts) yield { owner: `reading "${p.id}" (${x.title})`, cites: x.cites };
    yield { owner: `reading "${p.id}" (question)`, cites: p.ask.cites };
  }
  if (t.timeline) {
    const { seam, dates, people, gaps } = t.timeline;
    yield { owner: "timeline seam", cites: seam.cites };
    for (const [kind, list] of [["dates", dates], ["person", people], ["gap", gaps]] as const)
      for (const x of list) yield { owner: `timeline ${kind} "${x.id}"`, cites: x.cites };
  }
  for (const b of t.books ?? []) yield { owner: `book "${b.id}"`, cites: b.cites };
  for (const c of t.cards ?? []) {
    yield { owner: `card "${c.term}"`, cites: c.cites };
    if (c.when?.set.cites.length) yield { owner: `card "${c.term}" (date)`, cites: c.when.set.cites };
  }
  for (const f of [...(t.followers ?? []), ...(t.rabbis ?? []), ...(t.companions ?? [])]) yield { owner: `follower "${f.id}"`, cites: f.cites };
  for (const x of t.traditions ?? []) yield { owner: `tradition "${x.name}"`, cites: x.cites };
  for (const x of t.map?.territories ?? []) yield { owner: `map "${x.id}"`, cites: x.cites };
  for (const x of t.peoples ?? []) for (const p of x.parts) yield { owner: `people "${x.id}" (${p.title})`, cites: p.cites };
  for (const s of t.stories) {
    if (s.status !== "ready") continue;
    const at = `story "${s.id}"`;
    yield { owner: `${at} (Torah's count)`, cites: s.torahTime.cites };
    yield { owner: `${at} (history)`, cites: s.history.cites };
    for (const w of s.history.windows) yield { owner: `${at} (${w.label})`, cites: w.cites };
    for (const w of [...(s.written?.settings ?? []), ...(s.written?.clues ?? [])]) yield { owner: `${at} (written, ${w.title})`, cites: w.cites };
    for (const x of [...s.timeline.set, ...s.timeline.written, ...s.cast.flatMap((m) => m.entries)]) yield { owner: `${at} (timeline, ${x.title})`, cites: x.cites };
    for (const m of s.meanwhile) yield { owner: `${at} (meanwhile ${m.who})`, cites: m.cites };
    for (const c of s.scenes) {
      yield { owner: `${at} (${c.title})`, cites: c.cites };
      for (const a of c.accounts) yield { owner: `${at} (${a.title})`, cites: [...a.cites, ...(a.more?.cites ?? [])] };
      // "It does not say" needs no source.
      for (const b of c.brief) if (b.cites.length > 0) yield { owner: `${at} (${c.title}, ${b.teller})`, cites: b.cites };
    }
    if (s.strands) {
      for (const r of s.strands.rows) for (const c of r.cells) yield { owner: `${at} (two accounts, ${r.label})`, cites: c.cites };
      yield { owner: `${at} (two accounts, caution)`, cites: s.strands.caution.cites };
      yield { owner: `${at} (two accounts, text)`, cites: s.strands.text };
    }
    if (s.family) for (const g of [s.family, ...s.family.gods]) yield { owner: `${at} (family of gods)`, cites: g.cites };
    for (const r of s.compare?.rows ?? []) for (const c of r.cells) yield { owner: `${at} (compare ${r.label})`, cites: c.cites };
    for (const p of s.fuller?.parts ?? []) yield { owner: `${at} (${p.title})`, cites: p.cites };
    for (const v of s.fuller?.versions ?? []) yield { owner: `${at} (${v.name})`, cites: v.cites };
    for (const d of s.debates) for (const x of d.sides) yield { owner: `${at} (${x.title})`, cites: x.cites };
    for (const r of s.retellings) yield { owner: `${at} (${r.voice})`, cites: r.cites };
  }
}

/** Every cited passage, written as it is in the content: "source|passage". */
export function citedPassages(t: Torah): Set<string> {
  return new Set([...citations(t)].flatMap((c) => c.cites.map(citeKey)));
}

export function citedSources(t: Torah): Set<string> {
  return new Set([...citations(t)].flatMap((c) => c.cites.map((x) => x.sourceId)));
}

export function lintTorah(t: Torah, kb: KnowledgeBase): LintIssue[] {
  const issues: LintIssue[] = [];
  const err = (message: string) => issues.push({ level: "error", entity: "torah", message });
  const need = (set: Set<string> | Map<string, unknown>, id: string | undefined, what: string) => {
    if (id && !set.has(id)) err(`${what} "${id}" not found`);
  };

  const portions = new Set(t.portions.map((p) => p.id));
  const holidays = new Set(t.holidays.map((h) => h.id));
  for (const w of t.calendar.weeks) for (const id of w.portions) need(portions, id, `calendar ${w.date} portion`);
  for (const h of [...t.calendar.holidays, ...t.calendar.others]) need(holidays, h.holiday, `calendar ${h.start} holiday`);
  for (const h of t.holidays) {
    for (const id of h.portions) need(portions, id, `holiday "${h.id}" portion`);
    for (const id of h.stories) if (!t.stories.some((s) => s.id === id)) need(kb.stories, id, `holiday "${h.id}" story`);
    for (const id of h.tells) if (!t.stories.some((s) => s.id === id) && !t.cards?.some((c) => c.term === id)) err(`holiday "${h.id}" tells "${id}", which is no story or card`);
    h.changed.forEach((x, i) => { if (x.to < x.from || (i > 0 && x.from < h.changed[i - 1].from)) err(`holiday "${h.id}": "${x.title}" is out of order`); });
    for (const id of h.questions) need(new Set(t.questions.map((q) => q.id)), id, `holiday "${h.id}" question`);
  }

  for (const { owner, cites } of citations(t)) {
    if (cites.length === 0) err(`${owner} has no citation`);
    for (const c of cites) {
      const source = kb.sources.get(c.sourceId);
      if (!source) err(`${owner}: source "${c.sourceId}" not registered`);
      else if (!c.locus && !WHOLE_WORK_OK.has(source.type)) err(`${owner} cites "${c.sourceId}" without a passage`);
    }
  }

  const unique = (kind: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) err(`duplicate ${kind} "${id}"`);
      seen.add(id);
    }
    return seen;
  };
  const people = new Map(t.people.map((p) => [p.id, p]));
  unique("person", t.people.map((p) => p.id));
  const places = unique("place", t.places.map((p) => p.id));
  const stories = unique("story", t.stories.map((s) => s.id));
  const works = unique("work", t.works.map((w) => w.id));
  for (const w of t.works) if (w.neighbor && !t.neighbors.some((n) => n.id === w.neighbor)) err(`work "${w.id}" neighbor "${w.neighbor}" not found`);
  unique("podcast", t.podcasts.map((p) => p.url));
  for (const p of t.podcasts) {
    for (const id of p.portions) need(portions, id, `podcast "${p.title}" portion`);
    for (const id of p.holidays) need(holidays, id, `podcast "${p.title}" holiday`);
    for (const id of p.stories) need(stories, id, `podcast "${p.title}" story`);
    if (p.portions.length + p.holidays.length + p.stories.length === 0) err(`podcast "${p.title}" is not tied to anything`);
  }
  const cards = new Set((t.cards ?? []).map((c) => c.term));
  const books = unique("book", (t.books ?? []).map((b) => b.id));
  // Two cards may not answer to the same words, or a search could not choose.
  unique("card or tradition phrase", [...(t.cards ?? []).map((c) => [c.term, ...c.also]), ...(t.traditions ?? []).map((x) => x.also)].flatMap((l) => [...new Set(l.map((x) => x.toLowerCase()))]));
  for (const c of t.cards ?? []) {
    for (const id of [...c.stories, ...(c.tells ? [c.tells] : [])]) need(stories, id, `card "${c.term}" story`);
    for (const id of c.questions) need(new Set(t.questions.map((q) => q.id)), id, `card "${c.term}" question`);
    if (c.when) {
      need(books, c.when.wrote, `card "${c.term}" book`);
      if (!["beginnings", "family", "egypt", "wilderness", "after"].includes(c.when.group)) need(new Set(t.later.map((p) => p.period)), c.when.group, `card "${c.term}" period`);
    }
  }
  for (const x of t.traditions ?? []) {
    if (!cards.has(x.story)) need(stories, x.story, `tradition "${x.name}" story`);
    need(holidays, x.holiday, `tradition "${x.name}" holiday`);
  }
  unique("glossary word", t.glossary.flatMap((g) => g.match ?? [g.term]));
  unique("name", t.names.map((n) => n.id));
  unique("neighbor", t.neighbors.map((n) => n.id));
  unique("question", t.questions.map((q) => q.id));

  for (const p of t.people) {
    for (const side of ["father", "mother"] as const) {
      const id = p[side];
      if (!id) continue;
      const parent = people.get(id);
      if (!parent) err(`person "${p.id}" ${side} "${id}" not found`);
      else {
        if (parent.gender !== (side === "father" ? "m" : "f")) err(`person "${p.id}" ${side} "${id}" has the wrong gender`);
        if (p.born !== undefined && parent.born !== undefined && p.born <= parent.born)
          err(`"${p.id}" is born before parent "${id}"`);
      }
    }
    for (const id of p.partners) {
      const other = people.get(id);
      if (!other) err(`person "${p.id}" partner "${id}" not found`);
      else if (!other.partners.includes(p.id)) err(`"${p.id}" lists partner "${id}" but not the reverse`);
    }
    if (p.born !== undefined && !p.basis) err(`person "${p.id}" has a birth year but no basis`);
  }

  if (t.timeline) {
    const { clues, dates, main, lines, people: later, gaps, moments } = t.timeline;
    const all = new Map<string, { gender: "m" | "f"; partners: string[] }>([...t.people, ...later].map((p) => [p.id, p]));
    unique("person on the timeline", [...t.people, ...later].map((p) => p.id));
    for (const id of [...clues, ...dates].map((x) => x.id)) need(people as Map<string, unknown>, id, "timeline person");
    for (const c of clues) need(all, c.with ?? c.before ?? c.after, `timeline clue "${c.id}"`);
    for (const id of [...main, ...[...lines, ...gaps].flatMap((x) => [x.from, x.to])]) need(all, id, "timeline person");
    for (const m of moments) need(kb.entities, m.event, "timeline event");
    for (const p of later) {
      for (const side of ["father", "mother"] as const) {
        need(all, p[side], `timeline "${p.id}" ${side}`);
        if (p[side] && all.get(p[side])?.gender === (side === "father" ? "f" : "m")) err(`timeline "${p.id}" ${side} "${p[side]}" has the wrong gender`);
      }
      for (const id of p.partners) if (!all.get(id)?.partners.includes(p.id)) err(`timeline "${p.id}" lists partner "${id}" but not the reverse`);
      if (p.from !== undefined && p.to !== undefined && p.from >= p.to) err(`timeline "${p.id}" ends before it starts`);
    }
  }

  for (const list of [t.followers, t.rabbis, t.companions]) {
    if (!list) continue;
    unique("follower", list.map((f) => f.id));
    const above = new Set<string>();
    for (const f of list) {
      // Everyone comes after the person they hang from, so the tree has no loops.
      if (f.from && !above.has(f.from)) err(`follower "${f.id}" comes before "${f.from}", or that person is missing`);
      if (list === t.followers && (f.from === "jesus") !== Boolean(f.group)) err(`follower "${f.id}" needs a group only when it hangs from Jesus`);
      above.add(f.id);
      for (const s of f.see) if (!t.cards?.some((c) => c.term === s)) err(`follower "${f.id}" points to a missing card "${s}"`);
      for (const h of f.holidays) if (!t.holidays.some((x) => x.id === h)) err(`follower "${f.id}" points to a missing holiday "${h}"`);
    }
  }

  if (t.writings) {
    unique("writing", t.writings.map((w) => w.id));
    // One source in two columns would count the same words twice.
    unique("source of a writing", t.writings.flatMap((w) => w.sources));
    for (const w of t.writings) for (const id of w.sources) need(kb.sources, id, `writing "${w.id}" source`);
    if (t.writings.some((w, i, all) => i > 0 && w.from < all[i - 1].from)) err("writings.yaml is not in order of time");
  }

  if (t.map) {
    const told = new Map([...kb.stories.keys(), ...t.stories.map((s) => s.id)].map((id) => [id, true]));
    unique("map territory", t.map.territories.map((x) => x.id));
    for (const x of t.map.territories) {
      need(kb.entities, x.people, `map "${x.id}"`);
      for (const s of x.stories) need(told, s, `map "${x.id}" story`);
      for (const d of x.drawn ?? []) if (d.from >= d.to) err(`map "${x.id}" ends before it starts`);
    }
    const about = unique("explainer", (t.peoples ?? []).map((p) => p.id));
    for (const x of t.map.territories) if (!about.has(x.id)) err(`map "${x.id}" has no explainer in peoples.yaml`);
    for (const p of t.peoples ?? []) {
      need(new Set(t.map.territories.map((x) => x.id)), p.id, "explainer for map");
      need(new Set(t.neighbors.map((n) => n.id)), p.neighbor, `explainer "${p.id}" neighbor`);
    }
    for (const m of t.map.moments) need(told, m.story, `map moment "${m.title}" story`);
  }

  const orders = new Set<number>();
  for (const s of t.stories) {
    if (orders.has(s.order)) err(`duplicate story order ${s.order}`);
    orders.add(s.order);
    if (s.status !== "ready") continue;
    for (const w of s.who) need(people as Map<string, unknown>, w.person, `story "${s.id}" person`);
    for (const id of [...s.places, ...s.scenes.flatMap((c) => [c.place, ...c.accounts.map((a) => a.place)])]) need(places, id, `story "${s.id}" place`);
    need(kb.stories, s.essay, `story "${s.id}" essay`);
    for (const w of [...s.cast, ...s.cast.flatMap((m) => m.entries), ...s.timeline.set, ...s.timeline.written, ...s.scenes.flatMap((c) => c.accounts)].flatMap((x) => x.works)) need(works, w, `story "${s.id}" work`);
    if (s.cast.length > 0) for (const c of s.scenes) {
      // Everyone in the cast is heard at every step, in the same order.
      const heard = c.accounts.map((a) => s.cast.findIndex((m) => m.id === a.teller && m.voice === a.voice));
      if (heard.some((x, i) => x < 0 || x < (heard[i - 1] ?? 0))) err(`story "${s.id}" (${c.title}) has a teller outside the cast or out of order`);
      for (const m of s.cast) {
        const times = Number(c.accounts.some((a) => a.teller === m.id)) + c.brief.filter((b) => b.teller === m.id).length;
        if (times !== 1) err(`story "${s.id}" (${c.title}) should hear "${m.id}" once, in full or in brief`);
      }
    }
    if (s.fuller && !s.cast.some((m) => m.id === s.fuller!.teller && m.voice === s.fuller!.voice)) err(`story "${s.id}" tells "${s.fuller.title}" in full for a teller outside the cast`);
    for (const x of [...s.retellings, ...(s.compare?.texts ?? []), ...(s.fuller ? [s.fuller] : [])])
      if (x.voice === "neighbors" && !x.from) err(`story "${s.id}" does not say which neighbor`);
    for (const r of s.compare?.rows ?? [])
      if (r.cells.length !== s.compare!.texts.length) err(`story "${s.id}" compares "${r.label}" with ${r.cells.length} cells for ${s.compare!.texts.length} texts`);
    unique(`${s.id} retelling`, s.retellings.map((r) => r.voice));
  }
  if (t.later.length > 0) {
    // Every story outside the Torah's own has one place on the line.
    const later = unique("later story", t.later.flatMap((p) => p.stories));
    unique("period", t.later.map((p) => p.period));
    for (const p of t.later) {
      need(kb.eras, p.period, "period");
      for (const s of p.stories) if (!stories.has(s)) need(kb.stories, s, `period "${p.period}" story`);
      for (const x of p.places) need(kb.entities, x, `period "${p.period}" place`);
    }
    for (const s of t.stories) if (s.group === "later" && !later.has(s.id)) err(`story "${s.id}" is missing from later.yaml`);
    for (const id of kb.stories.keys())
      if (!stories.has(id) && !later.has(id)) err(`story "${id}" is missing from later.yaml`);
  }
  for (const n of t.names) need(people as Map<string, unknown>, n.person, `name "${n.id}" person`);
  for (const n of t.neighbors) {
    need(people as Map<string, unknown>, n.ancestor, `neighbor "${n.id}" ancestor`);
    need(kb.entities, n.entity, `neighbor "${n.id}" entity`);
    for (const s of n.stories) need(stories, s, `neighbor "${n.id}" story`);
  }
  for (const s of t.stories) if (s.status === "ready") need(new Set(t.questions.map((q) => q.id)), s.partOf?.question, `story "${s.id}" bigger question`);
  for (const c of t.customs ?? []) {
    for (const s of c.steps) if (s.more && !partOf(t.stories, s.more)) err(`custom "${c.id}" step "${s.title}" leads to a part that "${s.more.story}" does not have`);
    for (const x of c.cards) if (!t.cards?.some((k) => k.term === x) && !t.glossary.some((w) => w.term === x) && !t.traditions?.some((k) => k.name === x)) err(`custom "${c.id}" names a card that does not exist: ${x}`);
  }
  for (const g of t.branches?.groups ?? []) need(new Set(t.branches!.groups.map((x) => x.id)), g.parent, `branch "${g.id}" parent`);
  for (const q of t.questions) {
    need(kb.stories, q.essay, `question "${q.id}" essay`);
    for (const s of q.stories) need(stories, s, `question "${q.id}" story`);
    if (q.longer) {
      need(stories, q.longer.story, `question "${q.id}" longer story`);
      if (q.longer.debate && !partOf(t.stories, q.longer)) err(`question "${q.id}" leads to a debate that "${q.longer.story}" does not have`);
      if (q.longer.debate && q.longer.debate !== q.question) err(`question "${q.id}" and its long version ask it in different words`);
    }
    for (const { title, more } of q.steps)
      if (more && !partOf(t.stories, more)) err(`question "${q.id}" step "${title}" leads to a part that "${more.story}" does not have`);
    for (const r of q.related) need(new Set(t.questions.map((x) => x.id)), r, `question "${q.id}" related`);
    for (const p of q.positions) if (p.voice === "neighbors" && !p.from) err(`question "${q.id}" does not say which neighbor`);
  }
  for (const p of t.places)
    if ((p.lat === undefined || p.lng === undefined) && p.candidates.length === 0)
      err(`place "${p.id}" has neither a location nor candidates`);
  if (t.tellers.length > 0)
    for (const v of VOICES) if (!t.tellers.some((x) => x.voice === v)) err(`teller "${v}" is missing`);

  return issues;
}
