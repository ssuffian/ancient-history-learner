// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import JosephusPage from "@/app/josephus/page";
import TellersPage from "@/app/tellers/page";
import { getEntries } from "@/lib/find/build";
import { find } from "@/lib/find/match";
import { withPages } from "@/lib/find/word-pages";
import { loadTorah } from "@/lib/torah/load";

afterEach(cleanup);

describe("the page about Josephus", { timeout: 20_000 }, () => {
  it("tells his life in order, and names his four books", async () => {
    render(await JosephusPage());
    const life = within(screen.getByRole("region", { name: "His life" })).getAllByRole("heading", { level: 3 }).map((x) => x.textContent);
    expect(life[0]).toBe("A priest’s son");
    expect(life.at(-1)).toBe("A writer in Rome");
    expect(within(screen.getByRole("region", { name: "His four books" })).getAllByRole("heading", { level: 3 })).toHaveLength(4);
  });
  it("links to the stories that give his version", async () => {
    render(await JosephusPage());
    const links = within(screen.getByRole("region", { name: "Where you can read him on this site" })).getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(links).toContain("/stories/the-temple-falls");
    expect(new Set(links).size).toBe(links.length);
  });
  it.each(["Josephus", "Flavius Josephus"])("is found by typing “%s”", async (typed) => {
    expect(find(await getEntries(), typed).hits[0].entry.href).toBe("/josephus");
  });
  it("is one tap away from his name in any text, and from the list of tellers", async () => {
    const word = withPages((await loadTorah()).glossary, await getEntries()).find((w) => w.term === "Josephus");
    expect(word?.more).toEqual({ label: "Josephus", href: "/josephus" });
    render(await TellersPage());
    expect(screen.getByRole("link", { name: "Josephus" }).getAttribute("href")).toBe("/josephus");
  });
});
