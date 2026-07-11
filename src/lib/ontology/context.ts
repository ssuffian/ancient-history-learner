/**
 * Formal vocabulary layer for the knowledge base.
 *
 * Maps our authoring schema (see `src/lib/schema.ts`) onto established ontology
 * IRIs — CIDOC-CRM, CRMinf, PROV-O, LAWD, nanopub — plus a set of project-minted
 * `kb:` terms where no standard property fits. This module is pure data + helpers:
 * the RDF compiler (Task 5) and SHACL gate (Task 6) build on it. Nothing renders it.
 *
 * Human-readable rationale for every mapping lives in `docs/crosswalk.md`.
 */

/**
 * Prefix → namespace IRI. `kb` is our own resource/vocabulary base and is the one
 * value expected to be reconfigured per deployment (dev/staging/prod host).
 */
export const NAMESPACES = {
  crm: "http://www.cidoc-crm.org/cidoc-crm/",
  crminf: "http://www.ics.forth.gr/isl/CRMinf/",
  prov: "http://www.w3.org/ns/prov#",
  lawd: "http://lawd.info/ontology/",
  dcterms: "http://purl.org/dc/terms/",
  skos: "http://www.w3.org/2004/02/skos/core#",
  owl: "http://www.w3.org/2002/07/owl#",
  rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
  rdfs: "http://www.w3.org/2000/01/rdf-schema#",
  xsd: "http://www.w3.org/2001/XMLSchema#",
  np: "http://www.nanopub.org/nschema#",
  // Our resource base. Configurable: swap the host per deployment.
  kb: "https://ancient-israel.local/id/",
} as const;

/**
 * External-id kind → URI base. Concatenating base + id yields the authority IRI
 * used as an `owl:sameAs` target. Keys mirror `ExternalIds` in the schema.
 */
export const EXTERNAL_ID_BASES = {
  pleiades: "https://pleiades.stoa.org/places/",
  wikidata: "http://www.wikidata.org/entity/",
  // best-effort: SNAP:DRGN URIs resolve under snapdrgn.net/id/
  snap: "https://snapdrgn.net/id/",
  // Oracc ids are project paths (e.g. "rinap/rinap1"); base + path.
  oracc: "http://oracc.org/",
  // CDLI artifact ids are P-numbers.
  cdli: "https://cdli.mpiwg-berlin.mpg.de/artifacts/",
} as const;

export type ExternalIdKind = keyof typeof EXTERNAL_ID_BASES;

/** Build the authority IRI for an external id, for use as an `owl:sameAs` target. */
export function externalIdToIri(kind: ExternalIdKind, id: string): string {
  return EXTERNAL_ID_BASES[kind] + id;
}

/**
 * Entity discriminator (`EntityType`) → CIDOC-CRM class (compact IRI).
 * `people` (a group/nation) maps to E74 Group; a single person to E21.
 */
export const TYPE_CLASS = {
  person: "crm:E21_Person",
  people: "crm:E74_Group",
  place: "crm:E53_Place",
  event: "crm:E5_Event",
  // No standard CIDOC class fits a deity cleanly; mint a stable kb: class.
  deity: "kb:Deity",
} as const satisfies Record<string, string>;

/**
 * Relationship `RelType` → project-minted `kb:` predicate. No single standard
 * ontology covers this domain-specific set cleanly, so we mint stable `kb:` terms.
 */
export const RELATION_PROP = {
  descent: "kb:descent",
  marriage: "kb:marriage",
  "tribal-membership": "kb:tribalMembership",
  conflict: "kb:conflict",
  alliance: "kb:alliance",
  covenant: "kb:covenant",
  succession: "kb:succession",
} as const satisfies Record<string, string>;

/**
 * `RelatedClaim.relation` → project-minted `kb:` predicate linking one claim to
 * another. CRMinf lacks direct contradicts/supports/refines predicates at claim
 * granularity, so we mint `kb:` terms (documented in the crosswalk).
 */
export const RELATED_PROP = {
  contradicts: "kb:contradicts",
  supports: "kb:supports",
  refines: "kb:refines",
} as const satisfies Record<string, string>;

/**
 * `Certainty` → belief-value IRI under `kb:belief/`. These are the discrete
 * values an I2 Belief (CRMinf) about a claim can carry — an ordinal-ish epistemic
 * scale from materially attested down to unattested. See the "belief scale"
 * section of `docs/crosswalk.md`.
 */
export const CERTAINTY_BELIEF = {
  attested: "kb:belief/attested", // materially / archaeologically attested
  textual: "kb:belief/textual", // asserted by a primary text
  traditional: "kb:belief/traditional", // held within a religious tradition
  debated: "kb:belief/debated", // contested among scholars
  unattested: "kb:belief/unattested", // no supporting evidence
} as const satisfies Record<string, string>;

/**
 * JSON-LD `@context`: prefixes + term definitions mapping authoring field names
 * and enum shorthands to ontology IRIs. Proven to expand cleanly by the
 * round-trip test in `tests/ontology-context.test.ts`.
 */
export const CONTEXT = {
  // prefixes
  ...NAMESPACES,

  // entity-type shorthands so `"@type": "person"` expands to crm:E21_Person, etc.
  ...TYPE_CLASS,

  // relationship + related-claim predicates (as @id-typed links)
  ...Object.fromEntries(
    Object.entries(RELATION_PROP).map(([, iri]) => [iri.slice(3), { "@id": iri, "@type": "@id" }]),
  ),
  ...Object.fromEntries(
    Object.entries(RELATED_PROP).map(([, iri]) => [iri.slice(3), { "@id": iri, "@type": "@id" }]),
  ),

  // descriptive fields
  name: "rdfs:label",
  aka: "skos:altLabel",
  summary: "dcterms:description",

  // factoid / claim fields
  statement: "rdf:value",
  assertedBy: { "@id": "prov:wasAttributedTo", "@type": "@id" },
  citations: { "@id": "prov:wasDerivedFrom", "@type": "@id" },
  tradition: "dcterms:subject",
  framework: { "@id": "kb:chronologyFramework", "@type": "@id" },
} as const;
