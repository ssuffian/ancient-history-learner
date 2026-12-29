import type { KnowledgeBase } from "./content";
import type { Graph } from "./graph";
import type { Torah } from "./torah/schema";
import { CONCEPTS, CONCEPT_KEYS, type ConceptTarget } from "./concepts";

/** The type tags a search hit can carry — entity types plus the two editorial
 *  packagings (stories, eras). */
export type SearchDocType =
  | "person"
  | "people"
  | "place"
  | "event"
  | "deity"
  | "story"
  | "era"
  | "question";

/** A single searchable record. Plain JSON — serialized into the client palette. */
export interface SearchDoc {
  id: string;
  href: string;
  name: string;
  aka: string[];
  type: SearchDocType;
  tagline?: string;
  importance: number;
}

/** Profile/route base for each entity type (directory names, mirrors EntityCard). */
const ENTITY_ROUTE: Record<string, string> = {
  person: "people",
  people: "peoples",
  place: "places",
  event: "events",
  deity: "deities",
};

/**
 * Flatten the knowledge base into a ranked-searchable index: every entity, plus
 * every story and era. Entity importance comes from {@link Graph.importanceOf};
 * stories are weighted by cast size and eras sit at the floor (they surface by
 * name match, not by ranking into the zero-state).
 */
export function buildSearchIndex(kb: KnowledgeBase, graph: Graph, torah?: Torah): SearchDoc[] {
  const docs: SearchDoc[] = [];

  for (const { entity } of kb.entities.values()) {
    const route = ENTITY_ROUTE[entity.type] ?? entity.type;
    docs.push({
      id: entity.id,
      href: `/${route}/${entity.id}`,
      name: entity.name,
      aka: entity.aka,
      type: entity.type,
      tagline: entity.tagline,
      importance: graph.importanceOf(entity.id),
    });
  }

  for (const { story } of kb.stories.values()) {
    docs.push({
      id: story.id,
      href: `/stories/${story.id}`,
      name: story.title,
      aka: [],
      type: "story",
      tagline: story.hook,
      importance: story.cast.length,
    });
  }

  for (const { era } of kb.eras.values()) {
    docs.push({
      id: era.id,
      href: `/when-where/${era.id}`,
      name: era.title,
      aka: [],
      type: "era",
      tagline: era.hook,
      importance: 0,
    });
  }

  if (torah) {
    const known = new Set(docs.map((d) => d.id));
    for (const p of torah.people)
      if (!known.has(p.id))
        docs.push({ id: p.id, href: `/tree/${p.id}`, name: p.name, aka: [], type: "person", tagline: p.note, importance: 1 });
    for (const p of torah.timeline?.people ?? [])
      if (!known.has(p.id))
        docs.push({ id: p.id, href: `/timeline#${p.id}`, name: p.name, aka: [], type: "person", tagline: p.note, importance: 1 });
    for (const s of torah.stories)
      if (s.status === "ready" && !kb.stories.has(s.id))
        docs.push({ id: s.id, href: `/stories/${s.id}`, name: s.title, aka: [], type: "story", tagline: s.line, importance: s.who.length });
    for (const p of [...torah.portions, ...torah.holidays])
      docs.push({ id: `reading-${p.id}`, href: `/calendar/${p.id}`, name: p.name, aka: [p.hebrew, p.means], type: "story", tagline: p.line, importance: 1 });
    for (const q of torah.questions)
      docs.push({ id: `question-${q.id}`, href: `/questions/${q.id}`, name: q.question, aka: [], type: "question", tagline: q.short, importance: 2 });
  }

  return docs;
}

/** Lowercase and strip diacritics so "Béor" matches "beor". */
function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// Match tiers, best first. Higher wins; ties fall through to importance.
const TIER_NAME_PREFIX = 4;
const TIER_WORD_PREFIX = 3;
const TIER_SUBSTRING = 2;
const TIER_AKA = 1;
const TIER_NONE = 0;

