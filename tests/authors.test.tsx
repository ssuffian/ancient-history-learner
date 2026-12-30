// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import AuthorsPage from "@/app/authors/page";
import TellersPage from "@/app/tellers/page";
import { find } from "@/lib/find/match";
import { getEntries } from "@/lib/find/build";
import { getKB } from "@/lib/kb";
import { loadTorah } from "@/lib/torah/load";

afterEach(cleanup);

describe("who wrote the Torah", () => {
  it("shows every writer, and says how sure anyone is", async () => {
    render(await AuthorsPage());
    const list = within(screen.getByRole("region", { name: "The writers scholars think they can find" }));
    expect(list.getAllByRole("heading", { level: 3 })).toHaveLength(7);
    expect(list.getAllByText(/^Scholars say/).map((x) => x.textContent!.at(-2))).toEqual(["J", "E", "P", "D", "H"]);
    expect(list.getAllByText("How sure we are")).toHaveLength(7);
  });
  it("points only to writers and full stories that exist", async () => {
    const t = await loadTorah();
    const writers = new Map(t.authors!.writers.map((w) => [w.id, w])), stories = t.stories.filter((s) => s.status === "ready").map((s) => s.id);
    for (const x of t.authors!.examples) {
      for (const w of x.writers) expect(writers.get(w)?.letter, `${x.title}: ${w}`).toBeTruthy();
      if (x.story) expect(stories).toContain(x.story);
    }
  });
  it.each(["who wrote the Torah", "JEDP", "documentary hypothesis"])("is found by typing “%s”", async (typed) => {
    expect(JSON.stringify(find(await getEntries(), typed).hits.slice(0, 2).map((h) => h.entry))).toContain('"/authors"');
  });
});

describe("who tells the stories", () => {
  it("names the writers inside each group, and gives no fixed number", async () => {
    render(await TellersPage());
    expect(screen.getByText("Rashi")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Who wrote the Torah?" }).getAttribute("href")).toBe("/authors");
    expect(document.body.textContent).not.toMatch(/\bsix\b/i);
  });
});

describe("the ten period essays", () => {
  it("are in short sentences, under headings", async () => {
    for (const [id, { body }] of (await getKB()).eras) {
      expect(body.match(/^### /gm)?.length, id).toBeGreaterThan(3);
      const lengths = body.split("\n").filter((l) => l && !l.startsWith("#")).flatMap((l) => l.split(/(?<=[.?!][”’]?)\s+/)).map((s) => s.split(/\s+/).length);
      expect(lengths.reduce((a, b) => a + b, 0) / lengths.length, id).toBeLessThan(15);
      expect(Math.max(...lengths), id).toBeLessThanOrEqual(30);
    }
  });
});
