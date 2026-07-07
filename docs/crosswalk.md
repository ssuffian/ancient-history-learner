# Ontology crosswalk

This document maps the project's authoring vocabulary (`src/lib/schema.ts`) onto
formal ontology IRIs. It is the human-readable companion to the machine-readable
JSON-LD `@context` in `src/lib/ontology/context.ts`. The RDF compiler (Task 5) and
SHACL gate (Task 6) build on this vocabulary.

Where an established term fits, we reuse it (CIDOC-CRM, CRMinf, PROV-O, LAWD,
Dublin Core Terms, SKOS). Where nothing standard fits our domain, we mint stable
`kb:` terms. `kb:` IRIs are **project-minted** and are not claimed to be standard.

## Namespaces

| Prefix    | IRI                                              | Role |
| --------- | ------------------------------------------------ | ---- |
| `crm`     | `http://www.cidoc-crm.org/cidoc-crm/`            | CIDOC-CRM classes/properties (entities) |
| `crminf`  | `http://www.ics.forth.gr/isl/CRMinf/`            | Argumentation / belief model (certainty) |
| `prov`    | `http://www.w3.org/ns/prov#`                     | Attribution & derivation (provenance) |
| `lawd`    | `http://lawd.info/ontology/`                     | Linking Ancient World Data (available for places/attestations) |
| `dcterms` | `http://purl.org/dc/terms/`                      | Descriptive metadata |
| `skos`    | `http://www.w3.org/2004/02/skos/core#`           | Alternate labels |
| `owl`     | `http://www.w3.org/2002/07/owl#`                 | `owl:sameAs` links to external authorities |
| `rdf`     | `http://www.w3.org/1999/02/22-rdf-syntax-ns#`    | `rdf:value` |
| `rdfs`    | `http://www.w3.org/2000/01/rdf-schema#`          | `rdfs:label` |
| `xsd`     | `http://www.w3.org/2001/XMLSchema#`              | Datatypes (dates etc., used downstream) |
| `np`      | `http://www.nanopub.org/nschema#`                | Nanopublication structure (used downstream) |
| `kb`      | `https://ancient-israel.local/id/`               | **Our resource + vocabulary base — configurable per deployment** |

`kb` is the one namespace expected to be reconfigured per environment (the host
changes between dev/staging/prod). All project-minted resources and predicates
live under it.

## Entity types (`EntityType` → CIDOC-CRM class)

Defined in `TYPE_CLASS`. In the `@context` these are also term shorthands, so an
authoring `type` value can serialize as `@type` and expand to the class IRI.

| Authoring `type` | IRI              | Rationale |
| ---------------- | ---------------- | --------- |
| `person`         | `crm:E21_Person` | Individual human actor. |
| `people`         | `crm:E74_Group`  | A nation/tribe/collective — a Group, not an individual. Judgment call: E74 is the closest CRM class for a collective identity. |
| `place`          | `crm:E53_Place`  | Geographic place. |
| `event`          | `crm:E5_Event`   | Historical event. E5 is the general event class (E7 Activity would over-commit to an intentional actor-driven act). |

## Descriptive fields

| Authoring field | IRI                    | Rationale |
| --------------- | ---------------------- | --------- |
| `name`          | `rdfs:label`           | Primary human-readable label. |
| `aka`           | `skos:altLabel`        | Alternate names/spellings. |
| `summary`       | `dcterms:description`  | Free-text description. |

## Claim / factoid fields

A `Claim` is modelled as a factoid: a statement plus who asserted it, its
provenance, and its epistemic strength.

| Authoring field | IRI                                | Notes |
| --------------- | ---------------------------------- | ----- |
| `statement`     | `rdf:value`                        | The literal proposition text of the claim. |
| `assertedBy`    | `prov:wasAttributedTo` (`@id`)     | The agent (scholar / tradition / project / biblical) credited with the reading. Typed `@id` — the value is a resource IRI, not a literal. |
| `citations`     | `prov:wasDerivedFrom` (`@id`)      | Sources the claim is derived from. Typed `@id`. |
| `tradition`     | `dcterms:subject`                  | The tradition (jewish/christian/islamic/academic) the reading sits within. Judgment call: modelled as subject/aboutness rather than a bespoke predicate. |
| `framework`     | `kb:chronologyFramework` (`@id`)   | The chronology framework the claim is scoped to. Project-minted: no standard predicate for "scoped to chronology model". |

## Relationships (`RelType` → `kb:` predicate)

Defined in `RELATION_PROP`. All project-minted: this domain-specific set of
kinship/political relations has no clean 1:1 in a single standard ontology, so we
mint stable `kb:` predicates (typed `@id` in the context — they link resources).

| Authoring `RelType` | IRI                   |
| ------------------- | --------------------- |
| `descent`           | `kb:descent`          |
| `marriage`          | `kb:marriage`         |
| `tribal-membership` | `kb:tribalMembership` |
| `conflict`          | `kb:conflict`         |
| `alliance`          | `kb:alliance`         |
| `covenant`          | `kb:covenant`         |
| `succession`        | `kb:succession`       |

## Related claims (`RelatedClaim.relation` → `kb:` predicate)

