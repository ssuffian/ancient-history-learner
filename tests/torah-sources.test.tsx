// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { PassageLink } from "@/components/torah/PassageLink";
import { Scenes } from "@/components/torah/Scenes";
import { StrandReader } from "@/components/torah/StrandReader";
import { citedPassages } from "@/lib/torah/lint";
import { torahPageData } from "@/lib/torah/page-data";
import { loadPassages, passageView, storyRuns } from "@/lib/torah/passages";
import { parseCite } from "@/lib/torah/cite";
import type { ReadyStory } from "@/lib/torah/schema";
import { setVoice } from "@/lib/torah/voice-store";

let data: Awaited<ReturnType<typeof torahPageData>>;
let flood: ReadyStory;
/** The stories told by a cast at every step. */
let full: ReadyStory[];
beforeAll(async () => {
  data = await torahPageData();
  flood = data.torah.stories.find((s) => s.id === "the-flood") as ReadyStory;
  full = data.torah.stories.filter((s) => s.status === "ready" && s.cast.length > 0) as ReadyStory[];
});
afterEach(() => { cleanup(); act(() => setVoice("all")); vi.unstubAllGlobals(); });

/** Texts with a passage named, whose words no free source offers. Each still opens with a description and a link. */
const WORDLESS = new Set(["ugaritic-texts|KTU 1.4"]);

describe("source passages", () => {
  it("has the words, or says why not, for every passage cited", async () => {
    const { passages } = await loadPassages();
    const missing = [...citedPassages(data.torah)].filter((c) => parseCite(c).locus && !c.startsWith("wikipedia|") && !WORDLESS.has(c) && !(passages[c]?.lines.length || passages[c]?.note));
    expect(missing).toEqual([]);
  });

  it("opens a Wikipedia article at the article itself", async () => {
    const view = await passageView("wikipedia|Isra' and Mi'raj", data.kb.sources);
    expect(view!.link).toBe("https://en.wikipedia.org/wiki/Isra'_and_Mi'raj");
    expect(view!.note).toContain("Isra' and Mi'raj");
  });

  it("keeps no empty or marked-up line", async () => {
    const { passages } = await loadPassages();
    for (const [key, p] of Object.entries(passages)) for (const l of p.lines) expect(l.text, key).toMatch(/^[^<>]+$/);
  });

  it("quotes the verse cited, using English numbers", async () => {
    const { passages } = await loadPassages();
    expect(passages["gen|Gen 6:5-8"].lines.map((l) => l.n)).toEqual(["6:5", "6:6", "6:7", "6:8"]);
    expect(passages["gen|Gen 6:5-8"].lines[3].text).toMatch(/Noah found grace/);
    expect(passages["gilgamesh|Tablet XI, lines 113-129"].lines.find((l) => l.n === "116")!.text).toMatch(/crouched like a dog/);
    expect(passages["quran|Q 11:44"].lines[0].text).toMatch(/Al-Judi/);
  });

  it("describes every source the full stories use", async () => {
    const only = { ...data.torah, works: data.torah.works, stories: full, people: [], names: [], neighbors: [], questions: [], tellers: [], places: [], portions: [], holidays: [] };
    const { about } = await loadPassages();
    for (const c of citedPassages(only)) {
      const { sourceId } = parseCite(c);
      expect(data.kb.sources.has(sourceId), c).toBe(true);
      expect(about[sourceId]?.about, c).toBeTruthy();
    }
  });

  it("knows nothing of a source that is not registered", async () => {
    expect(await passageView("nope|1:1", data.kb.sources)).toBeUndefined();
  });

  it("opens the words in a window, and closes again", async () => {
    const view = await passageView("gen|Gen 6:14-22", data.kb.sources);
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(view)));
    render(<PassageLink cite="gen|Gen 6:14-22" label="Genesis 6:14-22" href="https://www.sefaria.org/Genesis.6.14-22" />);
    fireEvent.click(screen.getByText("Genesis 6:14-22"));
    const box = await screen.findByRole("dialog", { name: "Genesis 6:14-22" });
    expect(await within(box).findByText(/Make thee an ark of gopher wood/)).toBeTruthy();
    expect(within(box).getByRole("link", { name: /sefaria/ }).getAttribute("href")).toContain("Genesis.6.14-22");
    fireEvent.click(within(box).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("offers the original when the words cannot load", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
    render(<PassageLink cite="gen|Gen 1:1" label="Genesis 1:1" href="https://www.sefaria.org/Genesis.1.1" />);
    fireEvent.click(screen.getByText("Genesis 1:1"));
    expect(await screen.findByRole("link", { name: "Open the original instead" })).toBeTruthy();
  });
});

