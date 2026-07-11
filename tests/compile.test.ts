import { describe, it, expect } from "vitest";
import * as jsonld from "jsonld";
import type { KnowledgeBase, LoadedEntity, LoadedStory, LoadedEra } from "@/lib/content";
import type { Agent, Claim, Entity, Era, Source, Story } from "@/lib/schema";
import {
  CERTAINTY_BELIEF,
  RELATED_PROP,
  RELATION_PROP,
  TYPE_CLASS,
  externalIdToIri,
} from "@/lib/ontology/context";
import {
  agentIri,
  claimIri,
  compileClaimNanopub,
  compileEntityNode,
  compileEraNode,
  compileRelationshipNanopubs,
  compileStoryNode,
  compileToNanopubs,
  emitDataset,
  entityIri,
  eraIri,
  npIri,
  sourceIri,
  storyIri,
} from "@/lib/ontology/compile";

const ISO = "2026-07-06T00:00:00.000Z";

// ---- small in-memory fixture ----
const davidClaim: Claim = {
  id: "david-fought-goliath",
  statement: "David fought Goliath.",
  provenance: "biblical",
  certainty: "attested",
  citations: [{ sourceId: "1sam", locus: "1 Sam 17" }],
  relatedClaims: [],
  assertedBy: "scholar:mccarter-1980",
};

// A claim that links to another claim via relatedClaims (Fix 1).
const davidMaximalistClaim: Claim = {
  id: "david-maximalist",
  statement: "David ruled a substantial united monarchy.",
  provenance: "scholarly",
  certainty: "debated",
  citations: [],
  relatedClaims: [{ relation: "contradicts", claim: "david-minimalist" }],
};

// A claim carried on a relationship edge.
const davidSaulClaim: Claim = {
  id: "david-succeeded-saul",
  statement: "David succeeded Saul as king.",
  provenance: "biblical",
  certainty: "textual",
  citations: [],
  relatedClaims: [],
};

const david: Entity = {
  type: "person",
  id: "david",
  name: "David",
  aka: ["David the King"],
  summary: "Second king of Israel.",
  externalIds: { pleiades: "678405", wikidata: "Q41370" },
  claims: [davidClaim, davidMaximalistClaim],
  relationships: [
    { to: "saul", type: "succession", label: "succeeded", claims: [davidSaulClaim] },
  ],
  traditions: [],
  eras: [],
};

const davidLE: LoadedEntity = { entity: david, body: "", filePath: "david.mdx" };

// A place with a modernIdentification claim (a Claim, not a string).
const bethlehemModernId: Claim = {
  id: "bethlehem-modern-id",
  statement: "Bethlehem is identified with modern Bayt Lahm.",
  provenance: "scholarly",
  certainty: "debated",
  citations: [],
  relatedClaims: [],
};

const bethlehem: Entity = {
  type: "place",
  id: "bethlehem",
  name: "Bethlehem",
  aka: [],
  summary: "Town in Judah.",
  claims: [],
  relationships: [],
  eras: [],
  modernIdentification: bethlehemModernId,
};

const bethlehemLE: LoadedEntity = { entity: bethlehem, body: "", filePath: "bethlehem.mdx" };

const scholar: Agent = {
  id: "mccarter-1980",
  type: "scholar",
  name: "P. Kyle McCarter Jr.",
};

const source: Source = {
  id: "1sam",
  type: "biblical-text",
  reference: "1 Samuel",
};

const anointingStory: Story = {
  type: "story",
  id: "anointing-story",
  title: "The Anointing of David",
  hook: "A shepherd becomes a king.",
  cast: [
    { entity: "david", role: "the anointed king" },
    { entity: "saul", role: "the predecessor" },
  ],
  scenes: ["anointing-at-hebron", "coronation"],
};

const anointingStoryLE: LoadedStory = {
  story: anointingStory,
  body: "The elders anoint David.",
  filePath: "anointing-story.mdx",
};

const unitedMonarchyEra: Era = {
  type: "era",
  id: "united-monarchy",
  title: "The United Monarchy",
  hook: "Saul, David, and Solomon.",
  from: -1020,
  to: -930,
  dating: "debated",
  order: 2,
};

const unitedMonarchyEraLE: LoadedEra = {
  era: unitedMonarchyEra,
  body: "The kingdom under one crown.",
  filePath: "united-monarchy.mdx",
};

const fixtureKB = (): KnowledgeBase => ({
  entities: new Map([
    ["david", davidLE],
    ["bethlehem", bethlehemLE],
  ]),
  sources: new Map([["1sam", source]]),
  agents: new Map([["mccarter-1980", scholar]]),
  frameworks: new Map(),
  stories: new Map([["anointing-story", anointingStoryLE]]),
  eras: new Map([["united-monarchy", unitedMonarchyEraLE]]),
});

