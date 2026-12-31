// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { AccountMore } from "@/components/torah/AccountMore";
import { Scenes } from "@/components/torah/Scenes";
import { GlossaryProvider, Words } from "@/components/torah/Words";
import { StoryTimeline } from "@/components/torah/StoryTimeline";
import { buildEntries } from "@/lib/find/build";
import { withPages } from "@/lib/find/word-pages";
import { getGraph } from "@/lib/kb";
import { splitWords } from "@/lib/torah/glossary";
import { lintTorah } from "@/lib/torah/lint";
import { torahPageData } from "@/lib/torah/page-data";
import type { ReadyStory } from "@/lib/torah/schema";

let data: Awaited<ReturnType<typeof torahPageData>>;
let flood: ReadyStory;
beforeAll(async () => { data = await torahPageData(); flood = data.torah.stories.find((s) => s.id === "the-flood") as ReadyStory; });
afterEach(cleanup);

describe("the glossary", () => {
  it("marks a word once, keeps the text whole, and ignores parts of other words", () => {
    const words = [{ term: "Pitch", match: ["pitch"], text: "Tar." }, { term: "El", text: "A god." }];
    const parts = splitWords("Coat it with pitch. More pitch! Elder, El.", words);
    expect(parts.map((p) => p.text).join("")).toBe("Coat it with pitch. More pitch! Elder, El.");
    expect(parts.filter((p) => p.word).map((p) => p.text)).toEqual(["pitch", "El"]);
  });

  it("opens the meaning of a tapped word", () => {
    render(<GlossaryProvider words={data.torah.glossary}><p><Words text="Enlil cannot sleep." /></p></GlossaryProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Enlil" }));
    expect(screen.getByRole("dialog", { name: "Enlil" }).textContent).toMatch(/chief god/);
  });
});

describe("the tellers of the Flood", () => {
  it("hears every member of the cast at every step, in one order", () => {
    const order = flood.cast.map((m) => m.id);
    for (const s of flood.scenes) {
      const heard = [...new Set(s.accounts.map((a) => a.teller!))];
      expect(heard, s.title).toEqual(order.filter((id) => heard.includes(id)));
      expect([...heard, ...s.brief.map((b) => b.teller)].sort(), s.title).toEqual([...order].sort());
    }
  });

  it("rejects a step that leaves a teller out", () => {
    const [first, ...rest] = flood.scenes;
    const cut = { ...flood, scenes: [{ ...first, brief: [] }, ...rest] };
    const torah = { ...data.torah, stories: data.torah.stories.map((s) => (s.id === "the-flood" ? cut : s)) };
    expect(lintTorah(torah, data.kb).map((i) => i.message).join("\n")).toMatch(/should hear "quran" once/);
  });

  it("names the neighbor and the work, and marks a lost story as a theory", () => {
    render(<Scenes story={flood} places={flood.places.map((id) => data.torah.places.find((p) => p.id === id)!)} sources={data.sources} works={data.torah.works} />);
    expect(screen.queryByText("Neighbors’ stories")).toBeNull();
    expect(screen.getAllByText("Babylonia: Atrahasis").length).toBeGreaterThan(1);
    const lost = screen.getByRole("heading", { name: "Perhaps part of a longer, lost story" }).closest("li")!;
    expect(lost.textContent).toMatch(/Theory: an older story, now lost/);
  });

  it("says what the older stories are", () => {
    const account = flood.scenes[0].accounts.find((a) => a.title === "Perhaps part of a longer, lost story")!;
    render(<AccountMore account={account} book="Genesis" sources={data.sources} works={data.torah.works} />);
    fireEvent.click(screen.getByRole("button", { name: /Read more/ }));
    const box = screen.getByRole("dialog", { name: account.title });
    fireEvent.click(within(box).getByRole("button", { name: "The Catalogue of Women" }));
    expect(screen.getByRole("dialog", { name: "The Catalogue of Women" }).textContent).toMatch(/Zeus/);
  });
});

describe("the timeline", () => {
  it("shows every date in words, and opens the source of each", () => {
    render(<StoryTimeline story={flood} works={data.torah.works} sources={data.sources} />);
    for (const b of screen.getAllByRole("button", { expanded: false })) fireEvent.click(b);
    const all = [...flood.timeline.set, ...flood.timeline.written, ...flood.cast.flatMap((m) => m.entries)];
    for (const x of all) expect(screen.getAllByText(x.title)[0].closest("li")!.textContent, x.title).toContain(x.when);
    fireEvent.click(screen.getByRole("button", { name: "The Ark Tablet" }));
    expect(within(screen.getByRole("dialog", { name: "The Ark Tablet" })).getByRole("list", { name: "Sources" })).toBeTruthy();
  });
});

describe("Hebrew words", () => {
  it("are marked as Hebrew", () => {
    render(<p><Words text="The word, tevah (תֵּבָה), means a box." /></p>);
    expect(screen.getByText("תֵּבָה").getAttribute("lang")).toBe("he");
  });
});

// Builds every entry from all the content: over a second alone, and much more on a busy computer.
describe("where a glossary word leads", { timeout: 20_000 }, () => {
  const words = async () => withPages(data.torah.glossary, buildEntries(data.torah, data.kb, await getGraph()));

  it("goes on to the page about it", async () => {
    render(<GlossaryProvider words={await words()}><p><Words text="At Hanukkah, no pitch." /></p></GlossaryProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Hanukkah" }));
    expect(screen.getByRole("link", { name: "Read more: Hanukkah" }).getAttribute("href")).toBe("/holidays/hanukkah");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name: "pitch" }));
    expect(screen.queryByRole("link", { name: /Read more/ })).toBeNull();
  });

  it("gives every holiday its page, and does not mix up shared names", async () => {
    const more = new Map((await words()).map((w) => [w.term, w.more?.href]));
    for (const h of data.torah.holidays) if (more.has(h.name)) expect(more.get(h.name), h.name).toBe(`/holidays/${h.id}`);
    // The land, not Noah’s grandson; the rabbi, not Moses’ son; the city, not Abraham’s brother.
    expect(more.get("Canaan")).toBe("/peoples/canaanites");
    expect(more.get("Eliezer")).toBe("/rabbis#eliezer-and-joshua");
    expect(more.get("Haran")).toBeUndefined();
  });

  it("refuses a page that does not exist", () => {
    expect(() => withPages([{ term: "X", text: "x", page: "/stories/nowhere" }], [])).toThrow(/nowhere/);
  });
});