describe("sources with no words here", () => {
  it("still link to the work, when its page is known", async () => {
    expect((await passageView("goldenberg-2003", data.kb.sources))?.lines).toEqual([]);
    expect((await passageView("ugaritic-texts|KTU 1.4", data.kb.sources))?.link).toMatch(/^https/);
  });
});

describe("the two accounts", () => {
  it.each(["the-flood", "out-of-egypt"])("covers the text of %s once, in order, with nothing left out", async (id) => {
    const { passages } = await loadPassages();
    const story = full.find((s) => s.id === id)!;
    const text = story.strands!.text.flatMap((c) => passages[`${c.sourceId}|${c.locus}`].lines.map((l) => l.text)).join(" ");
    const runs = (await storyRuns(story))!;
    expect(runs.flatMap((r) => r.lines.map((l) => l.text)).join(" ")).toBe(text);
  });

  it("reads one account at a time", async () => {
    render(<StrandReader runs={(await storyRuns(flood))!} accounts={flood.strands!.accounts} about={flood.strands!.reader} />);
    fireEvent.click(screen.getByRole("button", { name: "The LORD’s account" }));
    const box = screen.getByRole("dialog");
    expect(box.textContent).toMatch(/seven and seven/);
    expect(box.textContent).not.toMatch(/gopher wood/);
    fireEvent.click(within(box).getByRole("button", { name: "The priests’ account" }));
    expect(box.textContent).toMatch(/gopher wood/);
    expect(box.textContent).not.toMatch(/seven and seven/);
  });
});

describe("the story map", () => {
  const show = () => render(<Scenes story={flood} places={flood.places.map((id) => data.torah.places.find((p) => p.id === id)!)} sources={data.sources} works={data.torah.works} />);

  it("starts with the whole region and names today’s countries", () => {
    show();
    const map = screen.getByRole("img");
    expect(Number(map.getAttribute("viewBox")!.split(" ")[2])).toBeGreaterThan(780);
    for (const c of ["TURKEY", "IRAQ", "EGYPT", "Mediterranean Sea"]) expect(map.textContent).toContain(c);
  });

  it("moves to a place when its button is pressed", async () => {
    show();
    fireEvent.click(screen.getAllByRole("button", { name: /^Mount Judi/ })[0]);
    expect(screen.getByRole("figure").textContent).toMatch(/Mount Judi\..*Qur’an/);
    await vi.waitFor(() => expect(Number(screen.getByRole("img").getAttribute("viewBox")!.split(" ")[2])).toBeLessThan(500));
  });

  it("hides other tellers’ parts and places when the Torah is read alone", () => {
    show();
    expect(screen.getByText("The gods want to stop human noise")).toBeTruthy();
    act(() => setVoice("torah"));
    expect(screen.queryByText("The gods want to stop human noise")).toBeNull();
    expect(screen.getByRole("img").getAttribute("aria-label")).not.toMatch(/Nippur|Judi/);
  });

  it("opens on what the card does not say, then Genesis and the sources", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: /^Read more: what the angels taught/ }));
    const box = screen.getByRole("dialog", { name: "Rebel angels father giants" });
    for (const h of ["what the angels taught, and how God answered", "Compare Genesis", "Read the sources"]) expect(within(box).getByRole("heading", { name: h })).toBeTruthy();
    expect(within(box).getByText("1 Enoch 10:1-8")).toBeTruthy();
  });

  it("gives every step its own place or says where the reader is", () => {
    expect(full.map((s) => s.id)).toEqual(expect.arrayContaining(["the-flood", "the-binding-of-isaac", "out-of-egypt", "david-and-goliath"]));
    for (const story of full) for (const s of story.scenes) expect(s.where, s.title).toBeTruthy();
    for (const story of full) for (const s of story.scenes) for (const a of s.accounts) {
      expect(a.text.split(/\s+/).length, a.title).toBeLessThanOrEqual(85);
      expect(a.matters, a.title).toBeTruthy();
      if (!a.more) continue;
      // The button promises something new, so the window may not repeat the card.
      const card = `${a.text} ${a.matters}`.split(/(?<=[.?!])\s+/).filter((x) => x.split(" ").length > 4);
      for (const line of card) expect(a.more.telling.join(" "), a.title).not.toContain(line);
      expect(a.more.about, a.title).toBeTruthy();
      if (a.place) expect(story.places, a.title).toContain(a.place);
    }
  });
});
