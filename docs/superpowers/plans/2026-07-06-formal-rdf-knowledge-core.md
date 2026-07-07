# Formal RDF Knowledge Core — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax. Execution is subagent-driven: the orchestrator authors a complete, zero-context brief per task at dispatch time (full code/tests), verifies build+tests green between tasks, and parallelizes only the independent leaf tasks (views, adapters).

**Goal:** Rework the foundation into a formally-grounded linked-data core (nanopublications + CIDOC-CRM + CRMinf + PROV-O + LAWD + external URIs) authored ergonomically in MDX+YAML, with a derived projection layer feeding all four views, an import-adapter layer for open sources, and migration of the existing Fable-authored seed content.

**Architecture:** Three representations, one source of truth. (1) Ergonomic MDX+YAML authoring source. (2) A build-time compiler emits a formal **JSON-LD nanopublication dataset** (primary) + optional TriG, validated by **SHACL** + SPARQL sanity checks. (3) A projection compiler derives denormalized per-view JSON that the static Next.js views consume — no RDF or SPARQL at runtime.

**Tech Stack:** Next.js App Router + TS + React, Tailwind + shadcn/ui, Zod, MDX (gray-matter) + js-yaml, vitest. RDF/validation (build-time, pure-Node): `jsonld`, `rdf-validate-shacl` (+ `@rdfjs/*`/`n3` as its deps require), optional `n3` for TriG. Views: SVG/D3-lite for timeline, MapLibre GL or Leaflet for map, a force/DAG layout (d3-force / elkjs) for the web.

## Global Constraints

- Static generation only; no database, no auth, no runtime triple store. All RDF/SHACL/SPARQL runs at build time in Node.
- Build fails on any validator violation (referential linter OR SHACL/SPARQL). Missing `externalIds` is a **warning**, not an error.
- Every claim carries `id` (required, unique KB-wide), `statement`, `assertedBy`, `provenance`, `certainty`, and `citations` that resolve to the sources registry.
- Authoring vocabulary is preserved (`provenance`, `certainty` enums); formal mappings live in `docs/crosswalk.md` + `@context`.
- Preserve-by-default the existing 17 entities / ~19 sources; regenerate (Fable) only claims that cannot be cleanly mapped, noting them in a migration report.
- Model split: Opus for engineering tasks; Fable for content authoring/enrichment tasks.
- Commit after every task; keep `npm run build` and `npm test` green at every task boundary.

---

## File Structure

```
src/lib/
  schema.ts            # REWORK: factoid Claim (required id, assertedBy), externalIds, Agent + Framework schemas
  content.ts           # REWORK: load agents/ + frameworks/ dirs; enforce required claim ids
  linter.ts            # EXTEND: new referential rules (assertedBy/framework resolve, unique claim ids, externalId format)
  graph.ts             # KEEP/EXTEND: in-memory graph; feeds projections
  ontology/
    context.ts         # NEW: JSON-LD @context mapping authoring terms -> CRM/CRMinf/PROV/LAWD IRIs
    compile.ts         # NEW: KB -> JSON-LD nanopublication dataset (one nanopub/claim)
    shacl.ts           # NEW: load shapes, validate dataset, run SPARQL sanity checks
    trig.ts            # NEW (optional): JSON-LD -> TriG serialization for export
  projections/
    types.ts           # NEW: TimelineProjection, MapProjection, WebProjection, ProfileProjection types
    build.ts           # NEW: KB+Graph -> all projections (pure)
  import/
    types.ts           # NEW: Adapter contract { id, run(): Promise<AuthoringDelta> }
    pleiades.ts        # NEW: end-to-end adapter (place enrich by Pleiades URI)
    sefaria.ts         # NEW: scaffold + contract
    openbible.ts       # NEW: scaffold + contract
    oracc.ts           # NEW: scaffold + contract
shapes/                # NEW: *.ttl SHACL shape files
scripts/
  lint-kb.ts           # EXTEND: also run SHACL/SPARQL gate
  compile-rdf.ts       # NEW: emit dataset (export:rdf)
  build-projections.ts # NEW: emit projection JSON to .generated/
  migrate-content.ts   # NEW: lift existing content into formal schema; write migration report
  run-import.ts        # NEW: run an adapter by id, write resulting content diffs
content/
  agents/*.yaml        # NEW registry
  frameworks/*.yaml    # NEW registry
  (existing people/peoples/places/events/sources migrated in place)
src/app/
  timeline/page.tsx    # NEW
  map/page.tsx         # NEW
  web/page.tsx         # NEW
  {people,peoples,places,events}/[id]/page.tsx  # REWORK to consume ProfileProjection
docs/crosswalk.md      # NEW
```

