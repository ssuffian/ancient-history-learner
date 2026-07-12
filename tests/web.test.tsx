// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { WebProjection } from "@/lib/projections/types";

// The graph reads its initial focus from `?focus=` via useSearchParams. Mock
// next/navigation so it renders outside an App Router context; `mockSearch`
// (mock-prefixed so the hoisted factory may close over it) supplies the query
// string per test.
let mockSearch = "";
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(mockSearch),
}));

import { WebGraph } from "@/components/WebGraph";

afterEach(cleanup);
beforeEach(() => {
  mockSearch = "";
});

const fixture: WebProjection = {
  nodes: [
    { id: "moses", type: "person", name: "Moses" },
    { id: "aaron", type: "person", name: "Aaron" },
    { id: "amram", type: "person", name: "Amram" },
    { id: "pharaoh", type: "person", name: "Pharaoh" },
    { id: "egypt", type: "place", name: "Egypt" },
  ],
  edges: [
    { from: "moses", to: "amram", type: "descent", label: "son of", stories: [] },
    {
      from: "moses",
      to: "pharaoh",
      type: "conflict",
      label: "confronted",
      stories: [{ id: "the-plagues", title: "The Plagues" }],
    },
    { from: "aaron", to: "amram", type: "descent", label: "son of", stories: [] },
    { from: "moses", to: "aaron", type: "alliance", stories: [] },
  ],
};

/** The ledger — a readable list mirroring the ego view. */
function ledger() {
  return document.querySelector("[data-web-ledger]") as HTMLElement;
}
function ledgerRows() {
  return Array.from(document.querySelectorAll("[data-ledger-row]"));
}
/** Spoke groups in the tablet SVG — one per (merged) neighbor edge. */
function spokes() {
  return Array.from(document.querySelectorAll("[data-spoke]"));
}

