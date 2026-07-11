# Sources & Provenance page — design

**Date:** 2026-07-10
**Branch:** editorial-ui
**Status:** approved (design), pending implementation plan

## Purpose

Add a page that answers the reader's question: **"How can I trust this data?"**
It is a *provenance explainer* — it starts reader-facing (what a claim is, how sure
we are, who says so) and descends into the academic machinery (nanopublications,
SHACL validation, the CIDOC-CRM/PROV-O/CRMinf vocabulary, external authorities).

The page is **live and data-driven**: figures, per-level counts, example claims, and
the bibliography are computed from the knowledge base at build time, matching the
house style (cf. the home page's real counts and grounded links). It stays correct
as content grows.

Out of scope: the `/ask` pipeline (explicitly excluded — this page is about trusting
the data, not about how new data is authored).

## Architecture

Follows the existing projection pattern (`buildWeb`, `buildTimeline`, `buildSpine`,
`buildProfile` in `src/lib/projections/build.ts`).

- **New projection `buildProvenance(kb)`** in `src/lib/projections/build.ts`, with its
  result type added to `src/lib/projections/types.ts`. It walks every claim in the KB
  and derives the stats + real examples the page needs. All logic lives here so it is
  unit-testable; the page stays presentational.
- **New page `src/app/sources/page.tsx`** — a thin async server component that loads the
  KB, calls `buildProvenance`, and renders the sections. Reuses `ClaimBadge` and the
  `SourceList` pattern. Statically prerendered (no client-only hooks).
- **Nav:** add `{ href: "/sources", label: "Sources" }` to `NAV` in
  `src/components/SiteHeader.tsx`.

### What counts as "every claim"

The projection must collect claims from all three places they live (mirroring the
source-collection logic already in `buildProfile`, build.ts ~line 279):

1. `entity.claims` on every entity
2. `relationship.claims` on every relationship of every entity
3. `place.modernIdentification` when it is a `Claim` object (it may also be a plain string — skip strings)

Each collected claim is paired with the entity it belongs to (id + name + type) so
example claims can link to `/{people|peoples|places|events}/{slug}`.

### `buildProvenance` output shape (draft — finalize in plan)

```ts
export interface ProvenanceStats {
  totalClaims: number;
  // Certainty: fixed order attested → textual → traditional → debated → unattested
  byCertainty: { level: string; count: number; example?: ProvenanceExample }[];
  // assertedBy buckets: biblical | scholar | tradition | project | ai-synthesis
  byAttribution: { kind: string; label: string; count: number }[];
  byTradition: { tradition: string; count: number }[];
  frameworks: { id: string; label: string; description: string }[];
  sources: {
    total: number;
    byType: { type: string; count: number; items: ProvenanceSourceItem[] }[];
  };
}
export interface ProvenanceExample {
  statement: string;
  certainty: string;
  provenance: string;
  assertedBy?: string;
  assertedByName?: string;   // resolved via kb.agents when assertedBy is scholar:<slug>
  entityId: string;
  entityName: string;
  entityType: string;        // for the profile route prefix
}
export interface ProvenanceSourceItem {
  id: string; reference: string; url?: string; type: string;
}
```

- Example selection is **deterministic** (no `Math.random` — unavailable and would
  break reproducible builds): for each certainty level pick the first matching claim
  in a stable traversal order (entities sorted by id, then own claims, then
  relationship claims). If a level has zero claims, `example` is `undefined` and the
  UI omits the example line but still shows the level and its (zero) count.
- Source type order and certainty order are fixed arrays in the projection, not
  derived from Map iteration order.

## Page sections (top → bottom)

1. **Header** — `PageHeader`, eyebrow "How we know this", title "Sources & provenance",
   house-voice tagline.
2. **The claim is the unit** — prose: every statement is a *claim*, not a bare fact;
   each carries who asserts it, what it rests on, and how sure we are. One real example
   claim rendered with `ClaimBadge` + its citation, briefly annotated.
3. **Certainty — the ink-density scale** — the five levels in fixed order, each row:
   the real `ClaimBadge` chip for that level, a one-line definition, the **live count**,
   and (when present) a real example claim linking to its entity profile. Note in prose
   that certainty is encoded as ink density, not a color rainbow, and that `debated`
   denotes active scholarly contention rather than a fixed strength.
4. **Attribution (`assertedBy`)** — who holds the reading: biblical text, a named
   scholar, a tradition, the project, or flagged AI-synthesis. Live per-bucket counts.
5. **Four traditions & disputes** — jewish / christian / islamic / academic; live
   per-tradition counts; prose explaining that disagreements are preserved as *parallel*
   claims linked by `contradicts` / `supports` / `refines`, never flattened to one answer.
6. **Chronology frameworks** — list the real frameworks from `kb.frameworks`
   (low/high chronology, early/late exodus) with their descriptions; note that a claim
   or an event's dating can be scoped to a framework.
7. **The sources themselves** — live total, then the full bibliography grouped by the
   five source types (`biblical-text`, `inscription`, `archaeological-report`,
   `scholarly-work`, `tradition`), each entry linked out when it has a `url`
   (SourceList styling).
8. **The formal core (academic machinery)** — accessible prose with standards named and
   linked: every claim compiles to a **nanopublication** (assertion + provenance +
   publication-info graphs — see `shapes/nanopublication.ttl`); the vocabulary reuses
   **CIDOC-CRM** (entities), **PROV-O** (attribution/derivation), **CRMinf** (belief),
   Dublin Core Terms and SKOS, minting stable `kb:` terms only where nothing standard
   fits (see `docs/crosswalk.md`); a strict **SHACL gate** (`npm run export:rdf`) must
   pass before anything ships; entities carry `owl:sameAs` links to external
   authorities — Pleiades, Wikidata, Oracc, CDLI, SNAP:DRGN.
9. **Trust guarantees** — no invented citations (unsourceable statements are marked
   `ai-synthesis`/`unattested` or omitted); the historical scope ends at 70 CE.

## Testing

- Unit test `buildProvenance` in `tests/`: counts sum to `totalClaims`; certainty order
  fixed; example entity ids resolve to real entities; source `byType` counts sum to
  `sources.total`; scholar `assertedByName` resolves via `kb.agents`. Use a small
  fixture KB or the real content loader (follow whatever existing projection tests do).
- Build gate: `npm run lint:kb`, `npx vitest run`, `next build` all pass. The page adds
  no content, so `lint:kb` should be unaffected; the change is engine-side
  (`src/lib/**`, `src/app/**`, `src/components/**`).

## Non-goals / constraints

- No new content files; no schema changes.
- No client-side data fetching or runtime AI — build-time projection only.
- Keep `buildProvenance` pure over `KnowledgeBase` (+ the graph if needed), no filesystem
  access of its own.
