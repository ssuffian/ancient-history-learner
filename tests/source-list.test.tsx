// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { SiteFooter } from "@/components/SiteFooter";
import { getKB } from "@/lib/kb";
import { listSources } from "@/lib/source-list";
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
  it("is linked from the foot of every page", () => {
    render(<SiteFooter />);
    expect(screen.getByRole("link", { name: "All our sources" }).getAttribute("href")).toBe("/sources");
  });
});
