import { describe, it, expect } from "vitest";
import path from "node:path";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";

const VALID = path.join(__dirname, "fixtures/valid");

describe("buildGraph", () => {
  it("returns outgoing and incoming neighbors symmetrically", async () => {
    const g = buildGraph(await loadKnowledgeBase(VALID));
    const davidOut = g.neighbors("david");
    expect(davidOut.some((n) => n.entity.entity.id === "saul" && n.direction === "out")).toBe(true);
    const saulIn = g.neighbors("saul");
    expect(saulIn.some((n) => n.entity.entity.id === "david" && n.direction === "in")).toBe(true);
  });

  it("lists lanes (people) and events in a lane sorted by date", async () => {
    const g = buildGraph(await loadKnowledgeBase(VALID));
    expect(g.lanes().map((l) => l.entity.id)).toContain("israelites");
    expect(g.eventsInLane("israelites").map((e) => e.entity.id)).toEqual(["anointing-at-hebron"]);
  });

  it("byType filters", async () => {
    const g = buildGraph(await loadKnowledgeBase(VALID));
    expect(g.byType("person").map((p) => p.entity.id).sort()).toEqual(["david", "saul"]);
  });
});
