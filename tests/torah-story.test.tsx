// @vitest-environment jsdom
import { readdirSync } from "node:fs";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { setVoice } from "@/lib/torah/voice-store";
import { StoryView } from "@/components/torah/StoryView";
import type { KnowledgeBase } from "@/lib/content";
import { bookOf } from "@/lib/torah/book";
import { storyLine } from "@/lib/torah/line";
import { podcastsFor } from "@/lib/torah/calendar";
import { torahPageData } from "@/lib/torah/page-data";
import type { ReadyStory, Torah } from "@/lib/torah/schema";

let torah: Torah;
let kb: KnowledgeBase;
let sources: Record<string, string>;
beforeAll(async () => { ({ torah, kb, sources } = await torahPageData()); });
afterEach(cleanup);

function open(id: string) {
  const line = storyLine(torah, kb).flatMap((g) => g.stories);
  const i = line.findIndex((s) => s.id === id);
  const story = torah.stories.find((s) => s.id === id) as ReadyStory;
  const places = story.places.map((p) => torah.places.find((x) => x.id === p)!);
  render(<StoryView story={story} places={places} sources={sources} podcasts={podcastsFor(torah, { story: id })} before={line[i - 1]} after={line[i + 1]} />);
  return story;
}

/** Every written story, one file each. */
const WRITTEN = readdirSync("content/torah/stories").map((f) => f.replace(/\.yaml$/, ""));

