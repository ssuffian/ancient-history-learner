import { describe, expect, it } from "vitest";
import { ownCount, sceneText, textOf } from "@/lib/torah/book";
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
    expect([from("josephus-wars"), from("talmud-bavli"), from("mark"), from("1sam")]).toEqual(["Josephus, a Jewish historian", "The Talmud", "The New Testament", "The Hebrew Bible"]);
  });
  it("does not call a New Testament story the Bible’s own", () => {
    const from = (sourceId: string) => ({ group: "later", scenes: [{ cites: [{ sourceId }] }] });
    expect([textOf({ group: "egypt" }), textOf(from("neh")), textOf(from("mark"))]).toEqual(["Torah", "Hebrew Bible", "main story"]);
    expect(ownCount(from("mark"))).toBe("By its first tellers’ count");
  });
});
