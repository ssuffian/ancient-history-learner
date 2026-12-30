// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { SiteFooter } from "@/components/SiteFooter";
import { getKB } from "@/lib/kb";
import { groupOf, listSources } from "@/lib/source-list";
import { loadPassages } from "@/lib/torah/passages";

afterEach(cleanup);

describe("the Sources page", () => {
  it("lists every source once, and gives each one somewhere to go", async () => {
    const [kb, { about, passages }] = await Promise.all([getKB(), loadPassages()]);
    const all = listSources(kb.sources.values(), about, passages).flatMap((g) => g.sources);
    expect(all.map((s) => s.id).sort()).toEqual([...kb.sources.keys()].sort());
    expect(all.filter((s) => !s.href && !s.library)).toEqual([]);
    expect(all.find((s) => s.id === "gen")!.href).toBe("https://www.sefaria.org/Genesis");
  });
  it("says what every source is", async () => {
    const [kb, { about }] = await Promise.all([getKB(), loadPassages()]);
    expect([...kb.sources.keys()].filter((id) => !about[id]?.about?.trim())).toEqual([]);
  });
  it("gives each religion its own list, with its scripture first", async () => {
    const [kb, { about, passages }] = await Promise.all([getKB(), loadPassages()]);
    const groups = listSources(kb.sources.values(), about, passages);
    expect(groups.slice(0, 3).map((g) => g.id)).toEqual(["jewish", "christian", "muslim"]);
    const [jewish, christian, muslim] = groups.map((g) => g.sources.map((s) => s.id));
    expect(muslim[0]).toBe("quran");
    expect(jewish.indexOf("gen")).toBeLessThan(jewish.indexOf("talmud-bavli"));
    expect(christian.indexOf("matthew")).toBeLessThan(christian.indexOf("augustine-city-of-god"));
    // Jewish books that only some churches keep are listed as Jewish writings.
    expect(jewish).toContain("1-maccabees");
    expect(groups.every((g) => g.sources.length > 0)).toBe(true);
  });
  it("leaves no ancient or religious writing unplaced", async () => {
    const kb = await getKB();
    expect([...kb.sources.values()].filter((s) => !groupOf(s)).map((s) => s.id)).toEqual([]);
  });
  it("is linked from the foot of every page", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("link", { name: "All our sources" }).getAttribute("href")).toBe("/sources");
  });
});
