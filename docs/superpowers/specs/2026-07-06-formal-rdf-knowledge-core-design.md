# Formal RDF Knowledge Core — Design Spec

**Date:** 2026-07-06
**Status:** Proposed (pending user review)
**Supersedes/extends:** `2026-07-06-ancient-israel-knowledge-site-design.md` (the vision, data-model intent, and views are unchanged; this spec reworks the *foundation* to be a formally-grounded linked-data core with a derived projection layer).
**Model:** Engineering on Opus. Content authoring/enrichment on Fable.

---

## 1. Why this rework

The existing foundation (Zod schemas, MDX/YAML loader, graph builder, KB linter, profile pages) and Fable's seed content (17 entities, ~19 sources across the judges→kings slice) are sound. A prior-art/source research pass surfaced that the project's "every fact is a cited claim carrying provenance and certainty" idea is a rediscovery of established digital-humanities patterns, and that aligning with them buys three things the project wants: **interoperability** (import others' open work by shared identifier), **credibility** (a citable, standards-aligned dataset), and **rigor** (contradictions and competing scholarly positions modeled formally rather than as prose).

**User decisions driving this spec:**
- Make the **core foundation as formal as possible** (full RDF / nanopublications now), with a **derived layer on top** to make visualizations easy.
- **Authoring stays ergonomic** (MDX+YAML) and compiles to the formal core; nobody hand-writes RDF.
- **Do it all**: formal core + projections + import adapters + **all four views**.
- **Preserve and migrate** the existing Fable-authored content; do not regenerate it.

## 2. Architecture: three representations, one source of truth

```
Authoring source              Formal core                        Projection layer
(MDX + YAML)                                                      (view-optimized JSON)
content/{people,peoples,     ──► compile ──► nanopublication ──► derive ──► timeline.json
 places,events}/*.mdx             + SHACL      RDF dataset                   map.json
content/{sources,agents,          validate     (.trig + .jsonld)            web.json (ego-graphs)
 frameworks}/*.yaml                            = interoperable,              profiles/<id>.json
                                                citable, exportable
                                                                             Next.js views consume
                                                                             ONLY these projections
```

- **Authoring source** — what humans and Fable write and review as git diffs. Ergonomic, prose-friendly.
- **Formal core** — compiled nanopublications, SHACL-validated, emitted as a downloadable linked-data dataset. The "as formal as possible" foundation. Built and validated at build time.
- **Projection layer** — denormalized per-view JSON. The "layer on top" that makes visualizations trivial. Views never see RDF or run SPARQL.

The site remains **static** (no database, no runtime triple store). All RDF/SHACL/SPARQL work happens at build time in Node.

## 3. Ontology stack & crosswalk

Every authoring field has a documented 1:1 mapping to a formal term, recorded in `docs/crosswalk.md` and encoded in a machine-readable JSON-LD `@context`.

| Authoring concept | Formal term |
|---|---|
| Event / activity | CIDOC-CRM `E5 Event` / `E7 Activity` |
| Person / People / Place | `E21 Person` / `E74 Group` / `E53 Place` |
| Claim (attributed reading) | **Nanopublication** (assertion / provenance / pub-info named graphs) + CRM `E13 Attribute Assignment` |
| `certainty` | **CRMinf** belief value (`I2 Belief`, `J` belief-value tiers) |
| `provenance` + `citations` | **PROV-O** (`prov:wasDerivedFrom`, `prov:wasAttributedTo`) + **LAWD** attestation linking claim → source locus |
| `assertedBy` (who holds this reading) | PROV `Agent` / CRM actor → resolves into the agents registry |
| `relatedClaims` (contradicts/supports/refines) | CRMinf argumentation relations |
| External identity | **Pleiades** (places), **SNAP:DRGN** / **Wikidata** (people & groups), **Oracc** / **CDLI** / **Wikidata** (sources) |
| Chronology-framework date | CRM `E52 Time-Span` alternatives, one per framework |

**Nanopublication shape** (one per claim): the *assertion* graph holds the claim's triples; the *provenance* graph holds `wasDerivedFrom` (citations), `wasAttributedTo` (assertedBy agent), and the CRMinf belief value (certainty); the *pub-info* graph holds creator (`project`), license, and the framework scope if any.

## 4. Data model (authoring schema)

### 4.1 Claim — reframed as an attributed assertion (the "factoid" pattern)

```
Claim {
  id: string                     // NOW REQUIRED (nanopub URI + relatedClaims integrity)
  statement: string
  assertedBy: AgentRef           // NEW — who holds this reading:
                                 //   'biblical' | 'tradition:jewish|christian|islamic'
                                 //   | 'scholar:<agentId>' | 'project' | 'ai-synthesis'
  provenance: Provenance         // biblical | extra-biblical | archaeology | scholarly | ai-synthesis
  certainty: Certainty           // realigned to map onto CRMinf belief tiers
  tradition?: Tradition          // jewish | christian | islamic | academic
  citations: SourceRef[]         // { source, locus? } → must resolve to sources registry
  relatedClaims: RelatedClaim[]  // { relation: contradicts|supports|refines, claim: <claimId> }
  framework?: string             // optional: chronology framework this claim is scoped to
}
```

`assertedBy` is the load-bearing addition: it turns "Finkelstein asserts a minimal David" vs "Kitchen asserts a substantive state" into a first-class, formally-attributable disagreement instead of two prose sentences.

### 4.2 Certainty ↔ CRMinf belief mapping

The current enum (`attested | textual | traditional | debated | unattested`) is preserved as the authoring vocabulary but each value is given an explicit CRMinf belief-value mapping in the crosswalk (e.g. `attested` → high belief with material/archaeological warrant; `debated` → contested belief with competing arguments). Exact tier assignments finalized in the plan.

### 4.3 Entities

Shared base gains `externalIds` (all optional):

```
externalIds?: { pleiades?: string, wikidata?: string, snap?: string, oracc?: string, cdli?: string }
```

- **Place** — `modernIdentification` becomes a **Claim** (as the original spec intended), not a bare string, so a debated identification is modeled like any other contested claim. `coordinates`/`region` unchanged; `externalIds.pleiades` is the reconciliation key.
- **Person / People / Event** — unchanged except `externalIds` and required claim IDs.

### 4.4 New first-class registries

- **`content/agents/*.yaml`** — scholars and traditions as citable agents so `assertedBy` resolves. Fields: `id`, `type: scholar | tradition | project`, `name`, `externalIds?` (Wikidata/VIAF for scholars). Existing scholar sources (Finkelstein-Silberman, Kitchen, McCarter) get corresponding agent records.
- **`content/frameworks/*.yaml`** — chronology frameworks (e.g. `high-chronology`, `low-chronology`, `modified-conventional`, `early-exodus`, `late-exodus`). Fields: `id`, `label`, `description`, `sourceRef`. `date.byFramework` keys and `Claim.framework` must resolve here.

### 4.5 Sources registry

Gains `externalIds?` (Oracc/CDLI/Wikidata) and an optional `agent?` link (for scholarly works, ties the source to its author agent so `assertedBy: scholar:x` and the citation are coherent).

## 5. Compiler, validation, and export

- **RDF compiler** — pure function: authoring KB → nanopublication RDF dataset (TriG + JSON-LD). One nanopub per claim; entities/edges compiled to CRM triples; external IDs emitted as `owl:sameAs` / gazetteer links.
- **Validation (build gate, two layers, either fails the build):**
  1. **Referential KB linter** (extends today's `linter.ts`): every ref resolves; every citation registered; every claim has `id` + `provenance` + `certainty` + `assertedBy`; every `assertedBy`/`framework` resolves to its registry; external IDs well-formed; no orphaned entities; claim IDs unique KB-wide.
  2. **SHACL** shapes over the compiled RDF + a few **SPARQL** sanity queries (no claim missing its provenance graph; no dangling agent/framework; every nanopub has all three graphs).
- **Export** — `npm run export:rdf` writes the dataset for download/publication (the interoperable, citable artifact).
- **Build-time RDF tooling** — candidates to confirm in the plan (all pure-Node, static-site-friendly): `N3.js` (TriG/Turtle), `rdf-validate-shacl`, `Comunica` (SPARQL). Chosen against a spike in the first implementation task.

## 6. Projection layer

Pure function: validated KB (+ graph) → view-optimized JSON. Views import these; no RDF at runtime.

- **timeline.json** — lanes derived from peoples/actors; events with framework-aware date ranges; certainty/provenance flags for visual encoding.
- **map.json** — places with coordinates + Pleiades URIs; debated identifications flagged.
- **web.json** — adjacency / ego-graph structure for the network view; edge-type filters.
- **profiles/<id>.json** — per-node bundle: claims table (with badges), relationships, sources, mini-timeline strip.

## 7. Import-adapter layer

`import/adapters/*` — one thin module per external open source, each mapping that source's native format into the authoring schema and stamping `assertedBy` + provenance so imported facts are labeled and separable from hand-authored content.

- **pleiades** (CC-BY) — place coordinates, names, connections by Pleiades URI.
- **openbible** (public domain) — geocoded places, cross-references.
- **sefaria** (open export) — Jewish-tradition linked text / refs.
- **oracc** (CC0 corpus) — Assyrian royal inscriptions (RINAP) text/locus for the extra-biblical layer.

Licensing note baked into the adapter docs: Pleiades/OpenBible/Sefaria/Oracc are importable; BHSA is CC BY-NC (fine, non-commercial); Thiele/Kitchen chronology works are copyrighted (cite, don't ingest). Not all four adapters need to be *complete* in slice 1 — at least one (Pleiades) is wired end-to-end as the proof; the rest are scaffolded with a documented contract.

## 8. Migration of existing content

The existing Fable content is **format-compatible** with the formal model — the model is a strict superset (it adds required claim IDs, `assertedBy`, and the registries), so nothing in the current claims contradicts it; they are merely under-encoded. The default is therefore to **migrate (enrich), not regenerate**, because the content is high quality and mechanically liftable. **Escape valve:** any claim that cannot be cleanly attributed/mapped into the formal model is *regenerated* (Fable) rather than contorted to fit — preservation is a default, not a constraint.

The 17 Fable-authored entities + ~19 sources are migrated by a script performing the mechanical lift, with a human/Fable review pass for judgment calls:

- Assign stable, unique `id` to every claim currently lacking one.
- Derive `assertedBy` where mechanical: biblical→`biblical`; islamic-tradition→`tradition:islamic`; scholarly claims→`scholar:<cited-source-agent>`; ai-synthesis→`ai-synthesis`. Flag ambiguous cases for review.
- Create agent records for cited scholars (Finkelstein-Silberman, Kitchen, McCarter, …) and tradition/project agents.
- Create framework records for the `byFramework` keys already used on Saul/David dates (high/low chronology).
- Convert any `Place.modernIdentification` strings to claims.
- Leave `externalIds` empty initially; backfill (Pleiades/Wikidata) as a follow-on enrichment (optionally Fable-assisted). Linter treats missing externalIds as a **warning**, not an error, so migration doesn't stall on it.

Acceptance: after migration the KB passes both validators and compiles to a SHACL-valid nanopub dataset; every *cleanly-mappable* claim + contradiction (Samuel Ephraimite/Levite, David minimalist/maximalist, Nahash 4QSamᵃ, Islamic parallels) is preserved and now formally attributed, and any claim that could not be cleanly mapped is regenerated (and noted in the migration report) rather than dropped silently.

## 9. Views (all four, thin but working)

Breadth-first as in the original spec, now consuming projections: `/timeline`, `/map`, `/web`, and profile routes. Each is a thin consumer of its projection JSON. Visualization libraries chosen per view at implementation time (candidates: SVG/D3 timeline, MapLibre/Leaflet map, a force/dag layout for the web) — evaluated in the plan against the thin-view requirements.

## 10. What is reworked vs kept vs new

- **Reworked:** `schema.ts` (factoid claims, required claim IDs, externalIds, registries), `content.ts` (load agents + frameworks dirs, enforce required IDs).
- **Extended:** `linter.ts` (new referential rules); `graph.ts` (feeds projections).
- **New:** ontology `@context` + `docs/crosswalk.md`; RDF/nanopub compiler; SHACL shapes + SPARQL checks; projection compiler; import adapters; migration script; the three additional view routes.
- **Adjusted:** presentation components for the new claim shape (`assertedBy` badge, etc.).

## 11. Testing

- Unit: schema validation; RDF compiler (authoring → expected triples); SHACL conformance (valid + deliberately-invalid fixtures); projection compiler (KB → expected view JSON); migration script (fixture in → expected out).
- Fixtures include **one genuinely-contested claim** exercising the factoid model (a tradition/scholar disagreement) to prove contradictions round-trip through compile → validate → project.
- View smoke tests over projection fixtures.
- Build gate: both validators must pass; the whole content set must compile to a SHACL-valid dataset.
- Content correctness remains a human-review-of-diffs concern, not automated.

## 12. Scope boundary (slice 1)

**In:** formal core + validation + export; projections; all four thin views; ≥1 import adapter end-to-end (Pleiades) with the rest scaffolded; migration of existing content; agents + frameworks registries.

**Out (data model already supports; content/enrichment later):** backfilling external IDs across the whole corpus; completing all import adapters; runtime "ask anything" AI layer; essays; database/auth; periods outside conquest→united monarchy.
