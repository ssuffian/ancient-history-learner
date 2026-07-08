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
  return document.querySelector('[data-web-ledger]') as HTMLElement;
}
function ledgerRows() {
  return Array.from(document.querySelectorAll('[data-ledger-row]'));
}

describe("WebGraph", () => {
  it("renders the default focus (first person) and its neighbors", () => {
    render(<WebGraph projection={fixture} />);
    // Default focus should be Moses (first person node).
    expect(screen.getAllByText("Moses").length).toBeGreaterThan(0);
    // Neighbors of Moses: amram (descent), pharaoh (conflict), aaron (alliance).
    expect(screen.getAllByText("Amram").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Pharaoh").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Aaron").length).toBeGreaterThan(0);
    // Egypt is not a neighbor of Moses and should not appear in the ego-graph SVG.
    expect(document.querySelector('[data-node-id="egypt"]')).toBeFalsy();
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
    // Invalid id → default first-person focus (Moses).
    expect(screen.getByRole("heading", { level: 2, name: "Moses" })).toBeTruthy();
  });

  it("re-renders neighbors when a different focus is selected", () => {
    render(<WebGraph projection={fixture} />);
    const select = screen.getByLabelText(/focus/i) as HTMLSelectElement;
    fireEvent.change(select, { target: { value: "aaron" } });
    // Now focus is Aaron; neighbors: amram (descent), moses (alliance).
    expect(document.querySelector('[data-node-id="amram"]')).toBeTruthy();
    expect(document.querySelector('[data-node-id="moses"]')).toBeTruthy();
    // Pharaoh is only reachable from Moses, not Aaron.
    expect(document.querySelector('[data-node-id="pharaoh"]')).toBeFalsy();
  });

  it("hides an edge type's edges/neighbors when its filter chip is toggled off", () => {
    render(<WebGraph projection={fixture} />);
    // Edge-type filters are chip buttons (aria-pressed), consistent with the timeline.
    const conflictChip = screen.getByRole("button", { name: /conflict/i });
    expect(conflictChip.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(conflictChip);
    expect(conflictChip.getAttribute("aria-pressed")).toBe("false");
    // Pharaoh (only reachable via the conflict edge) should now be hidden.
    expect(document.querySelector('[data-node-id="pharaoh"]')).toBeFalsy();
    // Amram (descent) should still be visible.
    expect(document.querySelector('[data-node-id="amram"]')).toBeTruthy();
    expect(document.querySelector('[data-edge-type="conflict"]')).toBeFalsy();
    expect(document.querySelector('[data-edge-type="descent"]')).toBeTruthy();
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

  it("lists one ledger row per visible edge and drops rows for filtered-out types", () => {
    render(<WebGraph projection={fixture} />);
    // Moses has three visible edges → three ledger rows.
    expect(ledgerRows().length).toBe(3);
    // Filter out conflict.
    fireEvent.click(screen.getByRole("button", { name: /conflict/i }));
    const rows = ledgerRows();
    expect(rows.length).toBe(2);
    expect(rows.some((r) => r.getAttribute("data-edge-type") === "conflict")).toBe(false);
    expect(rows.some((r) => r.getAttribute("data-edge-type") === "descent")).toBe(true);
  });
});