/** Best match tier of a single query against a doc's name + aka. */
function scoreDoc(doc: SearchDoc, q: string): number {
  const name = normalize(doc.name);
  if (name.startsWith(q)) return TIER_NAME_PREFIX;
  if (name.split(/\s+/).some((w) => w.startsWith(q))) return TIER_WORD_PREFIX;
  if (name.includes(q)) return TIER_SUBSTRING;
  if (doc.aka.some((a) => normalize(a).includes(q))) return TIER_AKA;
  return TIER_NONE;
}

/** Rank docs against an already-normalized query (no fallback). */
function rank(docs: SearchDoc[], q: string): SearchDoc[] {
  return docs
    .map((doc) => ({ doc, tier: scoreDoc(doc, q) }))
    .filter((r) => r.tier > TIER_NONE)
    .sort(
      (a, b) =>
        b.tier - a.tier ||
        b.doc.importance - a.doc.importance ||
        a.doc.name.localeCompare(b.doc.name),
    )
    .map((r) => r.doc);
}

/** Singular candidates for a dead-ended plural query: strip "es", then "s".
 *  Empty/degenerate stems are skipped so "es" or "s" don't collapse to "". */
function singularCandidates(q: string): string[] {
  const cands: string[] = [];
  if (q.endsWith("es")) cands.push(q.slice(0, -2));
  if (q.endsWith("s")) cands.push(q.slice(0, -1));
  return cands.filter((c) => c.length >= 2);
}

/**
 * Rank docs against a query. Case- and diacritic-insensitive. Order:
 * exact name prefix > word prefix > substring > aka match; ties by importance
 * (desc), then name (asc). Blank query returns nothing (the palette shows its
 * own zero-state suggestions instead).
 *
 * When a query yields NO results and looks plural ("maccabees"), it retries
 * with a singularized form ("maccabe" → matches "Judah Maccabee"); the first
 * non-empty retry wins. Stemming only runs on a dead end, so queries that
 * already match (e.g. "moses") are never degraded.
 */
export function searchDocs(docs: SearchDoc[], query: string): SearchDoc[] {
  const q = normalize(query);
  if (!q) return [];
  const primary = rank(docs, q);
  if (primary.length > 0) return primary;
  for (const stem of singularCandidates(q)) {
    const alt = rank(docs, stem);
    if (alt.length > 0) return alt;
  }
  return primary;
}

// ---------------------------------------------------------------------------
// Concept aliases, fuzzy "did you mean", and empty-state suggestions.
//
// These layer ON TOP of searchDocs (which stays a pure literal ranker) so the
// tiered/plural-fallback behaviour above is never disturbed. The palette calls
// runSearch; the tiers above and their tests keep calling searchDocs directly.
// ---------------------------------------------------------------------------

/** Title-case a normalized term for display: "ten commandments" → "Ten Commandments". */
function titleCase(s: string): string {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Levenshtein edit distance (hand-rolled — no dependency). Bounded by `max`:
 *  once every cell in a row exceeds `max` the strings can't converge, so we
 *  bail early with `max + 1` (any value the caller reads as "too far"). */
function editDistance(a: string, b: string, max = Infinity): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const d = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr[j] = d;
      if (d < rowMin) rowMin = d;
    }
    if (rowMin > max) return max + 1;
    prev = curr;
  }
  return prev[b.length];
}

/** A concept hit: the alias the visitor typed resolved to real KB docs. */
export interface ConceptHit {
  /** Display form of the matched alias, e.g. "Passover". */
  term: string;
  /** Plain-words destination shown after the arrow, e.g. "The Exodus". */
  note: string;
  docs: SearchDoc[];
}

/** A fuzzy correction offered when nothing matched literally or by concept. */
export interface FuzzyHit {
  /** The corrected term to surface: "Did you mean — {term}". */
  term: string;
  /** Set when the correction landed on a concept alias. */
  note?: string;
  docs: SearchDoc[];
}

/** The full palette result: literal hits plus concept / did-you-mean / empty-state layers. */
export interface SearchResult {
  /** Literal tiered hits (may be empty). */
  results: SearchDoc[];
  /** Present when the whole query exactly matched a curated concept alias. */
  concept?: ConceptHit;
  /** Present when results+concept were empty and a fuzzy match (≤2 edits) was found. */
  didYouMean?: FuzzyHit;
  /** Nearest-by-distance docs for the dead-end empty state (≤5). */
  suggestions: SearchDoc[];
}

