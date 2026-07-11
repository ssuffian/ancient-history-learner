import { describe, it, expect } from "vitest";
import * as jsonld from "jsonld";
import {
  Certainty,
  EntityType,
  RelType,
  RelatedClaim,
} from "@/lib/schema";
import {
  NAMESPACES,
  EXTERNAL_ID_BASES,
  CONTEXT,
  CERTAINTY_BELIEF,
  TYPE_CLASS,
  RELATION_PROP,
  RELATED_PROP,
  externalIdToIri,
} from "@/lib/ontology/context";

// Helper: the string literal values of a zod enum.
const enumValues = (e: { options: readonly string[] }) => [...e.options];

describe("CERTAINTY_BELIEF", () => {
  it("has a 1:1 entry for every Certainty value, no extras", () => {
    const values = enumValues(Certainty).sort();
    const keys = Object.keys(CERTAINTY_BELIEF).sort();
    expect(keys).toEqual(values);
  });
  it("maps every value to a kb:belief/ IRI", () => {
    for (const iri of Object.values(CERTAINTY_BELIEF)) {
      expect(iri.startsWith("kb:belief/")).toBe(true);
    }
  });
});

describe("TYPE_CLASS", () => {
  it("covers every EntityType value 1:1", () => {
    expect(Object.keys(TYPE_CLASS).sort()).toEqual(enumValues(EntityType).sort());
  });
});

describe("RELATION_PROP", () => {
  it("covers every RelType value 1:1", () => {
    expect(Object.keys(RELATION_PROP).sort()).toEqual(enumValues(RelType).sort());
  });
});

describe("RELATED_PROP", () => {
  it("covers every RelatedClaim.relation value 1:1", () => {
    const relValues = enumValues(RelatedClaim.shape.relation).sort();
    expect(Object.keys(RELATED_PROP).sort()).toEqual(relValues);
  });
});

describe("externalIdToIri", () => {
  it("builds a Pleiades place IRI", () => {
    expect(externalIdToIri("pleiades", "727166")).toBe(
      "https://pleiades.stoa.org/places/727166",
    );
  });
  it("uses EXTERNAL_ID_BASES for every kind", () => {
    for (const kind of Object.keys(EXTERNAL_ID_BASES) as (keyof typeof EXTERNAL_ID_BASES)[]) {
      expect(externalIdToIri(kind, "X")).toBe(EXTERNAL_ID_BASES[kind] + "X");
    }
  });
});

describe("NAMESPACES", () => {
  it("defines the kb resource base", () => {
    expect(NAMESPACES.kb).toBe("https://ancient-israel.local/id/");
  });
});

describe("CONTEXT round-trip via jsonld.expand", () => {
  it("expands a sample entity+claim document without throwing, yielding crm:E21_Person", async () => {
    const doc = {
      "@context": CONTEXT,
      "@id": "kb:david",
      "@type": "person",
      name: "David",
      aka: ["David ben Jesse"],
      summary: "Second king of Israel.",
      statement: "David reigned over a united monarchy.",
      assertedBy: "kb:agent/biblical",
      citations: ["kb:source/2sam"],
      tradition: "kb:tradition/jewish",
      framework: "kb:framework/biblical",
      descent: "kb:solomon",
      supports: "kb:claim/united-monarchy",
    };

    const expanded = await jsonld.expand(doc as jsonld.JsonLdDocument);
    expect(Array.isArray(expanded)).toBe(true);

    const personIri = NAMESPACES.crm + "E21_Person";
    const node = expanded.find((n) =>
      Array.isArray(n["@type"]) && n["@type"].includes(personIri),
    );
    expect(node).toBeDefined();

    // name expanded to rdfs:label
    const labelIri = NAMESPACES.rdfs + "label";
    expect(node && labelIri in node).toBe(true);
  });

  it("expands `framework` as an @id-typed reference, not a literal", async () => {
    const doc = {
      "@context": CONTEXT,
      "@id": "kb:claim/x",
      framework: "kb:framework/low-chronology",
    };
    const expanded = await jsonld.expand(doc as jsonld.JsonLdDocument);
    const node = expanded[0] as Record<string, unknown>;
    const frameworkIri = NAMESPACES.kb + "chronologyFramework";
    const value = node[frameworkIri] as unknown[];
    expect(value).toBeDefined();
    expect(value[0]).toEqual({ "@id": NAMESPACES.kb + "framework/low-chronology" });
  });

  it("expands @type shorthands for every entity type to its ontology class", async () => {
    for (const t of enumValues(EntityType)) {
      const doc = { "@context": CONTEXT, "@id": "kb:x", "@type": t, name: "X" };
      const expanded = await jsonld.expand(doc as jsonld.JsonLdDocument);
      const types = expanded[0]?.["@type"] as string[] | undefined;
      // Classes may be crm:- or kb:-prefixed (deity maps to kb:Deity); expand
      // whichever prefix the compact IRI uses.
      const compact = TYPE_CLASS[t as keyof typeof TYPE_CLASS];
      const expectedIri = compact.startsWith("kb:")
        ? compact.replace("kb:", NAMESPACES.kb)
        : compact.replace("crm:", NAMESPACES.crm);
      expect(types).toContain(expectedIri);
    }
  });
});
