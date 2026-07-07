import { describe, it, expect } from "vitest";
import { Entity, Claim, DateRange, Source } from "@/lib/schema";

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
});
