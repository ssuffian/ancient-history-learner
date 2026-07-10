/**
 * RDF nanopublication compiler.
 *
 * Compiles a loaded {@link KnowledgeBase} into a JSON-LD dataset where each
 * claim is a nanopublication (assertion / provenance / publication-info named
 * graphs) and each entity/agent/framework/source is a typed node built on the
 * formal vocabulary in `./context`.
 *
 * All `compile*`/`emit*` functions here are PURE: no file IO and no `new
 * Date()` — the `isoDate` is passed in so output is deterministic and testable.
 * Only `scripts/compile-rdf.ts` performs IO and supplies the timestamp.
 */
import type { KnowledgeBase, LoadedEntity, LoadedStory, LoadedEra } from "../content";
import type { Agent, Claim, ExternalIds, Framework, Relationship, Source } from "../schema";
import {
  CERTAINTY_BELIEF,
  externalIdToIri,
  type ExternalIdKind,
  RELATED_PROP,
  RELATION_PROP,
  TYPE_CLASS,
  CONTEXT,
} from "./context";

// ---- IRI helpers (compact IRIs against the kb: base in NAMESPACES) ----

export const entityIri = (id: string): string => `kb:${id}`;
export const claimIri = (id: string): string => `kb:claim/${id}`;
export const npIri = (id: string): string => `kb:np/${id}`;
export const sourceIri = (id: string): string => `kb:source/${id}`;
export const frameworkIri = (id: string): string => `kb:framework/${id}`;
export const storyIri = (id: string): string => `kb:story/${id}`;
export const eraIri = (id: string): string => `kb:era/${id}`;

/**
 * Map a factoid `assertedBy` token to an agent IRI.
 * `scholar:x` → `kb:agent/x`; everything else keeps its token with `:`→`/`
 * (`tradition:jewish` → `kb:agent/tradition/jewish`, `biblical` → `kb:agent/biblical`).
 */
export function agentIri(assertedBy: string): string {
  if (assertedBy.startsWith("scholar:")) {
    return `kb:agent/${assertedBy.slice("scholar:".length)}`;
  }
  return `kb:agent/${assertedBy.replace(/:/g, "/")}`;
}

/** IRI for a stored agent record (by its id). */
const agentNodeIri = (id: string): string => `kb:agent/${id}`;

// ---- external-id → owl:sameAs helper ----

function sameAs(externalIds: ExternalIds | undefined): string[] {
  if (!externalIds) return [];
  return (Object.entries(externalIds) as [ExternalIdKind, string | undefined][])
    .filter(([, id]) => id != null)
    .map(([kind, id]) => externalIdToIri(kind, id as string));
}

/** Claim ids are optional in the schema but required to mint stable IRIs. */
function requireClaimId(claim: Claim, ownerId: string): string {
  if (!claim.id) {
    throw new Error(
      `Claim on "${ownerId}" is missing an id (needed to mint its nanopublication IRI): ${claim.statement}`,
    );
  }
  return claim.id;
}

// ---- entity nodes ----

/** Compile a loaded entity into a typed CIDOC-CRM JSON-LD node. */
export function compileEntityNode(le: LoadedEntity): object {
  const e = le.entity;
  const node: Record<string, unknown> = {
    "@id": entityIri(e.id),
    "@type": TYPE_CLASS[e.type],
    "rdfs:label": e.name,
    "dcterms:description": e.summary,
  };
  if (e.aka.length > 0) node["skos:altLabel"] = e.aka;
  const same = sameAs(e.externalIds);
  if (same.length > 0) node["owl:sameAs"] = same;
  return node;
}

// ---- nanopublications ----

function assertionNode(ownerId: string, claim: Claim): Record<string, unknown> {
  const id = requireClaimId(claim, ownerId);
  const node: Record<string, unknown> = {
    "@id": claimIri(id),
    "@type": "crm:E13_Attribute_Assignment",
    "rdf:value": claim.statement,
    "crm:P140_assigned_attribute_to": { "@id": entityIri(ownerId) },
  };
  if (claim.tradition) node["dcterms:subject"] = claim.tradition;
  return node;
}

/**
 * Claim-to-claim links: for each `relatedClaims` entry, a sibling assertion node
 * `{ claimIri(id) --RELATED_PROP[relation]--> claimIri(entry.claim) }`. Kept as
 * separate nodes (same `@id` as the E13 assertion) so contradictions/supports/
 * refines survive into the RDF instead of being silently dropped.
 */
function relatedClaimNodes(ownerId: string, claim: Claim): Record<string, unknown>[] {
  if (claim.relatedClaims.length === 0) return [];
  const id = requireClaimId(claim, ownerId);
  return claim.relatedClaims.map((entry) => ({
    "@id": claimIri(id),
    [RELATED_PROP[entry.relation]]: { "@id": claimIri(entry.claim) },
  }));
}

function provenanceNode(ownerId: string, claim: Claim): Record<string, unknown> {
  const id = requireClaimId(claim, ownerId);
  const node: Record<string, unknown> = {
    "@id": claimIri(id),
    "crminf:belief": { "@id": CERTAINTY_BELIEF[claim.certainty] },
  };
  if (claim.assertedBy) node["prov:wasAttributedTo"] = { "@id": agentIri(claim.assertedBy) };
  if (claim.citations.length > 0) {
    node["prov:wasDerivedFrom"] = claim.citations.map((c) => ({ "@id": sourceIri(c.sourceId) }));
  }
  if (claim.framework) node["kb:chronologyFramework"] = { "@id": frameworkIri(claim.framework) };
  return node;
}

