import { beforeAll, describe, expect, it } from "vitest";
import { buildScenes, getEntries, questionList } from "@/lib/find/build";
import { distance, find, findScenes, plain } from "@/lib/find/match";
import type { Entry } from "@/lib/find/types";
import { loadTorah } from "@/lib/torah/load";

let entries: Entry[];
beforeAll(async () => { entries = await getEntries(); });

/** What someone might type, and the name that has to come first. The first 43 are the ones the old search was tried on. */
const HEARD: [string, RegExp][] = [
  ["Jezebel", /^Jezebel$/], ["Methuselah", /^Methuselah$/], ["Golden Calf", /Golden Calf/], ["Lilith", /^Lilith$/], ["Samson", /^Samson$/],
  ["Job", /^Job$/], ["Jonah", /^Jonah and the whale$/], ["Solomon", /^Solomon$/], ["Tower of Babel", /^The Tower of Babel$/], ["Sodom", /^Sodom$/],
  ["Sodom and Gomorrah", /^Sodom and Gomorrah$/], ["burning bush", /^The burning bush$/], ["coat of many colors", /^Joseph and his coat$/], ["Haman", /^Haman$/],
  ["Purim", /^Purim$/], ["Hanukkah", /^Hanukkah$/], ["Shabbat", /^Sabbath$/], ["Kabbalah", /^Kabbalah$/], ["Akedah", /^Akedah$/], ["Moloch", /^Moloch$/],
  ["Philistines", /^Philistines$/], ["scapegoat", /^Scapegoat$/], ["Leviathan", /^Leviathan$/], ["Ruth", /^Ruth$/], ["Daniel", /^Daniel in the lions’ den$/],
  ["manna", /^Manna$/], ["shibboleth", /^Shibboleth$/], ["writing on the wall", /^The writing on the wall$/], ["eye for an eye", /^An eye for an eye$/],
  ["Maimonides", /^Maimonides$/], ["Talmud", /^Talmud$/], ["Midrash", /^Midrash$/], ["Asherah", /^Asherah$/], ["Uta-napishti", /^Uta-napishti$/],
  ["Nephilim", /^Nephilim$/], ["Josephus", /^Josephus$/], ["Pontius Pilate", /^Pontius Pilate$/], ["witch of Endor", /^The Night at Endor$/],
  ["guy who wrestled an angel", /^Jacob wrestles the angel$/], ["split the baby", /^Solomon and the two mothers$/], ["Nebuchadnezar", /^Nebuchadnezzar/],
  ["Bathsheeba", /^Bathsheba$/], ["who killed Goliath", /^Who killed Goliath\?$|^David and Goliath$/],
  ["chanukah", /^Hanukkah$/], ["channukah", /^Hanukkah$/], ["christmas", /^Christmas$/], ["esther", /^Esther/], ["breaking the glass", /^Breaking a glass/],
  ["queen of heaven", /^The Queen of Heaven$/], ["shechinah", /Shekhinah$/], ["divine feminine", /Shekhinah$/], ["sophia", /^Lady Wisdom$/], ["did God have a wife", /^Did God once have a wife\?$/],
  ["monotheism", /^Monotheism$/], ["Constantine", /^Constantine$/],
  ["noah’s ark", /^The Flood$/], ["noahs ark", /^The Flood$/], ["lots wife", /^Lot’s wife$/], ["the golem", /^The Golem of Prague$/], ["shabbos", /^Sabbath$/],
];

describe("finding what someone overheard", () => {
  it.each(HEARD)("%s", (typed, answer) => {
    const { hits } = find(entries, typed);
    expect(hits[0]?.entry.name ?? "nothing").toMatch(answer);
    expect(hits[0].entry.text?.length ?? 0).toBeGreaterThan(30);
  });
  it.each([
    ["age", "Why do people in Genesis live so long?"], ["ages", "Why do people in Genesis live so long?"], ["how old", "Why do people in Genesis live so long?"], ["Long life", "Why do people in Genesis live so long?"],
    ["slavery", "How was Noah’s curse used?"], ["gay", "Is this story about homosexuality?"], ["free will", "Why does God harden Pharaoh’s heart?"], ["goddess", "Did God once have a wife?"],
    ["original sin", "Are we all paying for what they did?"], ["ghosts", "Was it really Samuel?"], ["afterlife", "What did “with me” mean?"], ["resurrection", "What happened after Jesus died?"],
  ])("finds the question about %s near the top", (typed, name) => {
    expect(find(entries, typed).hits.slice(0, 3).map((h) => h.entry.name)).toContain(name);
  });

  it("has words to search by for every question of its own and of a story", async () => {
    const torah = await loadTorah();
    const { full, stories } = questionList(torah);
    expect([...full, ...stories].map((q) => q.q).filter((q) => !torah.also?.[q]?.length)).toEqual([]);
  });

  it("reads curly and straight marks, accents and hyphens the same way", () => {
    expect(plain("Tisha B’Av")).toBe(plain("tisha b'av"));
    expect(find(entries, "Uta napishti").hits[0].entry.name).toBe("Uta-napishti");
    expect(find(entries, "Tisha B'Av").hits[0].entry.name).toBe("Tisha B’Av");
  });
  it("does not guess when it has nothing", () => {
    for (const q of ["zzzxqyw", "spaghetti", "x", "", "   ", "?!"]) expect(find(entries, q).hits, q).toEqual([]);
    expect(() => find(entries, "word ".repeat(5000))).not.toThrow();
  });
  it("says so when it answers for another spelling", () => {
    expect(find(entries, "Methusalah").guess).toBeTruthy();
    expect(find(entries, "Jezebel").guess).toBeUndefined();
  });
  it("counts slips, and a swap of two letters as one", () => {
    expect(distance("moses", "mosse", 2)).toBe(1);
    expect(distance("job", "joab", 2)).toBe(1);
    expect(distance("a", "abcdef", 2)).toBe(3);
  });
  it("gives each entry its own id, and only links inside the site", () => {
    expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length);
    for (const e of entries) for (const l of [...(e.stories ?? []), ...(e.more ?? [])]) expect(l.href, e.name).toMatch(/^\//);
  });
  it("finds words inside a story, and shows the sentence", async () => {
    const scenes = buildScenes(await loadTorah());
    const [first] = findScenes(scenes, "Pompey");
    expect(["The Hammer", "The Roman Handshake"]).toContain(first.story);
    expect(first.hit.toLowerCase()).toBe("pompey");
    expect(findScenes(scenes, "of the")).toEqual([]);
  });
});
