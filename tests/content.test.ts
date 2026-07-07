import { describe, it, expect } from "vitest";
import path from "node:path";
import { loadKnowledgeBase } from "@/lib/content";

const VALID = path.join(__dirname, "fixtures/valid");
const NO_REGISTRIES = path.join(__dirname, "fixtures/no-registries");
const INVALID_AGENT = path.join(__dirname, "fixtures/invalid-agent");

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

  it("loads the agents registry", async () => {
    const kb = await loadKnowledgeBase(VALID);
    expect(kb.agents.get("finkelstein-silberman-2001")?.type).toBe("scholar");
  });

  it("loads the frameworks registry", async () => {
    const kb = await loadKnowledgeBase(VALID);
    expect(kb.frameworks.get("low-chronology")?.label).toBe("Low Chronology");
  });

  it("loads a KB without agents/frameworks dirs (empty maps, no throw)", async () => {
    const kb = await loadKnowledgeBase(NO_REGISTRIES);
    expect(kb.agents.size).toBe(0);
    expect(kb.frameworks.size).toBe(0);
    expect(kb.sources.get("2sam")?.reference).toBe("2 Samuel");
  });

  it("throws on an invalid agent file, naming the file path", async () => {
    await expect(loadKnowledgeBase(INVALID_AGENT)).rejects.toThrow(
      /broken\.yaml/,
    );
  });
});
