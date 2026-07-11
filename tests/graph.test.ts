import { describe, it, expect } from "vitest";
import path from "node:path";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";

const VALID = path.join(__dirname, "fixtures/valid");
const KINSHIP = path.join(__dirname, "fixtures/kinship");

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

describe("kinship + importance", () => {
  it("resolves immediate family both directions via descent kinship edges", async () => {
    // david --descent(kinship:father)--> jesse  => Jesse is David's father.
    // solomon --descent(kinship:father)--> david => David is Solomon's father,
    // so via inversion Solomon is one of David's children.
    const g = buildGraph(await loadKnowledgeBase(KINSHIP));
    const davidKin = g.kin("david");
    expect(davidKin.parents.map((le) => le.entity.id)).toEqual(["jesse"]);
    expect(davidKin.children.map((le) => le.entity.id)).toEqual(["solomon"]);
    expect(davidKin.siblings.map((le) => le.entity.id)).toEqual([]);
  });

  it("ranks a high-degree node above a low-degree node via importanceOf", async () => {
    const g = buildGraph(await loadKnowledgeBase(KINSHIP));
    // hub has 5 unique neighbors; lonely has 1.
    expect(g.importanceOf("hub")).toBeGreaterThan(g.importanceOf("lonely"));
  });

  it("byTypeRanked puts the most important entity first", async () => {
    const g = buildGraph(await loadKnowledgeBase(KINSHIP));
    const ranked = g.byTypeRanked("person");
    expect(ranked[0].entity.id).toBe("hub");
  });
});
