// @vitest-environment jsdom
import fs from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import GlossaryPage from "@/app/glossary/page";
import { SectionTabs } from "@/components/torah/SectionTabs";
import { WhenWhereFor } from "@/components/torah/WhenWhereFor";
import { inSection, SECTIONS } from "@/lib/torah/sections";

afterEach(cleanup);
const at = (path: string) => SECTIONS.filter((s) => inSection(s, path)).map((s) => s.label);

describe("the menu and its tabs", () => {
  it("puts every address in one menu item", () => {
    for (const [path, label] of [["/timeline/stories", "Timeline"], ["/when-where/judges", "Timeline"], ["/tree/david", "Timeline"], ["/neighbors", "Places"], ["/holidays/purim", "Calendar"], ["/calendar/bo", "Calendar"], ["/companions/", "Teachers and followers"], ["/names", "Glossary"], ["/tellers", "Glossary"], ["/authors", "Glossary"], ["/stories/the-flood", "Stories"]]) expect(at(path), path).toEqual([label]);
    expect(at("/")).toEqual([]);
  });
  it("has a real page behind every item and tab", () => {
    for (const href of SECTIONS.flatMap((s) => [s.href, ...(s.tabs ?? []).map((t) => t.href)])) expect(fs.existsSync(`src/app${href}/page.tsx`), href).toBe(true);
  });
  it("marks the open tab", () => {
    render(<SectionTabs on="/when-where" />);
    expect(screen.getAllByRole("link").filter((a) => a.getAttribute("aria-current")).map((a) => a.textContent)).toEqual(["Periods"]);
  });
  it("lists all ten periods, oldest first", async () => {
    render(await WhenWhereFor({}));
    const titles = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect([titles.length, titles[0], titles[9]]).toEqual([10, "The Patriarchs", "Rome & the Destruction"]);
  });
  it("keeps the smaller customs, now in the glossary", async () => {
    render(await GlossaryPage());
    expect(within(screen.getByRole("region", { name: "Customs and smaller days" })).getAllByRole("link").map((a) => a.textContent)).toEqual(expect.arrayContaining(["Tashlich", "Elijah’s cup and chair", "The Night Journey"]));
  });
  it("sends the old holidays address to the calendar, and nothing links to it", () => {
    expect(fs.readFileSync("public/_redirects", "utf8")).toMatch(/^\/holidays \/calendar 302$/m);
    const files = fs.readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx"));
    for (const f of files) expect(fs.readFileSync(`src/${f}`, "utf8"), f).not.toMatch(/href="\/holidays["#]/);
  });
});
