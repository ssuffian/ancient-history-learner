import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import path from "node:path";
import { buildGraph } from "@/lib/graph";
import { loadKnowledgeBase } from "@/lib/content";
import {
  Breadcrumbs,
  entityCrumbs,
  storyCrumbs,
  eraCrumbs,
} from "@/components/Breadcrumbs";
import { TimeStrip } from "@/components/TimeStrip";
import type { TimeContext } from "@/lib/projections/time-context";
import type { EraRef } from "@/lib/projections/types";

const fixtureDir = path.join(__dirname, "fixtures/valid");

describe("Breadcrumbs", () => {
  it("renders a labelled nav; the last crumb is current (not a link)", () => {
    const html = renderToStaticMarkup(
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Here" }]} />,
    );
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain('href="/"');
    expect(html).toContain('aria-current="page"');
    // "Here" is the current page → not wrapped in an anchor.
    expect(html).not.toContain('href="/here"');
  });

  it("renders nothing for an empty trail", () => {
    expect(renderToStaticMarkup(<Breadcrumbs items={[]} />)).toBe("");
  });

  it("entity trail with an era: Home › After the Torah › <Era> › <Entity>", () => {
    const era: EraRef = { id: "united-monarchy", title: "United Monarchy", dating: "anchored" };
    const crumbs = entityCrumbs("David", era);
    expect(crumbs.map((c) => c.label)).toEqual(["Home", "After the Torah", "United Monarchy", "David"]);
    expect(crumbs[1].href).toBe("/after");
    expect(crumbs[2].href).toBe("/eras/united-monarchy");
    // Last crumb (the entity) is unlinked.
    expect(crumbs[3].href).toBeUndefined();
  });

  it("entity trail without an era: Home › After the Torah › <Entity>", () => {
    const crumbs = entityCrumbs("Melchizedek");
    expect(crumbs.map((c) => c.label)).toEqual(["Home", "After the Torah", "Melchizedek"]);
    expect(crumbs[1].href).toBe("/after");
  });

  it("story trail: Home › Stories › <Story>", () => {
    const crumbs = storyCrumbs("David and Goliath");
    expect(crumbs.map((c) => c.label)).toEqual(["Home", "Stories", "David and Goliath"]);
    expect(crumbs[1].href).toBe("/stories");
    expect(crumbs[2].href).toBeUndefined();
  });

  it("era trail: Home › After the Torah › <Era>", () => {
    const crumbs = eraCrumbs("The Exile");
    expect(crumbs.map((c) => c.label)).toEqual(["Home", "After the Torah", "The Exile"]);
    expect(crumbs[1].href).toBe("/after");
    expect(crumbs[2].href).toBeUndefined();
  });
});

describe("TimeStrip", () => {
  const ctx: TimeContext = {
    span: { from: -1000, to: -960 },
    midpoint: -980,
    era: { id: "united-monarchy", title: "United Monarchy", dating: "anchored" },
    anchors: [
      {
        id: "crucifixion-of-jesus",
        label: "Jesus",
        direction: "before",
        years: 1010,
        deltaText: "~1010 years before Jesus",
      },
    ],
    contemporaries: [{ id: "david", name: "David" }],
  };

  it("renders era, anchor delta, contemporaries, and the timeline link", async () => {
    const g = buildGraph(await loadKnowledgeBase(fixtureDir));
    const html = renderToStaticMarkup(<TimeStrip context={ctx} graph={g} />);
    // Era chip.
    expect(html).toContain("United Monarchy");
    expect(html).toContain('href="/eras/united-monarchy"');
    // Anchor delta prose (computed, not a claim — plain text, no badge).
    expect(html).toContain("~1010 years before Jesus");
    // Contemporary.
    expect(html).toContain("contemporary with");
    expect(html).toContain("David");
    // Timeline CTA links to the span midpoint.
    expect(html).toContain("/timeline?at=-980");
    expect(html).toContain("see this moment on the timeline");
  });

  it("renders nothing when the entity has no resolvable dates", async () => {
    const g = buildGraph(await loadKnowledgeBase(fixtureDir));
    expect(renderToStaticMarkup(<TimeStrip context={null} graph={g} />)).toBe("");
  });
});