---

## Phase 1 — Formal foundation (sequential, Opus)

### Task 1: Schema rework — factoid claims, registries, externalIds
**Files:** Modify `src/lib/schema.ts`; Test `tests/schema.test.ts`.
**Interfaces — Produces:**
- `Claim` gains required `id: string`, `assertedBy: string` (pattern: `biblical | ai-synthesis | project | tradition:<jewish|christian|islamic> | scholar:<slug>`). Keeps `statement`, `provenance`, `certainty`, `tradition?`, `citations`, `relatedClaims`, adds `framework?: string`.
- Base entity gains `externalIds?: { pleiades?; wikidata?; snap?; oracc?; cdli? }`.
- `Place.modernIdentification` type changes `string` → `Claim`.
- New `Agent` schema `{ id, type: 'scholar'|'tradition'|'project', name, externalIds? }` and `Framework` schema `{ id, label, description, sourceRef? }`.
- `Source` gains `externalIds?`, `agent?: string`.
**Acceptance:** unit tests cover required-id enforcement, assertedBy pattern, agent/framework parsing, place modernIdentification-as-claim; `npm test` green.

### Task 2: Loader — agents/frameworks dirs + required ids
**Files:** Modify `src/lib/content.ts`; Test `tests/content.test.ts`.
**Interfaces — Consumes:** Task 1 schemas. **Produces:** `KnowledgeBase` gains `agents: Map<string,Agent>`, `frameworks: Map<string,Framework>`. Loads `content/agents/*.yaml`, `content/frameworks/*.yaml`.
**Acceptance:** loads registries; still throws on invalid entity/type-mismatch; tests for new dirs green.

### Task 3: Linter — new referential rules
**Files:** Modify `src/lib/linter.ts`; Test `tests/linter.test.ts`.
**Interfaces — Consumes:** Task 1–2. **Produces:** errors for: claim missing id/assertedBy; duplicate claim id; assertedBy `scholar:x`/`tradition:x` not in agents registry; `framework`/`byFramework` key not in frameworks registry; malformed externalId. Missing externalIds → warning.
**Acceptance:** valid + invalid fixtures; tests green.

### Task 4: Crosswalk doc + JSON-LD @context
**Files:** Create `docs/crosswalk.md`, `src/lib/ontology/context.ts`; Test `tests/ontology-context.test.ts`.
**Produces:** `CONTEXT` object (JSON-LD `@context`) and a `CERTAINTY_BELIEF` map (certainty → CRMinf belief value). Crosswalk documents every field→IRI mapping.
**Acceptance:** context is valid JSON-LD context (round-trips through `jsonld.expand` on a sample); mapping table complete for all enum values.

### Task 5: RDF nanopub compiler (JSON-LD)
**Files:** Create `src/lib/ontology/compile.ts`, `scripts/compile-rdf.ts` (+ `export:rdf` npm script); Test `tests/compile.test.ts`.
**Interfaces — Consumes:** KB + `CONTEXT`. **Produces:** `compileToNanopubs(kb): NanopubDoc[]` — one nanopub per claim with `assertion`/`provenance`/`pubInfo` named graphs; entities→CRM classes; externalIds→`owl:sameAs`. `emitDataset(kb): object` (JSON-LD dataset).
**Acceptance:** given a fixture claim, expected triples present (assertedBy→prov agent, citation→wasDerivedFrom, certainty→belief); dataset expands without error via `jsonld`.

### Task 6: SHACL + SPARQL gate
**Files:** Create `shapes/*.ttl`, `src/lib/ontology/shacl.ts`; Modify `scripts/lint-kb.ts`; Test `tests/shacl.test.ts`.
**Interfaces — Consumes:** Task 5 dataset. **Produces:** `validateDataset(dataset): {conforms, results}`. SPARQL checks: every nanopub has 3 graphs; no dangling agent/framework.
**Acceptance:** valid fixture conforms; deliberately-broken fixture (claim w/o provenance graph) fails; `lint-kb` exits non-zero on failure.