describe("WebGraph", () => {
  it("renders the default focus (first person) and its neighbors", () => {
    render(<WebGraph projection={fixture} />);
    // Default focus should be Moses (first person node, no importance set).
    expect(screen.getAllByText("Moses").length).toBeGreaterThan(0);
    // Neighbors of Moses: amram (descent), pharaoh (conflict), aaron (alliance).
    expect(screen.getAllByText("Amram").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Pharaoh").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Aaron").length).toBeGreaterThan(0);
    // Egypt is not a neighbor of Moses and should not appear in the ego-graph SVG.
    expect(document.querySelector('[data-node-id="egypt"]')).toBeFalsy();
  });

  it("defaults focus to the highest-importance node, not the first in the list", () => {
    // Abner sorts first but David is far more important — David must win, the
    // exact bug from the usability test (default was the alphabetical accident).
    const byImportance: WebProjection = {
      nodes: [
        { id: "abner", type: "person", name: "Abner", importance: 4 },
        { id: "david", type: "person", name: "David", importance: 99 },
      ],
      edges: [{ from: "abner", to: "david", type: "conflict", stories: [] }],
    };
    render(<WebGraph projection={byImportance} />);
    expect(screen.getByRole("heading", { level: 2, name: "David" })).toBeTruthy();
  });

  it("prefers the most important PERSON over a higher-scoring collective hub", () => {
    // Israelites out-degrees every protagonist, but a tribe is a poor first
    // answer to "who stands around whom" — David must still win.
    const withHub: WebProjection = {
      nodes: [
        { id: "israelites", type: "people", name: "Israelites", importance: 56 },
        { id: "david", type: "person", name: "David", importance: 34 },
        { id: "abner", type: "person", name: "Abner", importance: 4 },
      ],
      edges: [
        { from: "david", to: "israelites", type: "covenant", stories: [] },
        { from: "abner", to: "israelites", type: "tribal-membership", stories: [] },
      ],
    };
    render(<WebGraph projection={withHub} />);
    expect(screen.getByRole("heading", { level: 2, name: "David" })).toBeTruthy();
  });

  it("gives each neighbor node its own profile link, distinct from re-centering", () => {
    render(<WebGraph projection={fixture} />);
    // Amram is a person neighbor of Moses; it should expose a direct profile link.
    const amramGroup = document.querySelector('[data-node-id="amram"]');
    expect(amramGroup).toBeTruthy();
    const amramLink = amramGroup!.querySelector('a[href="/people/amram"]');
    expect(amramLink).toBeTruthy();
    // Pharaoh (person) is also a neighbor; assert its profile link route too.
    const pharaohGroup = document.querySelector('[data-node-id="pharaoh"]');
    const pharaohLink = pharaohGroup!.querySelector('a[href="/people/pharaoh"]');
    expect(pharaohLink).toBeTruthy();
  });

  it("initializes the focus from a valid ?focus= param on first render", () => {
    mockSearch = "focus=aaron";
    render(<WebGraph projection={fixture} />);
    // Focus header names Aaron, not the default first-person (Moses).
    expect(screen.getByRole("heading", { level: 2, name: "Aaron" })).toBeTruthy();
    // Aaron's neighbors are amram + moses; pharaoh is only reachable from Moses.
    expect(document.querySelector('[data-node-id="amram"]')).toBeTruthy();
    expect(document.querySelector('[data-node-id="moses"]')).toBeTruthy();
    expect(document.querySelector('[data-node-id="pharaoh"]')).toBeFalsy();
  });

  it("falls back to the default focus when ?focus= is absent or names no node", () => {
    mockSearch = "focus=nobody";
    render(<WebGraph projection={fixture} />);
    // Invalid id → default focus (Moses, highest/first here).
    expect(screen.getByRole("heading", { level: 2, name: "Moses" })).toBeTruthy();
  });

  it("re-renders neighbors when a different focus is selected", () => {
    render(<WebGraph projection={fixture} />);
    const select = screen.getByLabelText("Focus entity") as HTMLSelectElement;
    fireEvent.change(select, { target: { value: "aaron" } });
    // Now focus is Aaron; neighbors: amram (descent), moses (alliance).
    expect(document.querySelector('[data-node-id="amram"]')).toBeTruthy();
    expect(document.querySelector('[data-node-id="moses"]')).toBeTruthy();
    // Pharaoh is only reachable from Moses, not Aaron.
    expect(document.querySelector('[data-node-id="pharaoh"]')).toBeFalsy();
  });

  it("merges parallel edges to the same neighbor into ONE node and ONE spoke", () => {
    // The two-Sauls bug: David → Saul via two relationships. Must render a
    // single Saul node and a single spoke, not two.
    const twoSaul: WebProjection = {
      nodes: [
        { id: "david", type: "person", name: "David", importance: 100 },
        { id: "saul", type: "person", name: "Saul", importance: 50 },
      ],
      edges: [
        {
          from: "david",
          to: "saul",
          type: "succession",
          label: "Succeeded Saul as king of Israel",
          stories: [],
        },
        { from: "david", to: "saul", type: "conflict", label: "allied with", stories: [] },
      ],
    };
    render(<WebGraph projection={twoSaul} />);
    // Exactly one Saul node, one spoke.
    expect(document.querySelectorAll('[data-node-id="saul"]').length).toBe(1);
    expect(spokes().length).toBe(1);
    // The merged edge shows the highest-signal (shortest) gloss as primary…
    expect(within(ledger()).getAllByText(/allied with/i).length).toBeGreaterThan(0);
    // …a "+N more" affordance for the folded glosses…
    expect(screen.getAllByText(/\+1 more/i).length).toBeGreaterThan(0);
    // …and every gloss is still visible in the ledger detail.
    expect(
      within(ledger()).getAllByText(/Succeeded Saul as king of Israel/i).length,
    ).toBeGreaterThan(0);
  });

  it("isolate semantics: tapping Descent shows ONLY descent ties (and keeps descent visible)", () => {
    render(<WebGraph projection={fixture} />);
    const descentChip = screen.getByRole("button", { name: /descent/i });
    // Default: all threads on, so every chip reads pressed.
    expect(descentChip.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(descentChip);
    // Descent is now isolated — descent edges STAY visible (the regression).
    expect(document.querySelector('[data-edge-type="descent"]')).toBeTruthy();
    // Other threads are hidden.
    expect(document.querySelector('[data-edge-type="conflict"]')).toBeFalsy();
    expect(document.querySelector('[data-edge-type="alliance"]')).toBeFalsy();
    // Amram (descent) remains; Pharaoh (conflict-only) drops out.
    expect(document.querySelector('[data-node-id="amram"]')).toBeTruthy();
    expect(document.querySelector('[data-node-id="pharaoh"]')).toBeFalsy();
    // The isolated chip is the only pressed one.
    expect(descentChip.getAttribute("aria-pressed")).toBe("true");
    expect(
      screen.getByRole("button", { name: /conflict/i }).getAttribute("aria-pressed"),
    ).toBe("false");
  });

  it("tapping the isolated thread again returns to all threads", () => {
    render(<WebGraph projection={fixture} />);
    const descentChip = screen.getByRole("button", { name: /descent/i });
    fireEvent.click(descentChip); // isolate descent
    expect(document.querySelector('[data-edge-type="conflict"]')).toBeFalsy();
    fireEvent.click(descentChip); // back to all
    expect(document.querySelector('[data-edge-type="conflict"]')).toBeTruthy();
    expect(document.querySelector('[data-edge-type="descent"]')).toBeTruthy();
    expect(document.querySelector('[data-edge-type="alliance"]')).toBeTruthy();
  });

  it("renders a StoryChip linking to the story for an edge that carries story refs", () => {
    render(<WebGraph projection={fixture} />);
    // The Moses↔Pharaoh conflict edge carries the story "The Plagues".
    const chip = document.querySelector('a[href="/stories/the-plagues"]');
    expect(chip).toBeTruthy();
    expect(chip!.textContent).toContain("The Plagues");
  });

  it("shows an authored edge label verbatim, and the PHRASE-map phrase when none is authored", () => {
    render(<WebGraph projection={fixture} />);
    // moses→amram carries the authored label "son of".
    expect(within(ledger()).getAllByText(/son of/i).length).toBeGreaterThan(0);
    // moses→aaron (alliance) has no authored label → humanized PHRASE text.
    expect(within(ledger()).getAllByText(/allied with/i).length).toBeGreaterThan(0);
  });

  it("lists one ledger row per visible neighbor and drops rows when a thread is isolated", () => {
    render(<WebGraph projection={fixture} />);
    // Moses has three neighbors → three ledger rows.
    expect(ledgerRows().length).toBe(3);
    // Isolate descent.
    fireEvent.click(screen.getByRole("button", { name: /descent/i }));
    const rows = ledgerRows();
    expect(rows.length).toBe(1);
    expect(rows[0].getAttribute("data-edge-type")).toBe("descent");
  });

  it("exposes a labeled re-center control on a neighbor (not a bare icon)", () => {
    render(<WebGraph projection={fixture} />);
    const amramGroup = document.querySelector('[data-node-id="amram"]') as HTMLElement;
    // The re-center control reveals on hover — a calm tablet at rest.
    fireEvent.mouseEnter(amramGroup);
    const focusBtn = within(amramGroup).getByRole("button", { name: /focus on amram/i });
    expect(focusBtn).toBeTruthy();
    // It has a visible text label, not an empty icon.
    expect(focusBtn.textContent?.toLowerCase()).toContain("focus");
    fireEvent.click(focusBtn);
    // Re-centers on Amram.
    expect(screen.getByRole("heading", { level: 2, name: "Amram" })).toBeTruthy();
  });
});

