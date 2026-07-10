import { describe, it, expect } from "vitest";
import path from "node:path";
import { loadKnowledgeBase } from "@/lib/content";

const VALID = path.join(__dirname, "fixtures/valid");
const NO_REGISTRIES = path.join(__dirname, "fixtures/no-registries");
const INVALID_AGENT = path.join(__dirname, "fixtures/invalid-agent");
const DUP_STORY = path.join(__dirname, "fixtures/dup-story");
const DUP_ERA = path.join(__dirname, "fixtures/dup-era");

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

  it("loads stories with their MDX body", async () => {
    const kb = await loadKnowledgeBase(VALID);
    const story = kb.stories.get("anointing-story");
    expect(story?.story.title).toBe("The Anointing of David");
    expect(story?.story.cast.map((c) => c.entity)).toEqual(["david", "saul"]);
    expect(story?.story.scenes).toEqual(["anointing-at-hebron"]);
    expect(story?.body).toContain("elders of Israel");
  });

  it("returns an empty stories map when the dir is absent", async () => {
    const kb = await loadKnowledgeBase(NO_REGISTRIES);
    expect(kb.stories.size).toBe(0);
  });

  it("throws on two story files claiming the same id", async () => {
    await expect(loadKnowledgeBase(DUP_STORY)).rejects.toThrow(
      /Duplicate story id "shared-id"/,
    );
  });

  it("loads eras with their MDX body", async () => {
    const kb = await loadKnowledgeBase(VALID);
    const era = kb.eras.get("test-era");
    expect(era?.era.title).toBe("The Testing Era");
    expect(era?.era.from).toBe(-1000);
    expect(era?.era.to).toBe(-900);
    expect(era?.era.dating).toBe("traditional");
    expect(era?.body).toContain("testing era");
  });

  it("returns an empty eras map when the dir is absent", async () => {
    const kb = await loadKnowledgeBase(NO_REGISTRIES);
    expect(kb.eras.size).toBe(0);
  });

  it("throws on two era files claiming the same id", async () => {
    await expect(loadKnowledgeBase(DUP_ERA)).rejects.toThrow(
      /Duplicate era id "shared-era"/,
    );
  });
});
