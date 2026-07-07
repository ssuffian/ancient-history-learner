import { describe, it, expect } from "vitest";
import {
  Entity,
  Claim,
  DateRange,
  Source,
  AssertedBy,
  Agent,
  Framework,
  ExternalIds,
} from "@/lib/schema";

describe("schema", () => {
  it("parses a minimal valid person", () => {
    const p = Entity.parse({ type: "person", id: "david", name: "David", summary: "King." });
    expect(p.type).toBe("person");
    expect(p.claims).toEqual([]);        // defaulted
    expect(p.relationships).toEqual([]); // defaulted
  });

  it("rejects an unknown entity type", () => {
    expect(() => Entity.parse({ type: "angel", id: "x", name: "X", summary: "s" })).toThrow();
  });

  it("requires provenance and certainty on a claim", () => {
    expect(() => Claim.parse({ statement: "s" })).toThrow();
    const c = Claim.parse({ statement: "s", provenance: "biblical", certainty: "textual" });
    expect(c.citations).toEqual([]);
  });

  it("rejects a DateRange where from > to", () => {
    expect(() => DateRange.parse({ from: -900, to: -1000 })).toThrow();
    expect(DateRange.parse({ from: -1000, to: -900 }).from).toBe(-1000);
  });

  it("requires date + lane on an event", () => {
    expect(() => Entity.parse({ type: "event", id: "e", name: "E", summary: "s" })).toThrow();
    const e = Entity.parse({
      type: "event", id: "e", name: "E", summary: "s",
      lane: "israelites", date: { default: { from: -1050, to: -1010 } },
    });
    expect(e.type === "event" && e.lane).toBe("israelites");
  });

  it("parses a source", () => {
    const s = Source.parse({ id: "1sam", type: "biblical-text", reference: "1 Samuel" });
    expect(s.id).toBe("1sam");
  });

  it("accepts every valid assertedBy value", () => {
    for (const v of [
      "biblical",
      "ai-synthesis",
      "project",
      "tradition:islamic",
      "tradition:jewish",
      "scholar:finkelstein-silberman-2001",
    ]) {
      expect(AssertedBy.parse(v)).toBe(v);
    }
  });

  it("rejects invalid assertedBy values", () => {
    for (const v of ["scholar:", "tradition:zoroastrian", "random", "Scholar:Foo"]) {
      expect(() => AssertedBy.parse(v)).toThrow();
    }
  });

  it("parses a claim without assertedBy and without id (backward-compat)", () => {
    const c = Claim.parse({ statement: "s", provenance: "biblical", certainty: "textual" });
    expect(c.id).toBeUndefined();
    expect(c.assertedBy).toBeUndefined();
  });

  it("parses a claim with assertedBy and framework and preserves them", () => {
    const c = Claim.parse({
      statement: "s",
      provenance: "scholarly",
      certainty: "debated",
      assertedBy: "scholar:finkelstein-silberman-2001",
      framework: "low-chronology",
    });
    expect(c.assertedBy).toBe("scholar:finkelstein-silberman-2001");
    expect(c.framework).toBe("low-chronology");
  });

  it("parses a valid scholar agent and rejects an unknown type", () => {
    const a = Agent.parse({ id: "finkelstein", type: "scholar", name: "Israel Finkelstein" });
    expect(a.type).toBe("scholar");
    expect(() =>
      Agent.parse({ id: "x", type: "author", name: "X" }),
    ).toThrow();
  });

  it("parses a framework with and without sourceRef", () => {
    const withRef = Framework.parse({
      id: "low-chronology",
      label: "Low Chronology",
      description: "Finkelstein's dating.",
      sourceRef: "finkelstein-silberman-2001",
    });
    expect(withRef.sourceRef).toBe("finkelstein-silberman-2001");
    const withoutRef = Framework.parse({
      id: "biblical-chronology",
      label: "Biblical Chronology",
      description: "Traditional dating.",
    });
    expect(withoutRef.sourceRef).toBeUndefined();
  });

  it("parses externalIds on an entity and strips unknown keys", () => {
    const p = Entity.parse({
      type: "person",
      id: "david",
      name: "David",
      summary: "King.",
      externalIds: { pleiades: "727166", wikidata: "Q170485" },
    });
    expect(p.type === "person" && p.externalIds).toEqual({
      pleiades: "727166",
      wikidata: "Q170485",
    });
    // Unknown external-id keys are stripped (Zod object default strips unknown keys).
    const e = ExternalIds.parse({ pleiades: "1", bogus: "x" });
    expect(e).toEqual({ pleiades: "1" });
  });

  it("accepts modernIdentification as a Claim object or a plain string", () => {
    const asString = Entity.parse({
      type: "place",
      id: "lachish",
      name: "Lachish",
      summary: "City.",
      modernIdentification: "Tell ed-Duweir",
    });
    expect(asString.type === "place" && asString.modernIdentification).toBe("Tell ed-Duweir");
    const asClaim = Entity.parse({
      type: "place",
      id: "ai",
      name: "Ai",
      summary: "City.",
      modernIdentification: {
        statement: "Identified with et-Tell.",
        provenance: "scholarly",
        certainty: "debated",
      },
    });
    expect(
      asClaim.type === "place" &&
        typeof asClaim.modernIdentification === "object" &&
        asClaim.modernIdentification?.statement,
    ).toBe("Identified with et-Tell.");
  });

  it("parses a source with agent and externalIds", () => {
    const s = Source.parse({
      id: "finkelstein-silberman-2001",
      type: "scholarly-work",
      reference: "The Bible Unearthed",
      agent: "finkelstein",
      externalIds: { wikidata: "Q123" },
    });
    expect(s.agent).toBe("finkelstein");
    expect(s.externalIds).toEqual({ wikidata: "Q123" });
  });
});
