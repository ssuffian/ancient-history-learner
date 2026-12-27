// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { StoryView } from "@/components/torah/StoryView";
import type { KnowledgeBase } from "@/lib/content";
import { storyLine } from "@/lib/torah/line";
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
  render(<StoryView story={story} places={places} sources={sources} before={line[i - 1]} after={line[i + 1]} />);
  return story;
}

describe.each(["the-flood", "the-binding-of-isaac", "out-of-egypt"])("story page: %s", (id) => {
  it("shows the Torah’s count and history’s date under separate headings", () => {
    const story = open(id);
    const count = screen.getByText("By the Torah’s own count").parentElement!;
    const history = screen.getByText("By history").parentElement!;
    expect(count).not.toBe(history);
    expect(within(count).getByText(story.torahTime.label)).toBeTruthy();
    expect(story.torahTime.label).not.toMatch(/BCE/);
    expect(within(history).getByText(story.history.label)).toBeTruthy();
  });

  it("keeps the answers closed until asked", () => {
    const story = open(id);
    for (const c of story.check) expect(screen.getByText(c.q).closest("details")!.open).toBe(false);
  });

  it("links people to the tree, and never links an unwritten story", () => {
    open(id);
    const hrefs = [...document.querySelectorAll("a")].map((a) => a.getAttribute("href")!);
    const ready = new Set(torah.stories.filter((s) => s.status === "ready").map((s) => `/stories/${s.id}`));
    expect(hrefs.some((h) => h.startsWith("/tree?person="))).toBe(true);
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