describe("Connections page", () => {
  it("renders a top-level 'Connections' heading", async () => {
    const { default: WebPage } = await import("@/app/web/page");
    render(await WebPage());
    expect(
      screen.getByRole("heading", { level: 1, name: /connections/i }),
    ).toBeTruthy();
  });
});

// --- Track W1: derived "Shared history" edges ------------------------------

describe("WebGraph derived edges (Shared history)", () => {
  const derivedFixture: WebProjection = {
    nodes: [
      { id: "moses", type: "person", name: "Moses" },
      { id: "aaron", type: "person", name: "Aaron" },
      { id: "miriam", type: "person", name: "Miriam" },
    ],
    edges: [
      { from: "moses", to: "aaron", type: "alliance", stories: [] },
      {
        from: "moses",
        to: "miriam",
        type: "event",
        stories: [],
        derived: true,
        via: { kind: "event", id: "the-crossing", title: "The Crossing" },
      },
    ],
  };

  it("renders derived edges dashed with a data-derived marker, on by default", () => {
    render(<WebGraph projection={derivedFixture} />);
    const spoke = document.querySelector('[data-spoke][data-derived]') as HTMLElement;
    expect(spoke).toBeTruthy();
    const line = spoke.querySelector("line")!;
    expect(line.getAttribute("stroke-dasharray")).toBeTruthy();
    // The ledger row is marked derived and phrased as co-occurrence, not a claim.
    const row = document.querySelector('[data-ledger-row][data-derived]') as HTMLElement;
    expect(row).toBeTruthy();
    expect(row.textContent).toContain("appears together in The Crossing");
  });

  it("offers a 'Shared history' chip that hides derived edges when toggled off", () => {
    render(<WebGraph projection={derivedFixture} />);
    const chip = screen.getByRole("button", { name: /shared history/i });
    expect(chip.getAttribute("aria-pressed")).toBe("true"); // on by default
    fireEvent.click(chip);
    expect(chip.getAttribute("aria-pressed")).toBe("false");
    // The derived neighbor (Miriam) disappears; the authored one (Aaron) stays.
    expect(document.querySelector('[data-node-id="miriam"]')).toBeFalsy();
    expect(document.querySelector('[data-node-id="aaron"]')).toBeTruthy();
    // Toggle back on: Miriam returns.
    fireEvent.click(chip);
    expect(document.querySelector('[data-node-id="miriam"]')).toBeTruthy();
  });

  it("keeps derived types out of the authored thread chips and shows a legend entry", () => {
    render(<WebGraph projection={derivedFixture} />);
    // No isolate chip named after the derived pseudo-type "event".
    const chips = screen.getAllByRole("button", { name: /^(alliance|event)$/i });
    expect(chips.map((c) => c.textContent)).toEqual(["alliance"]);
    // Legend names the dashed computed tie.
    expect(screen.getByText(/shared history \(computed\)/i)).toBeTruthy();
  });
});
