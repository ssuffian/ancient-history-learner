import { describe, it, expect } from "vitest";
import path from "node:path";
import { buildSearchIndex, searchDocs, type SearchDoc } from "@/lib/search";
import { buildGraph } from "@/lib/graph";
import { loadKnowledgeBase } from "@/lib/content";

const fixtureDir = path.join(__dirname, "fixtures/valid");

/** Minimal SearchDoc factory for scoring tests. */
function doc(name: string, opts: Partial<SearchDoc> = {}): SearchDoc {
  return {
    id: opts.id ?? name.toLowerCase().replace(/\s+/g, "-"),
    href: opts.href ?? `/x/${name}`,
    name,
    aka: opts.aka ?? [],
    type: opts.type ?? "person",
    tagline: opts.tagline,
    importance: opts.importance ?? 0,
  };
}

describe("buildSearchIndex", () => {
  it("indexes every entity type plus stories and eras with correct hrefs", async () => {
    const kb = await loadKnowledgeBase(fixtureDir);
    const g = buildGraph(kb);
    const docs = buildSearchIndex(kb, g);
    const byId = new Map(docs.map((d) => [d.id, d]));

    expect(byId.get("david")).toMatchObject({
      type: "person",
      href: "/people/david",
      name: "David",
    });
    expect(byId.get("israelites")).toMatchObject({ type: "people", href: "/peoples/israelites" });
    expect(byId.get("hebron")).toMatchObject({ type: "place", href: "/places/hebron" });
    expect(byId.get("anointing-at-hebron")).toMatchObject({
      type: "event",
      href: "/events/anointing-at-hebron",
    });
    expect(byId.get("anointing-story")).toMatchObject({
      type: "story",
      href: "/stories/anointing-story",
      name: "The Anointing of David",
      tagline: "A shepherd becomes a king at Hebron.",
    });
    expect(byId.get("test-era")).toMatchObject({
      type: "era",
      href: "/eras/test-era",
      name: "The Testing Era",
    });
  });

  it("carries the graph's importance for entity docs", async () => {
    const kb = await loadKnowledgeBase(fixtureDir);
    const g = buildGraph(kb);
    const docs = buildSearchIndex(kb, g);
    const david = docs.find((d) => d.id === "david")!;
    expect(david.importance).toBe(g.importanceOf("david"));
    expect(typeof david.importance).toBe("number");
  });
});

describe("searchDocs ranking", () => {
  it("ranks an exact name prefix above a bare substring match", () => {
    const docs = [doc("Goliath"), doc("Athaliah")];
    const res = searchDocs(docs, "ath");
    expect(res.map((d) => d.name)).toEqual(["Athaliah", "Goliath"]);
  });

  it("ranks a word prefix above a mid-word substring", () => {
    const docs = [doc("Rgoliath"), doc("David and Goliath")];
    const res = searchDocs(docs, "gol");
    expect(res[0].name).toBe("David and Goliath");
    expect(res[1].name).toBe("Rgoliath");
  });

  it("matches via aka and excludes docs that do not match at all", () => {
    const docs = [doc("Jethro", { aka: ["Reuel"] }), doc("Moses")];
    const res = searchDocs(docs, "reuel");
    expect(res).toHaveLength(1);
    expect(res[0].name).toBe("Jethro");
  });

  it("breaks ties by importance (descending)", () => {
    const docs = [
      doc("Saul", { importance: 5 }),
      doc("Samuel", { importance: 50 }),
    ];
    const res = searchDocs(docs, "sa");
    expect(res[0].name).toBe("Samuel");
    expect(res[1].name).toBe("Saul");
  });

  it("is case-insensitive", () => {
    const res = searchDocs([doc("Asherah")], "ASHERAH");
    expect(res).toHaveLength(1);
    expect(res[0].name).toBe("Asherah");
  });

  it("is diacritic-insensitive", () => {
    const res = searchDocs([doc("Béor")], "beor");
    expect(res).toHaveLength(1);
    expect(res[0].name).toBe("Béor");
  });

  it("returns nothing for a blank query", () => {
    expect(searchDocs([doc("David")], "   ")).toEqual([]);
  });

  it("falls back to the singular when a plural query dead-ends", () => {
    // "maccabees" matches nothing directly, but "maccabee" is a substring of
    // "Judah Maccabee"; the singularizing fallback recovers the hit.
    const docs = [doc("Judah Maccabee"), doc("Moses")];
    const res = searchDocs(docs, "maccabees");
    expect(res.map((d) => d.name)).toContain("Judah Maccabee");
    expect(res[0].name).toBe("Judah Maccabee");
  });

  it("does NOT stem when the query already has results (moses stays first)", () => {
    // "moses" matches Moses; stemming to "mose"/"mos" must never kick in and
    // let a lesser match jump the queue.
    const docs = [doc("Moses", { importance: 50 }), doc("Mosaic covenant", { importance: 5 })];
    const res = searchDocs(docs, "moses");
    expect(res[0].name).toBe("Moses");
  });

  it("ranks an exact name match above an aka-substring match regardless of importance", () => {
    // Tier must strictly dominate importance: the deity Baal (name prefix) beats
    // the far more important Gideon/Ish-bosheth whose akas merely contain "baal".
    const docs = [
      doc("Baal", { type: "deity", importance: 1 }),
      doc("Gideon", { aka: ["Jerubbaal"], importance: 100 }),
      doc("Ish-bosheth", { aka: ["Ish-baal"], importance: 80 }),
    ];
    const res = searchDocs(docs, "baal");
    expect(res[0].name).toBe("Baal");
  });
});
