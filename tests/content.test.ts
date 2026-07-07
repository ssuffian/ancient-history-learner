import { describe, it, expect } from "vitest";
import path from "node:path";
import { loadKnowledgeBase } from "@/lib/content";

const VALID = path.join(__dirname, "fixtures/valid");

describe("loadKnowledgeBase", () => {
  it("loads and validates all entities and sources", async () => {
    const kb = await loadKnowledgeBase(VALID);
    expect(kb.entities.get("david")?.entity.type).toBe("person");
    expect(kb.entities.get("israelites")?.entity.type).toBe("people");
    expect(kb.entities.get("anointing-at-hebron")?.entity.type).toBe("event");
    expect(kb.sources.get("2sam")?.reference).toBe("2 Samuel");
  });

  it("attaches the MDX body", async () => {
    const kb = await loadKnowledgeBase(VALID);
    expect(kb.entities.get("david")?.body).toContain("shepherd to king");
  });

  it("defaults optional arrays via schema", async () => {
    const kb = await loadKnowledgeBase(VALID);
    const saul = kb.entities.get("saul")!.entity;
    expect(saul.claims).toEqual([]);
  });
});
