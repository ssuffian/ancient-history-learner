import { describe, it, expect } from "vitest";
import path from "node:path";
import { loadKnowledgeBase, type KnowledgeBase, type LoadedEntity } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildPeek } from "@/lib/projections/peek";
import { Entity } from "@/lib/schema";

const KINSHIP = path.join(__dirname, "fixtures/kinship");
const VALID = path.join(__dirname, "fixtures/valid");

/** Build an in-memory KnowledgeBase from a handful of raw entity records. */
function kbFrom(records: unknown[]): KnowledgeBase {
  const entities = new Map<string, LoadedEntity>();
  for (const raw of records) {
    const entity = Entity.parse(raw);
    entities.set(entity.id, { entity, body: "", filePath: `mem/${entity.id}` });
  }
  return {
    entities,
    sources: new Map(),
    agents: new Map(),
    frameworks: new Map(),
    stories: new Map(),
    eras: new Map(),
  };
}

describe("buildPeek", () => {
  it("returns null for an unknown id", async () => {
    const kb = await loadKnowledgeBase(KINSHIP);
    const g = buildGraph(kb);
    expect(buildPeek(kb, g, "nobody")).toBeNull();
  });

  it("builds the mini-profile shape for a person", async () => {
    const kb = await loadKnowledgeBase(KINSHIP);
    const g = buildGraph(kb);
    const peek = buildPeek(kb, g, "david");
    expect(peek).not.toBeNull();
    expect(peek!.id).toBe("david");
    expect(peek!.name).toBe("David");
    expect(peek!.type).toBe("person");
    expect(peek!.href).toBe("/people/david");
    expect(peek!.summary).toContain("king");
    expect(Array.isArray(peek!.eraChips)).toBe(true);
    expect(Array.isArray(peek!.stories)).toBe(true);
    // Each top connection carries id / name / gloss.
    for (const c of peek!.topConnections) {
      expect(typeof c.id).toBe("string");
      expect(typeof c.name).toBe("string");
      expect(typeof c.gloss).toBe("string");
      expect(c.gloss.length).toBeGreaterThan(0);
    }
  });

  it("ranks top connections by importanceOf of the target, capped at 3", async () => {
    const kb = await loadKnowledgeBase(KINSHIP);
    const g = buildGraph(kb);
    const peek = buildPeek(kb, g, "david");
    // david neighbours: jesse (out descent), solomon (in descent), hub (in alliance).
    // importance: hub (degree 5) > jesse (degree 3) > solomon (degree 2).
    expect(peek!.topConnections.map((c) => c.id)).toEqual(["hub", "jesse", "solomon"]);
    expect(peek!.topConnections.length).toBeLessThanOrEqual(3);
  });

  it("dedupes multi-edges to the same target into one connection", () => {
    const kb = kbFrom([
      {
        type: "person",
        id: "david",
        name: "David",
        summary: "King.",
        relationships: [
          { to: "saul", type: "conflict", label: "warred with" },
          { to: "saul", type: "marriage", label: "son-in-law of" },
        ],
      },
      { type: "person", id: "saul", name: "Saul", summary: "First king." },
    ]);
    const g = buildGraph(kb);
    const peek = buildPeek(kb, g, "david");
    const saulEntries = peek!.topConnections.filter((c) => c.id === "saul");
    expect(saulEntries.length).toBe(1);
  });

  it("works for an event entity", async () => {
    const kb = await loadKnowledgeBase(VALID);
    const g = buildGraph(kb);
    const peek = buildPeek(kb, g, "anointing-at-hebron");
    expect(peek).not.toBeNull();
    expect(peek!.type).toBe("event");
    expect(peek!.href).toBe("/events/anointing-at-hebron");
  });

  it("works for a deity entity", () => {
    const kb = kbFrom([
      {
        type: "deity",
        id: "yahweh",
        name: "YHWH",
        summary: "The God of Israel.",
        relationships: [{ to: "david", type: "covenant", label: "covenanted with" }],
      },
      { type: "person", id: "david", name: "David", summary: "King." },
    ]);
    const g = buildGraph(kb);
    const peek = buildPeek(kb, g, "yahweh");
    expect(peek).not.toBeNull();
    expect(peek!.type).toBe("deity");
    expect(peek!.href).toBe("/deities/yahweh");
    expect(peek!.topConnections.map((c) => c.id)).toContain("david");
  });
});