describe("IRI helpers", () => {
  it("builds entity/claim/np/source IRIs with the kb: base", () => {
    expect(entityIri("david")).toBe("kb:david");
    expect(claimIri("c1")).toBe("kb:claim/c1");
    expect(npIri("c1")).toBe("kb:np/c1");
    expect(sourceIri("1sam")).toBe("kb:source/1sam");
  });
  it("maps agent tokens to agent IRIs", () => {
    expect(agentIri("scholar:mccarter-1980")).toBe("kb:agent/mccarter-1980");
    expect(agentIri("biblical")).toBe("kb:agent/biblical");
    expect(agentIri("project")).toBe("kb:agent/project");
    expect(agentIri("ai-synthesis")).toBe("kb:agent/ai-synthesis");
    expect(agentIri("tradition:jewish")).toBe("kb:agent/tradition/jewish");
  });
});

describe("compileEntityNode", () => {
  it("emits the CRM class and an owl:sameAs with expanded authority IRIs", () => {
    const node = compileEntityNode(davidLE) as Record<string, unknown>;
    expect(node["@id"]).toBe("kb:david");
    expect(node["@type"]).toBe(TYPE_CLASS.person);
    expect(node["rdfs:label"]).toBe("David");
    expect(node["skos:altLabel"]).toEqual(["David the King"]);
    expect(node["dcterms:description"]).toBe("Second king of Israel.");
    expect(node["owl:sameAs"]).toEqual([
      externalIdToIri("pleiades", "678405"),
      externalIdToIri("wikidata", "Q41370"),
    ]);
  });
});

describe("compileClaimNanopub", () => {
  it("returns all three named graphs", () => {
    const np = compileClaimNanopub("david", davidClaim, ISO) as Record<string, any>;
    expect(np["@id"]).toBe(npIri("david-fought-goliath"));
    expect(np["@type"]).toBe("np:Nanopublication");
    expect(np["np:hasAssertion"]["@graph"]).toBeDefined();
    expect(np["np:hasProvenance"]["@graph"]).toBeDefined();
    expect(np["np:hasPublicationInfo"]["@graph"]).toBeDefined();
  });
  it("provenance carries attribution, derivation and belief", () => {
    const np = compileClaimNanopub("david", davidClaim, ISO) as Record<string, any>;
    const prov = np["np:hasProvenance"]["@graph"][0];
    expect(prov["prov:wasAttributedTo"]).toEqual({ "@id": "kb:agent/mccarter-1980" });
    expect(prov["prov:wasDerivedFrom"]).toEqual([{ "@id": "kb:source/1sam" }]);
    expect(prov["crminf:belief"]).toEqual({ "@id": CERTAINTY_BELIEF.attested });
  });
  it("assertion links the claim to its owning entity", () => {
    const np = compileClaimNanopub("david", davidClaim, ISO) as Record<string, any>;
    const assertion = np["np:hasAssertion"]["@graph"][0];
    expect(assertion["@type"]).toBe("crm:E13_Attribute_Assignment");
    expect(assertion["rdf:value"]).toBe("David fought Goliath.");
    expect(assertion["crm:P140_assigned_attribute_to"]).toEqual({ "@id": "kb:david" });
  });
  it("is deterministic given a fixed isoDate", () => {
    const a = compileClaimNanopub("david", davidClaim, ISO);
    const b = compileClaimNanopub("david", davidClaim, ISO);
    expect(a).toEqual(b);
  });
});

describe("compileToNanopubs", () => {
  it("produces exactly one nanopub per claim in the KB", () => {
    // david: 2 direct claims + 1 relationship claim; bethlehem: 1 modernIdentification claim.
    const nps = compileToNanopubs(fixtureKB(), ISO);
    expect(nps).toHaveLength(4);
  });

  it("emits exactly one nanopub for a place modernIdentification claim", () => {
    const nps = compileToNanopubs(fixtureKB(), ISO) as Record<string, any>[];
    const modernIdNps = nps.filter((np) => np["@id"] === npIri("bethlehem-modern-id"));
    expect(modernIdNps).toHaveLength(1);
  });
});

describe("compileRelationshipNanopubs", () => {
  const rel = david.relationships[0];

  it("emits one nanopub per relationship claim", () => {
    const nps = compileRelationshipNanopubs("david", rel, ISO) as Record<string, any>[];
    expect(nps).toHaveLength(1);
    expect(nps[0]["@id"]).toBe(npIri("david-succeeded-saul"));
  });

  it("expresses the edge predicate linking owner → rel.to in the assertion graph", () => {
    const np = compileRelationshipNanopubs("david", rel, ISO)[0] as Record<string, any>;
    const graph = np["np:hasAssertion"]["@graph"] as Record<string, any>[];
    const edge = graph.find((n) => n["@id"] === entityIri("david") && RELATION_PROP[rel.type] in n);
    expect(edge).toBeDefined();
    expect(edge![RELATION_PROP[rel.type]]).toEqual({ "@id": entityIri("saul") });
  });
});

