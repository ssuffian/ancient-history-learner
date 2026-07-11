import type { KnowledgeBase } from "./content";
import type { Graph } from "./graph";

/** The type tags a search hit can carry — entity types plus the two editorial
 *  packagings (stories, eras). */
export type SearchDocType =
  | "person"
  | "people"
  | "place"
  | "event"
  | "deity"
  | "story"
  | "era";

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
export function buildSearchIndex(kb: KnowledgeBase, graph: Graph): SearchDoc[] {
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
      href: `/eras/${era.id}`,
      name: era.title,
      aka: [],
      type: "era",
      tagline: era.hook,
      importance: 0,
    });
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
