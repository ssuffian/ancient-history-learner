import { describe, it, expect } from "vitest";
import { CONCEPTS, CONCEPT_KEYS } from "@/lib/concepts";
import { buildSearchIndex, runSearch, type SearchDoc } from "@/lib/search";
import { buildGraph } from "@/lib/graph";
import { loadKnowledgeBase } from "@/lib/content";

// Concept targets point at ids in the REAL knowledge base, so these tests load
// the live content rather than a fixture.
async function realIndex(): Promise<SearchDoc[]> {
  const kb = await loadKnowledgeBase(process.cwd());
  return buildSearchIndex(kb, buildGraph(kb));
}

describe("CONCEPTS corpus integrity", () => {
  it("has at least 40 curated layperson terms", () => {
    expect(CONCEPT_KEYS.length).toBeGreaterThanOrEqual(40);
  });

  it("keys are normalized (lowercase, single-spaced, trimmed)", () => {
    for (const key of CONCEPT_KEYS) {
      expect(key).toBe(key.toLowerCase().replace(/\s+/g, " ").trim());
    }
  });

  it("every concept target id exists in the knowledge base", async () => {
    const ids = new Set((await realIndex()).map((d) => d.id));
    const missing: string[] = [];
    for (const [term, target] of Object.entries(CONCEPTS)) {
      for (const id of target.ids) {
        if (!ids.has(id)) missing.push(`${term} → ${id}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("every concept has a non-empty note and at least one id", () => {
    for (const target of Object.values(CONCEPTS)) {
      expect(target.ids.length).toBeGreaterThan(0);
      expect(target.note.length).toBeGreaterThan(0);
    }
  });

  it("excludes grail-adjacent terms with no home in the KB", () => {
    for (const junk of ["holy grail", "spear of destiny", "noahs ark"]) {
      expect(CONCEPTS[junk]).toBeUndefined();
    }
  });
});

describe("runSearch concept aliases (real KB)", () => {
  it('"passover" surfaces the Exodus story and era via a concept hit', async () => {
    const res = runSearch(await realIndex(), "passover");
    expect(res.concept).toBeDefined();
    expect(res.concept!.term).toBe("Passover");
    const ids = res.concept!.docs.map((d) => d.id);
    expect(ids).toContain("out-of-egypt");
    expect(ids).toContain("egypt-and-exodus");
  });

  it('"ten commandments" resolves to the Sinai covenant', async () => {
    const res = runSearch(await realIndex(), "ten commandments");
    expect(res.concept).toBeDefined();
    expect(res.concept!.docs.map((d) => d.id)).toContain("sinai-covenant");
    expect(res.didYouMean).toBeUndefined();
  });

  it('"ark of the covenant" resolves to capture and return of the ark', async () => {
    const res = runSearch(await realIndex(), "Ark of the Covenant");
    expect(res.concept).toBeDefined();
    const ids = res.concept!.docs.map((d) => d.id);
    expect(ids).toContain("capture-of-the-ark");
    expect(ids).toContain("return-of-the-ark");
  });

  it('"messiah" resolves to Jesus and David', async () => {
    const res = runSearch(await realIndex(), "messiah");
    expect(res.concept).toBeDefined();
    const ids = res.concept!.docs.map((d) => d.id);
    expect(ids).toContain("jesus");
    expect(ids).toContain("david");
  });
});

describe("runSearch did-you-mean (real KB)", () => {
  it('"hannukah" (misspelled) offers a Hanukkah did-you-mean to the rededication', async () => {
    const res = runSearch(await realIndex(), "hannukah");
    expect(res.results).toHaveLength(0);
    expect(res.concept).toBeUndefined();
    expect(res.didYouMean).toBeDefined();
    expect(res.didYouMean!.term).toBe("Hanukkah");
    expect(res.didYouMean!.docs.map((d) => d.id)).toContain("rededication-of-the-temple");
  });

  it("a garbage query still yields nearest-by-distance suggestions, never a dead end", async () => {
    const res = runSearch(await realIndex(), "zzzxqyw");
    expect(res.results).toHaveLength(0);
    expect(res.suggestions.length).toBeGreaterThan(0);
    expect(res.suggestions.length).toBeLessThanOrEqual(5);
  });
});