describe("relatedClaims (Fix 1)", () => {
  it("emits the RELATED_PROP triple to the target claim IRI", () => {
    const np = compileClaimNanopub("david", davidMaximalistClaim, ISO) as Record<string, any>;
    const graph = np["np:hasAssertion"]["@graph"] as Record<string, any>[];
    const related = graph.find(
      (n) => n["@id"] === claimIri("david-maximalist") && RELATED_PROP.contradicts in n,
    );
    expect(related).toBeDefined();
    expect(related![RELATED_PROP.contradicts]).toEqual({ "@id": claimIri("david-minimalist") });
  });

  it("emits no related-claim node when relatedClaims is empty", () => {
    const np = compileClaimNanopub("david", davidClaim, ISO) as Record<string, any>;
    const graph = np["np:hasAssertion"]["@graph"] as Record<string, any>[];
    const related = graph.filter((n) => RELATED_PROP.contradicts in n);
    expect(related).toHaveLength(0);
  });
});

describe("compileStoryNode", () => {
  it("emits a lightweight kb:Story node with ordered scene and cast refs", () => {
    const node = compileStoryNode(anointingStoryLE) as Record<string, any>;
    expect(node["@id"]).toBe(storyIri("anointing-story"));
    expect(node["@type"]).toBe("kb:Story");
    expect(node["rdfs:label"]).toBe("The Anointing of David");
    expect(node["dcterms:description"]).toBe("A shepherd becomes a king.");
    expect(node["kb:hasScene"]).toEqual([
      { "@id": entityIri("anointing-at-hebron") },
      { "@id": entityIri("coronation") },
    ]);
    expect(node["kb:hasCastMember"]).toEqual([
      { "@id": entityIri("david") },
      { "@id": entityIri("saul") },
    ]);
  });

  it("is not a nanopublication (introduces no nanopubs)", () => {
    const before = compileToNanopubs(fixtureKB(), ISO).length;
    // david: 2 direct + 1 relationship; bethlehem: 1 modernIdentification = 4, story adds none.
    expect(before).toBe(4);
  });
});

describe("compileEraNode", () => {
  it("emits a lightweight kb:Era node with label, range and dating", () => {
    const node = compileEraNode(unitedMonarchyEraLE) as Record<string, any>;
    expect(node["@id"]).toBe(eraIri("united-monarchy"));
    expect(node["@type"]).toBe("kb:Era");
    expect(node["rdfs:label"]).toBe("The United Monarchy");
    expect(node["dcterms:description"]).toBe("Saul, David, and Solomon.");
    expect(node["kb:from"]).toBe(-1020);
    expect(node["kb:to"]).toBe(-930);
    expect(node["kb:dating"]).toBe("debated");
  });

  it("is not a nanopublication (introduces no nanopubs)", () => {
    // david: 2 direct + 1 relationship; bethlehem: 1 modernIdentification = 4, era adds none.
    expect(compileToNanopubs(fixtureKB(), ISO)).toHaveLength(4);
  });
});

describe("compileEntityNode (deity)", () => {
  it("emits the kb:Deity class with a label and description", () => {
    const yahweh: Entity = {
      type: "deity",
      id: "yahweh",
      name: "YHWH",
      aka: [],
      summary: "The God of Israel.",
      claims: [],
      relationships: [],
      eras: [],
      domain: "covenant",
      pantheon: "Israelite",
    };
    const node = compileEntityNode({ entity: yahweh, body: "", filePath: "yahweh.mdx" }) as Record<
      string,
      unknown
    >;
    expect(node["@id"]).toBe(entityIri("yahweh"));
    expect(node["@type"]).toBe(TYPE_CLASS.deity);
    expect(node["rdfs:label"]).toBe("YHWH");
    expect(node["dcterms:description"]).toBe("The God of Israel.");
  });
});

describe("emitDataset round-trip", () => {
  it("expands to a non-empty array without throwing", async () => {
    const dataset = emitDataset(fixtureKB(), ISO);
    const expanded = await jsonld.expand(dataset as jsonld.JsonLdDocument);
    expect(Array.isArray(expanded)).toBe(true);
    expect(expanded.length).toBeGreaterThan(0);
  });

  it("includes the story node in the assembled dataset", () => {
    const dataset = emitDataset(fixtureKB(), ISO) as Record<string, any>;
    const storyNode = (dataset["@graph"] as Record<string, any>[]).find(
      (n) => n["@id"] === storyIri("anointing-story"),
    );
    expect(storyNode).toBeDefined();
    expect(storyNode!["@type"]).toBe("kb:Story");
  });

  it("includes the era node in the assembled dataset", () => {
    const dataset = emitDataset(fixtureKB(), ISO) as Record<string, any>;
    const eraNode = (dataset["@graph"] as Record<string, any>[]).find(
      (n) => n["@id"] === eraIri("united-monarchy"),
    );
    expect(eraNode).toBeDefined();
    expect(eraNode!["@type"]).toBe("kb:Era");
  });
});
