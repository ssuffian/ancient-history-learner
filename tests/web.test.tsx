// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { WebGraph } from "@/components/WebGraph";
import type { WebProjection } from "@/lib/projections/types";

afterEach(cleanup);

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
    { from: "moses", to: "pharaoh", type: "conflict", label: "confronted", stories: [] },
    { from: "aaron", to: "amram", type: "descent", label: "son of", stories: [] },
    { from: "moses", to: "aaron", type: "alliance", stories: [] },
  ],
};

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
    // Egypt is a place neighbor of nobody in this fixture's default focus, but
    // pharaoh (person) is; assert its profile link route too.
    const pharaohGroup = document.querySelector('[data-node-id="pharaoh"]');
    const pharaohLink = pharaohGroup!.querySelector('a[href="/people/pharaoh"]');
    expect(pharaohLink).toBeTruthy();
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

  it("hides an edge type's edges/neighbors when unchecked, keeping others visible", () => {
    render(<WebGraph projection={fixture} />);
    const conflictCheckbox = screen.getByLabelText(/conflict/i) as HTMLInputElement;
    expect(conflictCheckbox.checked).toBe(true);
    fireEvent.click(conflictCheckbox);
    // Pharaoh (only reachable via the conflict edge) should now be hidden.
    expect(document.querySelector('[data-node-id="pharaoh"]')).toBeFalsy();
    // Amram (descent) should still be visible.
    expect(document.querySelector('[data-node-id="amram"]')).toBeTruthy();
    expect(document.querySelector('[data-edge-type="conflict"]')).toBeFalsy();
    expect(document.querySelector('[data-edge-type="descent"]')).toBeTruthy();
  });
});