### Task 7: Migration script
**Files:** Create `scripts/migrate-content.ts`; Test `tests/migrate.test.ts`.
**Produces:** transforms existing content → formal schema (assign claim ids by slugified statement; derive assertedBy: biblical→`biblical`, islamic-tradition→`tradition:islamic`, scholarly cite→`scholar:<source-agent>`, ai→`ai-synthesis`; create agent + framework records from existing sources/byFramework keys; convert Place.modernIdentification). Writes `.superpowers/sdd/migration-report.md`. **Escape valve:** unmappable claims flagged in report for Fable regeneration.
**Acceptance:** run against real content → both validators pass, SHACL-valid dataset compiles, report lists all changes; all pre-existing contradictions preserved.

### Task 8: Projection compiler
**Files:** Create `src/lib/projections/types.ts`, `src/lib/projections/build.ts`, `scripts/build-projections.ts`; Test `tests/projections.test.ts`.
**Produces:** `buildProjections(kb, graph): { timeline, map, web, profiles }` → written to `.generated/`. Types: timeline (lanes + events w/ framework-aware ranges + certainty flags), map (places w/ coords + pleiades), web (nodes + typed edges for ego-graph), profiles (per-id bundle).
**Acceptance:** deterministic output over fixtures; snapshot tests; profiles cover every entity.

## Phase 2 — Views (parallelizable leaves after Phase 1 green, Opus)

### Task 9: Profiles rework → consume ProfileProjection
Rework `src/app/*/[id]/page.tsx` + components to read `profiles/<id>.json`; assertedBy badge added. Smoke tests over projection fixtures.

### Task 10: Timeline view `/timeline`
Horizontal BCE axis, peoples-derived lanes, events sized by date-range uncertainty, certainty encoded visually, framework toggle, filters, click→side panel. Smoke test renders lanes/events from timeline projection.

### Task 11: Map view `/map`
MapLibre GL (or Leaflet) with place pins from map projection, event links per place, debated identifications flagged. Smoke test renders markers.

### Task 12: Network web view `/web`
Ego-graph focus mode: pick entity → immediate typed connections → expand; edge-type filters (descent=family tree, conflict=war map). Force/DAG layout. Smoke test renders nodes/edges from web projection.

## Phase 3 — Import adapters + data loading (Opus, then Fable enrichment)

### Task 13: Adapter contract + Pleiades end-to-end
`src/lib/import/types.ts` (`Adapter` interface), `src/lib/import/pleiades.ts`, `scripts/run-import.ts`. Pleiades adapter resolves place `externalIds.pleiades` → coordinates/names/connections, produces an authoring delta stamped `assertedBy: pleiades` provenance. Run it to backfill place data. Tests over a recorded Pleiades fixture (no live network in tests).

### Task 14: Scaffold Sefaria / OpenBible / Oracc adapters
`sefaria.ts`, `openbible.ts`, `oracc.ts` implementing the same contract with documented mapping + a recorded fixture each; wire into `run-import.ts`. Run OpenBible (public-domain geodata) + Oracc (CC0) to add real extra-biblical/place data where licensing permits.

### Task 15: Corpus fill-out (Fable)
Using the question-driven pipeline, expand the corpus toward the seed targets (~30–50 events, ~15–25 people, ~8–12 places, ~6–8 peoples) and backfill `externalIds` (Pleiades/Wikidata) across existing entities. Every batch passes both validators.

---

## Self-Review

- **Spec coverage:** §2 architecture→Tasks 5/8; §3 ontology→Task 4; §4 data model→Tasks 1–3; §5 compiler/validation/export→Tasks 5–6; §6 projections→Task 8; §7 adapters→Tasks 13–14; §8 migration→Task 7; §9 views→Tasks 9–12; §11 testing→each task's tests. Covered.
- **Placeholder scan:** task deliverables are concrete; per-step code/tests authored in dispatch briefs (subagent-driven). No in-plan TODOs.
- **Type consistency:** `KnowledgeBase` extended (agents/frameworks) consistently across Tasks 2–8; `buildProjections`/`compileToNanopubs`/`validateDataset` signatures fixed and reused.
- **Risk note:** RDF via JSON-LD + `rdf-validate-shacl` (not hand-TriG) to keep unattended build robust; Task 5/6 briefs require a library-API spike (install + tiny run) before implementation to avoid API hallucination.
