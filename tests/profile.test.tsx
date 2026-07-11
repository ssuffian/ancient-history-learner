// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import path from "node:path";
import { EntityLink } from "@/components/EntityLink";
import { RelationshipList } from "@/components/RelationshipList";
import { FamilyStrip } from "@/components/FamilyStrip";
import { buildGraph, type Graph } from "@/lib/graph";
import { loadKnowledgeBase, type KnowledgeBase, type LoadedEntity } from "@/lib/content";
import { Entity } from "@/lib/schema";
import type { ProfileRelationship } from "@/lib/projections/types";

const KINSHIP = path.join(__dirname, "fixtures/kinship");
const VALID = path.join(__dirname, "fixtures/valid");

function kbFrom(records: unknown[]): KnowledgeBase {
  const entities = new Map<string, LoadedEntity>();
  for (const raw of records) {
    const entity = Entity.parse(raw);
    entities.set(entity.id, { entity, body: "", filePath: `mem/${entity.id}` });
  }
  return {
    entities,
    sources: new Map(),
    agents: new Map(),
    frameworks: new Map(),
    stories: new Map(),
    eras: new Map(),
  };
}

function rel(over: Partial<ProfileRelationship>): ProfileRelationship {
  return {
    to: "x",
    toName: "X",
    type: "conflict",
    direction: "out",
    claims: [],
    ...over,
  };
}

afterEach(cleanup);

describe("RelationshipList grouping", () => {
  let g: Graph;
  beforeAll(async () => {
    g = buildGraph(await loadKnowledgeBase(VALID));
  });

  it("renders plain-English thread headers in the fixed order", () => {
    const rels: ProfileRelationship[] = [
      rel({ to: "saul", toName: "Saul", type: "tribal-membership" }),
      rel({ to: "david", toName: "David", type: "succession" }),
      rel({ to: "saul", toName: "Saul", type: "alliance" }),
      rel({ to: "david", toName: "David", type: "conflict" }),
      rel({ to: "saul", toName: "Saul", type: "descent" }),
    ];
    const html = renderToStaticMarkup(<RelationshipList relationships={rels} graph={g} />);
    // NB: "&" HTML-escapes to "&amp;" in static markup.
    const order = [
      "Family",
      "Rivals &amp; wars",
      "Allies &amp; covenants",
      "Succession",
      "Tribe &amp; people",
    ];
    for (const h of order) expect(html).toContain(h);
    const positions = order.map((h) => html.indexOf(h));
    const sorted = [...positions].sort((a, b) => a - b);
    expect(positions).toEqual(sorted);
  });

  it("omits empty groups", () => {
    const rels = [rel({ to: "saul", toName: "Saul", type: "conflict" })];
    const html = renderToStaticMarkup(<RelationshipList relationships={rels} graph={g} />);
    expect(html).toContain("Rivals &amp; wars");
    expect(html).not.toContain("Family");
    expect(html).not.toContain("Succession");
  });

  it("never nests a target peek link inside a <p> (div-in-p hydration bug)", () => {
    const rels = [rel({ to: "saul", toName: "Saul", type: "conflict" })];
    const { container } = render(<RelationshipList relationships={rels} graph={g} />);
    for (const a of container.querySelectorAll("a")) {
      expect(a.closest("p")).toBeNull();
    }
  });

  it("merges multiple edges to the same target into ONE row (dedupe regression)", () => {
    // Two conflict edges to Saul must render a single Saul row, with both
    // glosses/claims stacked beneath it.
    const rels: ProfileRelationship[] = [
      rel({
        to: "saul",
        toName: "Saul",
        type: "conflict",
        label: "warred with",
        claims: [
          { statement: "First campaign", provenance: "biblical", certainty: "textual", citations: [], relatedClaims: [] },
        ],
      }),
      rel({
        to: "saul",
        toName: "Saul",
        type: "conflict",
        direction: "in",
        label: "pursued by",
        claims: [
          { statement: "Second campaign", provenance: "biblical", certainty: "textual", citations: [], relatedClaims: [] },
        ],
      }),
    ];
    const html = renderToStaticMarkup(<RelationshipList relationships={rels} graph={g} />);
    // Exactly one link to Saul's page.
    const matches = html.match(/\/people\/saul/g) ?? [];
    expect(matches.length).toBe(1);
    // Both edges' claims are still present.
    expect(html).toContain("First campaign");
    expect(html).toContain("Second campaign");
  });
});