Defined in `RELATED_PROP`. Project-minted claim-to-claim predicates. CRMinf models
argumentation (I1 Argument, I2 Belief, I5 Inference Making) but has no direct
contradicts/supports/refines predicate at this granularity, so we mint `kb:` terms.

| Authoring `relation` | IRI               | Rationale |
| -------------------- | ----------------- | --------- |
| `contradicts`        | `kb:contradicts`  | This claim is in tension with the target claim. |
| `supports`           | `kb:supports`     | This claim reinforces the target claim. |
| `refines`            | `kb:refines`      | This claim narrows/clarifies the target claim. |

## Compiler projection notes

The `@context` term definitions describe how the **compiled** RDF form expands.
Several terms are not serialized directly from the authoring shape — the RDF
compiler (Task 5) projects authoring values onto them first. These notes record
that projection so the gap between authoring schema and `@context` term isn't
mistaken for an inconsistency.

- **`citations` / `SourceRef`.** `Claim.citations` in the authoring schema is
  `SourceRef[]` — objects of the form `{ sourceId, locus? }` — not bare IRIs. The
  `citations → prov:wasDerivedFrom` (`@id`) term applies to the *compiled* form:
  the compiler projects each `SourceRef.sourceId` to a `kb:source/<id>` IRI, and
  when `locus` is present emits it under a separate predicate (not folded into
  the `prov:wasDerivedFrom` link). Raw authoring `SourceRef` objects are never
  serialized directly under this term.

- **Relation term flattening.** `RELATION_PROP` and `RELATED_PROP` IRIs are
  surfaced in the `@context` as flattened, local-name terms (e.g.
  `kb:tribalMembership` → context term `tribalMembership`). In authoring data the
  relation type is itself a *value* — `Relationship.type` for entity relations,
  `RelatedClaim.relation` for claim relations — not a field name. The compiler
  maps that value to the corresponding predicate and emits the relationship
  under the flattened term. The flattened term name is a compiled-form
  convenience; it is not part of the authoring shape.

- **`assertedBy` tokens.** Authoring `assertedBy` values are tokens such as
  `biblical`, `scholar:<slug>`, `tradition:<t>`, `project`, or `ai-synthesis` —
  not resource-resolvable IRIs. The compiler (Task 5) maps each token to a
  `kb:agent/<...>` IRI before it is serialized under the `prov:wasAttributedTo`
  (`@id`) term. The raw tokens themselves cannot be dereferenced as IRIs.

## External identifiers (`owl:sameAs` targets)

Defined in `EXTERNAL_ID_BASES`; `externalIdToIri(kind, id)` returns `base + id`.
Each is used as an `owl:sameAs` link to an external authority.

| Kind       | Base                                              | Notes |
| ---------- | ------------------------------------------------- | ----- |
| `pleiades` | `https://pleiades.stoa.org/places/`               | Pleiades place id. |
| `wikidata` | `http://www.wikidata.org/entity/`                 | Wikidata Q-id (canonical entity IRI uses `http://`). |
| `snap`     | `https://snapdrgn.net/id/`                        | SNAP:DRGN id. Best-effort: SNAP is distributed; this is the resolver base. |
| `oracc`    | `http://oracc.org/`                               | Oracc id is itself a project path (e.g. `rinap/rinap1`), appended to the base. |
| `cdli`     | `https://cdli.mpiwg-berlin.mpg.de/artifacts/`     | CDLI artifact P-number. |

Example: `externalIdToIri("pleiades", "727166")` →
`https://pleiades.stoa.org/places/727166`.

## Belief scale (`Certainty` → CRMinf belief value)

Defined in `CERTAINTY_BELIEF`. Each `Certainty` enum value maps to a distinct
belief-value IRI under `kb:belief/`. Conceptually these are the discrete values an
**I2 Belief** (CRMinf) — a belief a claim/argument holds — can take. CRMinf models
the *structure* of belief but does not standardize a value vocabulary, so the
values themselves are project-minted `kb:` IRIs. The scale is ordinal-ish,
descending from strongest to weakest epistemic footing:

| `Certainty`  | Belief IRI               | Meaning |
| ------------ | ------------------------ | ------- |
| `attested`   | `kb:belief/attested`     | Materially / archaeologically attested. |
| `textual`    | `kb:belief/textual`      | Asserted by a primary text. |
| `traditional`| `kb:belief/traditional`  | Held within a religious tradition. |
| `debated`    | `kb:belief/debated`      | Contested among scholars. |
| `unattested` | `kb:belief/unattested`   | No supporting evidence. |

The ordering is a modelling convenience for downstream ranking/display; it is not a
formal numeric probability. `debated` denotes active scholarly contention rather
than a fixed point on the strength axis, which is why it sits between the
evidence-backed values and `unattested`.

## On `kb:` minting

Any IRI under the `kb:` prefix is minted by this project because no standard term
was found to fit. These are stable within the project and safe to reference, but
should not be treated as external-standard vocabulary. Standard terms
(`crm:`, `prov:`, `dcterms:`, `skos:`, `rdf(s):`, `owl:`) are reused wherever they fit.
