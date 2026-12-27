import { describe, expect, it } from "vitest";
import { loadKnowledgeBase } from "@/lib/content";
import { citeHref, citeLabel, parseCite } from "@/lib/torah/cite";
import { lintTorah } from "@/lib/torah/lint";
import { loadTorah } from "@/lib/torah/load";
import type { Torah } from "@/lib/torah/schema";

const empty = (): Torah => ({
  stories: [], people: [], names: [], neighbors: [], questions: [], tellers: [], places: [],
});
const person = (id: string, extra: object = {}) => ({
  id, name: id, gender: "m" as const, partners: [], halfOf: [], cites: [{ sourceId: "gen", locus: "Gen 5:3" }], ...extra,
});
const errors = async (t: Torah) => lintTorah(t, await loadKnowledgeBase()).map((i) => i.message).join("\n");

describe("citations", () => {
  it("parses source and passage", () => {
    expect(parseCite("gen|Gen 6:9-22")).toEqual({ sourceId: "gen", locus: "Gen 6:9-22" });
    expect(parseCite("smith-2002")).toEqual({ sourceId: "smith-2002" });
  });
  it("links to the passage where a public text exists", () => {
    expect(citeHref("gen", "Gen 6:9")).toBe("https://www.sefaria.org/Genesis.6.9");
    expect(citeHref("exod", "Exod 1:8-22")).toBe("https://www.sefaria.org/Exodus.1.8-22");
    expect(citeHref("quran", "Q 11:42-43")).toBe("https://quran.com/11/42-43");
    expect(citeHref("hebrews", "Heb 11:7")).toContain("Hebrews");
    expect(citeHref("smith-2002")).toBeUndefined();
  });
  it("labels passages in words", () => {
    expect(citeLabel("quran", "Q 11:42")).toBe("Qur’an 11:42");
    expect(citeLabel("gen", "Gen 6:9")).toBe("Genesis 6:9");
  });
});

describe("lintTorah", () => {
  it("rejects entries without a citation, or with an unknown source or no passage", async () => {
    const t = empty();
    t.people = [
      person("a", { cites: [] }),
      person("b", { cites: [{ sourceId: "nope", locus: "x" }] }),
      person("c", { cites: [{ sourceId: "gen" }] }),
    ];
    const e = await errors(t);
    expect(e).toMatch(/person "a" has no citation/);
    expect(e).toMatch(/source "nope" not registered/);
    expect(e).toMatch(/person "c" cites "gen" without a passage/);
  });
  it("rejects unknown and one-sided family links", async () => {
    const t = empty();
    t.people = [person("a", { father: "ghost" }), person("b", { partners: ["a"] })];
    const e = await errors(t);
    expect(e).toMatch(/person "a" father "ghost" not found/);
    expect(e).toMatch(/"b" lists partner "a" but not the reverse/);
  });
  it("rejects a parent born after the child", async () => {
    const t = empty();
    t.people = [person("dad", { born: 50 }), person("kid", { father: "dad", born: 40 })];
    expect(await errors(t)).toMatch(/"kid" is born before parent "dad"/);
  });
  it("rejects duplicate story order", async () => {
    const t = empty();
    const s = (id: string) => ({
      id, title: id, order: 1, group: "beginnings" as const, reference: "Genesis 1", line: "x", status: "coming" as const,
    });
    t.stories = [s("x"), s("y")];
    expect(await errors(t)).toMatch(/duplicate story order 1/);
  });
});

describe("the real content", () => {
  it("has no errors", async () => {
    expect(await errors(await loadTorah())).toBe("");
  });
  it("has fourteen stories on the path, three of them ready", async () => {
    const { stories } = await loadTorah();
    expect(stories).toHaveLength(14);
    expect(stories.filter((s) => s.status === "ready").map((s) => s.id)).toEqual([
      "the-flood", "the-binding-of-isaac", "out-of-egypt",
    ]);
  });
  it("keeps scenes short", async () => {
    for (const s of (await loadTorah()).stories)
      if (s.status === "ready")
        for (const scene of s.scenes) {
          const n = scene.text.split(/\s+/).length;
          expect(n, `${s.id}: ${scene.title}`).toBeGreaterThanOrEqual(40);
          expect(n, `${s.id}: ${scene.title}`).toBeLessThanOrEqual(90);
        }
  });
  it("gives no BCE year for a story without an agreed date", async () => {
    for (const s of (await loadTorah()).stories)
      if (s.status === "ready" && s.history.status !== "debated") expect(s.history.windows).toEqual([]);
  });
});
