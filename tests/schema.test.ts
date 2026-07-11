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
  Story,
  Era,
  Relationship,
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

  it("accepts an optional tagline on an entity", () => {
    const p = Entity.parse({
      type: "person",
      id: "david",
      name: "David",
      summary: "King.",
      tagline: "The shepherd who became king.",
    });
    expect(p.tagline).toBe("The shepherd who became king.");
    const without = Entity.parse({ type: "person", id: "saul", name: "Saul", summary: "King." });
    expect(without.tagline).toBeUndefined();
  });

  it("parses a valid story and defaults cast/scenes", () => {
    const s = Story.parse({
      type: "story",
      id: "david-goliath",
      title: "David & Goliath",
      hook: "A shepherd, a giant, one stone.",
    });
    expect(s.type).toBe("story");
    expect(s.cast).toEqual([]);
    expect(s.scenes).toEqual([]);
  });

  it("rejects a story missing title or hook", () => {
    expect(() => Story.parse({ type: "story", id: "x", hook: "h" })).toThrow();
    expect(() => Story.parse({ type: "story", id: "x", title: "t" })).toThrow();
  });

  it("requires entity and role on a cast member", () => {
    expect(() =>
      Story.parse({
        type: "story",
        id: "x",
        title: "T",
        hook: "H",
        cast: [{ entity: "david" }],
      }),
    ).toThrow();
    const ok = Story.parse({
      type: "story",
      id: "x",
      title: "T",
      hook: "H",
      cast: [{ entity: "david", role: "hero" }],
      scenes: ["s1", "s2"],
    });
    expect(ok.cast[0].role).toBe("hero");
    expect(ok.scenes).toEqual(["s1", "s2"]);
  });

  it("parses a valid era and defaults byFramework as undefined", () => {
    const e = Era.parse({
      type: "era",
      id: "judges",
      title: "The Judges",
      hook: "Cycles of apostasy and deliverance.",
      from: -1200,
      to: -1020,
      dating: "traditional",
      order: 2,
    });
    expect(e.type).toBe("era");
    expect(e.from).toBe(-1200);
    expect(e.to).toBe(-1020);
    expect(e.byFramework).toBeUndefined();
  });

  it("rejects an era where from > to", () => {
    expect(() =>
      Era.parse({
        type: "era",
        id: "x",
        title: "X",
        hook: "h",
        from: -900,
        to: -1000,
        dating: "anchored",
        order: 1,
      }),
    ).toThrow();
  });

  it("rejects an era with a bad dating value", () => {
    expect(() =>
      Era.parse({
        type: "era",
        id: "x",
        title: "X",
        hook: "h",
        from: -1000,
        to: -900,
        dating: "legendary",
        order: 1,
      }),
    ).toThrow();
  });

  it("accepts byFramework date ranges on an era", () => {
    const e = Era.parse({
      type: "era",
      id: "united-monarchy",
      title: "The United Monarchy",
      hook: "Saul, David, Solomon.",
      from: -1050,
      to: -930,
      byFramework: { "low-chronology": { from: -1000, to: -900 } },
      dating: "debated",
      order: 3,
    });
    expect(e.byFramework?.["low-chronology"]).toEqual({ from: -1000, to: -900 });
  });

  it("accepts an eras override array on an entity and defaults it to empty", () => {
    const withEras = Entity.parse({
      type: "person",
      id: "gideon",
      name: "Gideon",
      summary: "A judge.",
      eras: ["judges"],
    });
    expect(withEras.type === "person" && withEras.eras).toEqual(["judges"]);
    const without = Entity.parse({ type: "person", id: "saul", name: "Saul", summary: "King." });
    expect(without.eras).toEqual([]);
  });

  it("parses a deity entity with domain and pantheon", () => {
    const d = Entity.parse({
      type: "deity",
      id: "yahweh",
      name: "YHWH",
      summary: "The God of Israel.",
      domain: "covenant, storm",
      pantheon: "Israelite",
    });
    expect(d.type).toBe("deity");
    expect(d.type === "deity" && d.domain).toBe("covenant, storm");
    expect(d.type === "deity" && d.pantheon).toBe("Israelite");
    expect(d.claims).toEqual([]); // defaulted like every other entity
    expect(d.relationships).toEqual([]);
  });

  it("parses a deity without domain/pantheon (both optional)", () => {
    const d = Entity.parse({ type: "deity", id: "el", name: "El", summary: "Head of the pantheon." });
    expect(d.type === "deity" && d.domain).toBeUndefined();
    expect(d.type === "deity" && d.pantheon).toBeUndefined();
  });

  it("parses a kinship field on a descent relationship", () => {
    const r = Relationship.parse({ to: "jesse", type: "descent", kinship: "father" });
    expect(r.kinship).toBe("father");
    const p = Entity.parse({
      type: "person",
      id: "david",
      name: "David",
      summary: "King.",
      relationships: [{ to: "jesse", type: "descent", kinship: "father" }],
    });
    expect(p.relationships[0].kinship).toBe("father");
  });

  it("defaults kinship to undefined and rejects an unknown kinship value", () => {
    const r = Relationship.parse({ to: "saul", type: "succession" });
    expect(r.kinship).toBeUndefined();
    expect(() => Relationship.parse({ to: "x", type: "descent", kinship: "uncle" })).toThrow();
  });

  it("enforces prominence bounds 1..5 and rejects 0 and 6", () => {
    expect(() =>
      Entity.parse({ type: "person", id: "d", name: "D", summary: "s", prominence: 0 }),
    ).toThrow();
    expect(() =>
      Entity.parse({ type: "person", id: "d", name: "D", summary: "s", prominence: 6 }),
    ).toThrow();
    const ok = Entity.parse({ type: "person", id: "d", name: "D", summary: "s", prominence: 5 });
    expect(ok.prominence).toBe(5);
    const without = Entity.parse({ type: "person", id: "d", name: "D", summary: "s" });
    expect(without.prominence).toBeUndefined();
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
