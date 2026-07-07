import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ClaimBadge } from "@/components/ClaimBadge";
import { EntityLink } from "@/components/EntityLink";
import { buildGraph } from "@/lib/graph";
import { loadKnowledgeBase } from "@/lib/content";
import path from "node:path";

describe("components", () => {
  it("ClaimBadge shows provenance and certainty labels", () => {
    const html = renderToStaticMarkup(<ClaimBadge provenance="biblical" certainty="textual" />);
    expect(html).toContain("biblical");
    expect(html).toContain("textual");
  });

  it("EntityLink resolves an id to a named link with the right route", async () => {
    const g = buildGraph(await loadKnowledgeBase(path.join(__dirname, "fixtures/valid")));
    const html = renderToStaticMarkup(<EntityLink id="david" graph={g} />);
    expect(html).toContain("/people/david");
    expect(html).toContain("David");
  });

  it("EntityLink falls back to raw id when unknown", async () => {
    const g = buildGraph(await loadKnowledgeBase(path.join(__dirname, "fixtures/valid")));
    const html = renderToStaticMarkup(<EntityLink id="nobody" graph={g} />);
    expect(html).toContain("nobody");
  });
});