describe("FamilyStrip", () => {
  it("renders the Jesse → David → Solomon chain from kinship edges", async () => {
    const g = buildGraph(await loadKnowledgeBase(KINSHIP));
    const html = renderToStaticMarkup(<FamilyStrip id="david" graph={g} />);
    expect(html).toContain("Jesse");
    expect(html).toContain("David");
    expect(html).toContain("Solomon");
    expect(html).toContain("/people/jesse");
    expect(html).toContain("/people/solomon");
  });

  it("renders nothing when the entity has no kinship (degrades on the real corpus)", async () => {
    const g = buildGraph(await loadKnowledgeBase(VALID));
    const html = renderToStaticMarkup(<FamilyStrip id="david" graph={g} />);
    expect(html).toBe("");
  });

  it("never nests a peek link inside a <p> (PeekDrawer renders a <div> → hydration bug)", () => {
    // David with a sibling exercises the siblings row, historically a <p>.
    const kb = kbFrom([
      {
        type: "person",
        id: "david",
        name: "David",
        summary: "King.",
        relationships: [
          { to: "jesse", type: "descent", kinship: "father" },
          { to: "eliab", type: "descent", kinship: "sibling" },
        ],
      },
      { type: "person", id: "jesse", name: "Jesse", summary: "Father." },
      { type: "person", id: "eliab", name: "Eliab", summary: "Brother." },
    ]);
    const g = buildGraph(kb);
    const { container } = render(<FamilyStrip id="david" graph={g} />);
    expect(screen.getByText("Eliab")).toBeTruthy(); // sibling row rendered
    for (const a of container.querySelectorAll("a")) {
      expect(a.closest("p")).toBeNull();
    }
  });

  it("shows spouses inline after self", () => {
    const kb = kbFrom([
      {
        type: "person",
        id: "david",
        name: "David",
        summary: "King.",
        relationships: [
          { to: "jesse", type: "descent", kinship: "father" },
          { to: "michal", type: "marriage", label: "married" },
        ],
      },
      { type: "person", id: "jesse", name: "Jesse", summary: "Father." },
      { type: "person", id: "michal", name: "Michal", summary: "Wife." },
    ]);
    const g = buildGraph(kb);
    const html = renderToStaticMarkup(<FamilyStrip id="david" graph={g} />);
    expect(html).toContain("m. Michal");
  });
});

describe("EntityLink peek link", () => {
  let g: Graph;
  beforeAll(async () => {
    g = buildGraph(await loadKnowledgeBase(VALID));
  });

  it("server-renders a plain <a href> anchor (progressive enhancement)", () => {
    const html = renderToStaticMarkup(<EntityLink id="david" graph={g} />);
    expect(html).toContain("<a");
    expect(html).toContain('href="/people/david"');
    expect(html).toContain("David");
  });

  it("falls back to a span for an unknown id", () => {
    const html = renderToStaticMarkup(<EntityLink id="nobody" graph={g} />);
    expect(html).toContain("nobody");
    expect(html).not.toContain('href="/people/nobody"');
  });

  describe("client interception", () => {
    beforeEach(() => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: "david",
          href: "/people/david",
          name: "David",
          type: "person",
          summary: "King.",
          eraChips: [],
          topConnections: [],
          stories: [],
        }),
      }) as unknown as typeof fetch;
    });

    it("opens the peek drawer on a plain left-click", () => {
      render(<EntityLink id="david" graph={g} />);
      const link = screen.getByRole("link", { name: "David" });
      fireEvent.click(link, { button: 0, detail: 1 });
      expect(screen.getByRole("dialog")).toBeTruthy();
    });

    it("navigates (no drawer) on a modified click", () => {
      render(<EntityLink id="david" graph={g} />);
      const link = screen.getByRole("link", { name: "David" });
      fireEvent.click(link, { button: 0, detail: 1, metaKey: true });
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("navigates (no drawer) on keyboard activation (detail 0)", () => {
      render(<EntityLink id="david" graph={g} />);
      const link = screen.getByRole("link", { name: "David" });
      fireEvent.click(link, { button: 0, detail: 0 });
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });
});