function pubinfoNode(claim: Claim, ownerId: string, isoDate: string): Record<string, unknown> {
  const id = requireClaimId(claim, ownerId);
  return {
    "@id": npIri(id),
    "dcterms:creator": { "@id": "kb:agent/project" },
    "dcterms:created": isoDate,
  };
}

/**
 * Compile a single claim into a nanopublication with assertion / provenance /
 * publication-info named graphs. `extraAssertions` lets callers add further
 * triples (e.g. a relationship edge) into the assertion graph.
 */
export function compileClaimNanopub(
  ownerId: string,
  claim: Claim,
  isoDate: string,
  extraAssertions: object[] = [],
): object {
  const id = requireClaimId(claim, ownerId);
  return {
    "@id": npIri(id),
    "@type": "np:Nanopublication",
    "np:hasAssertion": {
      "@id": `kb:assertion/${id}`,
      "@graph": [
        assertionNode(ownerId, claim),
        ...relatedClaimNodes(ownerId, claim),
        ...extraAssertions,
      ],
    },
    "np:hasProvenance": {
      "@id": `kb:provenance/${id}`,
      "@graph": [provenanceNode(ownerId, claim)],
    },
    "np:hasPublicationInfo": {
      "@id": `kb:pubinfo/${id}`,
      "@graph": [pubinfoNode(claim, ownerId, isoDate)],
    },
  };
}

/**
 * Compile every claim on a relationship edge into a nanopublication. The
 * assertion graph additionally expresses the edge itself as a direct triple
 * `ownerId --RELATION_PROP[type]--> rel.to`.
 */
export function compileRelationshipNanopubs(
  ownerId: string,
  rel: Relationship,
  isoDate: string,
): object[] {
  const edge = {
    "@id": entityIri(ownerId),
    [RELATION_PROP[rel.type]]: { "@id": entityIri(rel.to) },
  };
  return rel.claims.map((claim) => compileClaimNanopub(ownerId, claim, isoDate, [edge]));
}

/**
 * All nanopublications across the KB: direct entity claims, relationship-edge
 * claims, and place `modernIdentification` claims.
 */
export function compileToNanopubs(kb: KnowledgeBase, isoDate: string): object[] {
  const nps: object[] = [];
  for (const le of kb.entities.values()) {
    const e = le.entity;
    for (const claim of e.claims) {
      nps.push(compileClaimNanopub(e.id, claim, isoDate));
    }
    for (const rel of e.relationships) {
      nps.push(...compileRelationshipNanopubs(e.id, rel, isoDate));
    }
    if (e.type === "place" && e.modernIdentification && typeof e.modernIdentification !== "string") {
      nps.push(compileClaimNanopub(e.id, e.modernIdentification, isoDate));
    }
  }
  return nps;
}

// ---- agent / framework / source nodes ----

function compileAgentNode(agent: Agent): object {
  const node: Record<string, unknown> = {
    "@id": agentNodeIri(agent.id),
    "@type": "prov:Agent",
    "rdfs:label": agent.name,
  };
  const same = sameAs(agent.externalIds);
  if (same.length > 0) node["owl:sameAs"] = same;
  return node;
}

function compileFrameworkNode(fw: Framework): object {
  return {
    "@id": frameworkIri(fw.id),
    "rdfs:label": fw.label,
    "dcterms:description": fw.description,
  };
}

function compileSourceNode(source: Source): object {
  const node: Record<string, unknown> = {
    "@id": sourceIri(source.id),
    "rdfs:label": source.reference,
  };
  const same = sameAs(source.externalIds);
  if (same.length > 0) node["owl:sameAs"] = same;
  return node;
}

// ---- story nodes ----

/**
 * Compile a curated {@link LoadedStory} into a single lightweight `kb:Story`
 * node. A story carries NO claims and mints NO nanopublications: it is editorial
 * framing. Scene and cast references preserve authoring order as array order.
 */
export function compileStoryNode(ls: LoadedStory): object {
  const s = ls.story;
  const node: Record<string, unknown> = {
    "@id": storyIri(s.id),
    "@type": "kb:Story",
    "rdfs:label": s.title,
    "dcterms:description": s.hook,
  };
  if (s.scenes.length > 0)
    node["kb:hasScene"] = s.scenes.map((eventId) => ({ "@id": entityIri(eventId) }));
  if (s.cast.length > 0)
    node["kb:hasCastMember"] = s.cast.map((m) => ({ "@id": entityIri(m.entity) }));
  return node;
}

// ---- era nodes ----

/**
 * Compile a curated {@link LoadedEra} into a single lightweight `kb:Era` node.
 * Like a story, an era carries NO claims and mints NO nanopublications: it is
 * editorial framing over the historical spine. Membership is NOT asserted here
 * (it is computable in projections).
 */
export function compileEraNode(lera: LoadedEra): object {
  const e = lera.era;
  return {
    "@id": eraIri(e.id),
    "@type": "kb:Era",
    "rdfs:label": e.title,
    "dcterms:description": e.hook,
    "kb:from": e.from,
    "kb:to": e.to,
    "kb:dating": e.dating,
  };
}

// ---- dataset ----

/** Assemble the full JSON-LD dataset: context + all nodes and nanopublications. */
export function emitDataset(kb: KnowledgeBase, isoDate: string): object {
  const graph: object[] = [
    ...[...kb.entities.values()].map(compileEntityNode),
    ...compileToNanopubs(kb, isoDate),
    ...[...kb.agents.values()].map(compileAgentNode),
    ...[...kb.frameworks.values()].map(compileFrameworkNode),
    ...[...kb.sources.values()].map(compileSourceNode),
    ...[...kb.stories.values()].map(compileStoryNode),
    ...[...kb.eras.values()].map(compileEraNode),
  ];
  return { "@context": CONTEXT, "@graph": graph };
}
