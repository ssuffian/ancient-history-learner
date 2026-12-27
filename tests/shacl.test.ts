import { describe, it, expect } from "vitest";
import type { KnowledgeBase, LoadedEntity } from "@/lib/content";
import type { Agent, Claim, Entity, Source } from "@/lib/schema";
import { emitDataset } from "@/lib/ontology/compile";
import { validateDataset, checkInvariants } from "@/lib/ontology/shacl";

type Node = Record<string, unknown>;
type Doc = { "@graph": Node[] };

const ISO = "2026-07-06T00:00:00.000Z";

// ---- small in-memory fixture (mirrors tests/compile.test.ts) ----
const davidClaim: Claim = {
  id: "david-fought-goliath",
  statement: "David fought Goliath.",
  provenance: "biblical",
  certainty: "attested",
  citations: [{ sourceId: "1sam", locus: "1 Sam 17" }],
  relatedClaims: [],
  assertedBy: "scholar:mccarter-1980",
};

const david: Entity = {
  type: "person",
  id: "david",
  name: "David",
  aka: [],
  summary: "Second king of Israel.",
  claims: [davidClaim],
  relationships: [],
  traditions: [],
  eras: [],
};

const davidLE: LoadedEntity = { entity: david, body: "", filePath: "david.mdx" };

const scholar: Agent = { id: "mccarter-1980", type: "scholar", name: "P. Kyle McCarter Jr." };
const source: Source = { id: "1sam", type: "biblical-text", reference: "1 Samuel" };

const fixtureKB = (): KnowledgeBase => ({
  entities: new Map([["david", davidLE]]),
  sources: new Map([["1sam", source]]),
  agents: new Map([["mccarter-1980", scholar]]),
  frameworks: new Map(),
  stories: new Map(),
  eras: new Map(),
});

// A well-formed dataset object (deep clone so tests can mutate freely).
const wellFormed = (): Doc =>
  JSON.parse(JSON.stringify(emitDataset(fixtureKB(), ISO)));

describe("validateDataset (SHACL)", () => {
  it("a well-formed dataset conforms and reports no results", async () => {
    const report = await validateDataset(wellFormed());
    expect(report.conforms).toBe(true);
    expect(report.results).toEqual([]);
  });

  it("a deity entity round-trips to RDF and passes SHACL", async () => {
    const yahweh: Entity = {
      type: "deity",
      id: "yahweh",
      name: "YHWH",
      aka: [],
      summary: "The God of Israel.",
      claims: [],
      relationships: [],
      eras: [],
      pantheon: "Israelite",
    };
    const kb: KnowledgeBase = {
      entities: new Map([["yahweh", { entity: yahweh, body: "", filePath: "yahweh.mdx" }]]),
      sources: new Map(),
      agents: new Map(),
      frameworks: new Map(),
      stories: new Map(),
      eras: new Map(),
    };
    const doc = JSON.parse(JSON.stringify(emitDataset(kb, ISO)));
    const report = await validateDataset(doc);
    expect(report.conforms).toBe(true);
    expect(report.results).toEqual([]);
  });

  it("catches a nanopub stripped of its np:hasProvenance graph", async () => {
    const doc = wellFormed();
    const np = doc["@graph"].find((n) => n["@type"] === "np:Nanopublication")!;
    expect(np).toBeDefined();
    delete np["np:hasProvenance"];

    const report = await validateDataset(doc);
    expect(report.conforms).toBe(false);
    expect(report.results.length).toBeGreaterThan(0);
    expect(report.results.join(" ")).toMatch(/hasProvenance|Provenance/i);
  });
});

describe("checkInvariants", () => {
  it("returns [] for a well-formed dataset", () => {
    expect(checkInvariants(wellFormed())).toEqual([]);
  });

  it("(#1) catches a nanopub missing np:hasProvenance", () => {
    const doc = wellFormed();
    const np = doc["@graph"].find((n) => n["@type"] === "np:Nanopublication")!;
    delete np["np:hasProvenance"];
    const violations = checkInvariants(doc);
    expect(violations.some((v) => v.includes("np:hasProvenance"))).toBe(true);
  });

  it("(#2) catches a dangling prov:wasAttributedTo agent with no agent node", () => {
    const doc = wellFormed();
    // Remove the emitted scholar agent node, leaving the attribution dangling.
    doc["@graph"] = doc["@graph"].filter(
      (n) => n["@id"] !== "kb:agent/mccarter-1980",
    );
    const violations = checkInvariants(doc);
    expect(
      violations.some(
        (v) => v.includes("kb:agent/mccarter-1980") && v.includes("no emitted agent node"),
      ),
    ).toBe(true);
  });

  it("(#2) does NOT flag conceptual system agents (biblical/tradition/project)", () => {
    const doc = wellFormed();
    const np = doc["@graph"].find((n) => n["@type"] === "np:Nanopublication")!;
    const prov = (np["np:hasProvenance"] as Doc)["@graph"][0];
    prov["prov:wasAttributedTo"] = { "@id": "kb:agent/biblical" };
    expect(checkInvariants(doc)).toEqual([]);
  });

  it("(#3) catches a dangling prov:wasDerivedFrom source with no source node", () => {
    const doc = wellFormed();
    doc["@graph"] = doc["@graph"].filter((n) => n["@id"] !== "kb:source/1sam");
    const violations = checkInvariants(doc);
    expect(
      violations.some(
        (v) => v.includes("kb:source/1sam") && v.includes("no emitted source node"),
      ),
    ).toBe(true);
  });

  it("(#4) catches duplicate nanopub @id", () => {
    const doc = wellFormed();
    const np = doc["@graph"].find((n) => n["@type"] === "np:Nanopublication")!;
    doc["@graph"].push(JSON.parse(JSON.stringify(np)));
    const violations = checkInvariants(doc);
    expect(violations.some((v) => v.includes("Duplicate nanopublication @id"))).toBe(true);
  });
});