/** How many nearest suggestions the no-match empty state offers. */
const SUGGESTION_COUNT = 5;
/** Max edit distance for a fuzzy correction to count as "did you mean". */
const FUZZY_MAX = 2;

/** Resolve a concept target's ids to real docs, preserving map order and dropping
 *  any id absent from this index (the corpus test guarantees they exist in the KB). */
function conceptDocs(target: ConceptTarget, byId: Map<string, SearchDoc>): SearchDoc[] {
  return target.ids.map((id) => byId.get(id)).filter((d): d is SearchDoc => d != null);
}

/** Best (smallest) edit distance from `q` to any of a doc's name/aka strings. */
function docDistance(doc: SearchDoc, q: string): number {
  let best = editDistance(q, normalize(doc.name), FUZZY_MAX);
  for (const a of doc.aka) {
    best = Math.min(best, editDistance(q, normalize(a), FUZZY_MAX));
    if (best === 0) break;
  }
  return best;
}

/**
 * Full search pipeline for the palette. Layers over {@link searchDocs}:
 *
 * 1. Literal tiered hits (exact/prefix/substring/aka + plural fallback).
 * 2. Concept aliases: if the whole query exactly matches a curated everyday
 *    term ("passover", "ten commandments"), its target docs are spliced in as a
 *    distinct concept group at the top — regardless of literal hits.
 * 3. Did-you-mean: only when steps 1–2 found nothing, a fuzzy pass (edit
 *    distance ≤2 against names, akas, and concept keys) offers the nearest term.
 * 4. Empty state: if even fuzzy comes up empty, the 5 nearest docs by distance
 *    are offered as suggestions so the palette never dead-ends.
 */
export function runSearch(docs: SearchDoc[], query: string): SearchResult {
  const q = normalize(query);
  if (!q) return { results: [], suggestions: [] };

  const byId = new Map(docs.map((d) => [d.id, d]));
  const results = searchDocs(docs, query);

  // Concept aliases fire on an exact whole-query match, even alongside literals.
  const target = CONCEPTS[q];
  const concept: ConceptHit | undefined = target
    ? { term: titleCase(q), note: target.note, docs: conceptDocs(target, byId) }
    : undefined;

  if (results.length > 0 || (concept && concept.docs.length > 0)) {
    return { results, concept, suggestions: [] };
  }

  // Dead end: rank every doc and every concept key by edit distance to the query.
  const scoredDocs = docs
    .map((doc) => ({ doc, dist: docDistance(doc, q) }))
    .sort((a, b) => a.dist - b.dist || b.doc.importance - a.doc.importance);

  // Nearest concept key (curated correction) and nearest doc, scored separately.
  let conceptHit: { key: string; dist: number } | undefined;
  for (const key of CONCEPT_KEYS) {
    const dist = editDistance(q, key, FUZZY_MAX);
    if (dist <= FUZZY_MAX && (!conceptHit || dist < conceptHit.dist)) {
      conceptHit = { key, dist };
    }
  }
  const topDoc = scoredDocs[0];
  const docDist = topDoc && topDoc.dist <= FUZZY_MAX ? topDoc.dist : Infinity;

  // A curated concept wins ties: "hannukah" is equidistant from "Hannah" and the
  // "hanukkah" alias, and the festival is the intent worth surfacing.
  let best: FuzzyHit | undefined;
  if (conceptHit && conceptHit.dist <= docDist) {
    const t = CONCEPTS[conceptHit.key];
    best = { term: titleCase(conceptHit.key), note: t.note, docs: conceptDocs(t, byId) };
  } else if (docDist !== Infinity) {
    best = { term: topDoc.doc.name, docs: [topDoc.doc] };
  }

  const suggestions = scoredDocs.slice(0, SUGGESTION_COUNT).map((s) => s.doc);
  return { results: [], didYouMean: best, suggestions };
}