describe.each(WRITTEN)("story page: %s", (id) => {
  const timeline = () => screen.getByRole("region", { name: "When, and who is telling it" });
  const rows = () => [...timeline().querySelectorAll<HTMLButtonElement>("button[aria-expanded]")];
  const row = (name: string) => rows().find((b) => b.textContent!.startsWith(name))!;
  const openRow = (name: string) => { fireEvent.click(row(name)); return within(timeline()).getByRole("region", { name }); };
  const said = (text: string) => document.body.textContent!.split(text).length - 1;

  it("puts one timeline before the story: when it is set, when it was written, then each teller in order", () => {
    const story = open(id);
    const all = rows();
    expect(all.map((b) => b.getAttribute("aria-expanded"))).toEqual(all.map(() => "false"));
    expect(within(timeline()).getAllByRole("button")).toHaveLength(all.length);
    expect(all[0].textContent).toContain(story.torahTime.label);
    expect(all[1].textContent).toContain(story.written!.label);
    expect(all.slice(2).map((b) => b.textContent)).toEqual(story.cast.map((m) => m.name + m.when));
    expect(document.querySelector("#tellers")!.compareDocumentPosition(document.querySelector("[data-scene]")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the Torah’s count and history’s date under separate headings, and explains each date once", () => {
    const story = open(id);
    const set = openRow("When it is set");
    const count = within(set).getByText(/^By (the (Torah|Hebrew Bible)’s own|its first tellers’) count$/).parentElement!;
    const history = within(set).getByText("By history").parentElement!;
    expect(count).not.toBe(history);
    expect(within(count).getByText(story.torahTime.label)).toBeTruthy();
    expect(story.torahTime.label).not.toMatch(/BCE/);
    expect(within(history).getByText(story.history.label)).toBeTruthy();
    expect(within(set).getByRole("link", { name: /who was alive/ }).getAttribute("href")).toBe(`/when-where/${id}`);
    const wrote = openRow(`${bookOf(story)} is written`);
    expect(within(wrote).getByRole("link", { name: /Who might have written it/ }).getAttribute("href")).toBe("#written");
    for (const m of story.cast) openRow(m.name);
    const texts = [story.torahTime.text, story.history.text, story.written!.short, ...story.history.windows.map((w) => w.text),
      ...[...story.timeline.set, ...story.timeline.written, ...story.cast.flatMap((m) => m.entries)].flatMap((x) => x.text ?? [])];
    for (const text of texts) expect(said(text), text).toBe(1);
  });

  it("opens a teller in place: who they are, and each dated work with its sources", () => {
    const story = open(id);
    for (const m of story.cast) {
      const box = openRow(m.name);
      expect(box.textContent).toContain(m.line.slice(0, 30));
      for (const x of m.entries) {
        const item = within(box).getAllByText(x.title)[0].closest("li")!;
        expect(item.textContent).toContain(x.when);
        if (x.cites.length > 0) expect(within(item).getByRole("list", { name: "Sources" })).toBeTruthy();
      }
      fireEvent.click(row(m.name));
      expect(within(timeline()).queryByRole("region", { name: m.name })).toBeNull();
    }
  });

  it("tells a neighbor’s or early writer’s story whole in a window, not in a section", () => {
    const story = open(id);
    const fuller = story.fuller!;
    expect(screen.queryByRole("heading", { name: fuller.title })).toBeNull();
    const box = openRow(story.cast.find((m) => m.id === fuller.teller)!.name);
    fireEvent.click(within(box).getByRole("button", { name: `Read it whole: ${fuller.title}` }));
    const window = screen.getByRole("dialog", { name: fuller.title });
    for (const p of fuller.parts) expect(within(window).getByRole("heading", { name: p.title })).toBeTruthy();
    for (const v of fuller.versions) expect(within(window).getByText(v.name)).toBeTruthy();
  });

  it("follows the voice filter", () => {
    const story = open(id);
    act(() => setVoice("islamic"));
    expect(rows().slice(2).map((b) => b.textContent)).toEqual(story.cast.filter((m) => m.voice === "islamic").map((m) => m.name + m.when));
    act(() => setVoice("torah"));
    expect(rows()).toHaveLength(2);
    const wrote = openRow(`${bookOf(story)} is written`);
    for (const x of story.timeline.written) expect(within(wrote).queryByText(x.title) !== null, x.title).toBe(x.voice === "torah");
    act(() => setVoice("all"));
  });

  it("tells the story first, then why it was written, then compares the tellers, then the arguments", () => {
    const story = open(id);
    const heard = podcastsFor(torah, { story: id }).length > 0;
    const ids = [...document.querySelectorAll("h2[id]")].map((h) => h.id);
    expect(ids).toEqual([...(story.family ? ["gods"] : []), "what", "written", "compare", "others", "debates", "remember", "check", "places", ...(heard ? ["podcasts"] : [])]);
  });

  it("keeps the answers closed until asked", () => {
    const story = open(id);
    for (const c of story.check) expect(screen.getByText(c.q).closest("details")!.open).toBe(false);
  });

  it("links people to the tree, and never links an unwritten story", () => {
    open(id);
    const hrefs = [...document.querySelectorAll("a")].map((a) => a.getAttribute("href")!);
    const ready = new Set(storyLine(torah, kb).flatMap((g) => g.stories).filter((s) => s.ready).map((s) => `/stories/${s.id}`));
    expect(hrefs.some((h) => h.startsWith("/tree/"))).toBe(true);
    for (const h of hrefs.filter((x) => x.startsWith("/stories/"))) expect(ready).toContain(h);
  });

  it("gives every retelling a source", () => {
    const story = open(id);
    for (const r of story.retellings) {
      const article = screen.getByRole("heading", { name: r.title }).closest("article")!;
      expect(within(article).getByRole("list", { name: "Sources" })).toBeTruthy();
    }
  });
});

describe("relevant podcasts", () => {
  it("lists the episodes about a story, newest first, each with its link", () => {
    open("out-of-egypt");
    const box = screen.getByRole("region", { name: "Relevant podcasts" });
    expect(within(box).getByText("Did the Exodus Really Happen?")).toBeTruthy();
    for (const a of within(box).getAllByRole("link")) expect(a.getAttribute("href")).toMatch(/^https:\/\/podcasts\.apple\.com\//);
    const dates = podcastsFor(torah, { story: "out-of-egypt" }).map((p) => p.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });
  it("shows no empty section", () => {
    const story = torah.stories.find((s) => s.id === "the-flood") as ReadyStory;
    render(<StoryView story={story} places={[]} sources={sources} podcasts={[]} />);
    expect(screen.queryByText("Relevant podcasts")).toBeNull();
  });
});

describe("headings", () => {
  it("name the book the story is in", () => {
    open("out-of-egypt");
    fireEvent.click(screen.getByRole("button", { name: /^Read more: the flying snakes/ }));
    expect(screen.getByRole("heading", { name: "Compare Exodus" })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/two accounts inside Genesis/);
  });
});
