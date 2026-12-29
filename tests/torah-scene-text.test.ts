import { describe, expect, it } from "vitest";
import { sceneText } from "@/lib/torah/book";
import { HEBREW } from "@/lib/torah/cite";
import { loadTorah } from "@/lib/torah/load";

describe("the name above a scene", () => {
  it("says Bible or Torah only where the scene comes from the Hebrew Bible", async () => {
    for (const s of (await loadTorah()).stories) if (s.status === "ready") for (const c of s.scenes) {
      const told = sceneText(s, c.cites);
      expect(told.voice === "torah", `${s.id}: ${c.title}`).toBe(Boolean(HEBREW[c.cites[0].sourceId]));
    }
  });
  it("names Josephus, the Talmud and the New Testament", () => {
    const from = (sourceId: string) => sceneText({ group: "later" }, [{ sourceId }]).from;
    expect([from("josephus-wars"), from("talmud-bavli"), from("mark"), from("1sam")]).toEqual(["Josephus, a Jewish historian", "The Talmud", "The New Testament", "The Bible"]);
  });
});
