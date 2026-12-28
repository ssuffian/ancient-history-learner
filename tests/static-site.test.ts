import { beforeAll, describe, expect, it } from "vitest";
import { getKB } from "@/lib/kb";
import { parseCite, passageFile } from "@/lib/torah/cite";
import { citedPassages } from "@/lib/torah/lint";
import { loadTorah } from "@/lib/torah/load";
import { everyCite, passageView } from "@/lib/torah/passages";
import type { Torah } from "@/lib/torah/schema";

let torah: Torah;
beforeAll(async () => { torah = await loadTorah(); });

describe("the site as plain files", () => {
  it("gives every cited passage its own safe file name, on any file system", () => {
    expect(passageFile("gen|Gen 6:9-22")).toBe("gen_7c_Gen_20_6_3a_9-22.json");
    const files = everyCite(torah).map(passageFile);
    expect(files.length).toBeGreaterThan(300);
    expect(new Set(files.map((f) => f.toLowerCase())).size).toBe(files.length);
    for (const f of files) { expect(f).toMatch(/^[\w-]+\.json$/); expect(f.length, f).toBeLessThan(200); }
  });
  it("has something to show for every citation", async () => {
    const { sources } = await getKB();
    const cites = everyCite(torah);
    for (const c of cites) expect(sources.has(parseCite(c).sourceId), c).toBe(true);
    expect((await passageView("gen|Gen 6:5-13", sources))?.lines.length).toBe(9);
    for (const c of citedPassages(torah).keys()) expect(cites).toContain(c);
  });
  it("shares no id between a story and a period, which share an address", async () => {
    const { eras } = await getKB();
    for (const s of torah.stories) expect(eras.has(s.id), s.id).toBe(false);
  });
});
