// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TimelineBoard } from "@/components/TimelineBoard";
import type { TimelineProjection } from "@/lib/projections/types";

afterEach(cleanup);

const fixture: TimelineProjection = {
  lanes: [
    { id: "israelites", name: "Israelites" },
    { id: "philistines", name: "Philistines" },
  ],
  events: [
    {
      id: "david-anointed",
      name: "David anointed",
      laneId: "israelites",
      from: -1025,
      to: -1005,
      byFramework: { "low-chronology": { from: -1015, to: -995 } },
      certainty: "textual",
      provenance: "biblical",
      placeId: "bethlehem",
      participants: ["david", "samuel"],
    },
    {
      id: "battle-aphek",
      name: "Battle at Aphek",
      laneId: "philistines",
      from: -1050,
      to: -1050,
      certainty: "attested",
      provenance: "archaeological",
      placeId: "aphek",
      participants: [],
    },
    {
      id: "legendary-event",
      name: "Legendary event",
      laneId: "israelites",
      from: -1100,
      to: -1080,
      certainty: "unattested",
      provenance: "traditional",
      participants: [],
    },
  ],
  frameworks: [{ id: "low-chronology", label: "Low Chronology" }],
};

describe("TimelineBoard", () => {
  it("renders every lane name and every event name", () => {
    render(<TimelineBoard projection={fixture} />);
    expect(screen.getByText("Israelites")).toBeTruthy();
    expect(screen.getByText("Philistines")).toBeTruthy();
    expect(screen.getByText("David anointed")).toBeTruthy();
    expect(screen.getByText("Battle at Aphek")).toBeTruthy();
    expect(screen.getByText("Legendary event")).toBeTruthy();
  });

  it("toggling to a framework changes an event's date label", () => {
    const { container } = render(<TimelineBoard projection={fixture} />);
    const davidLabel = () =>
      [...container.querySelectorAll("title")].find((t) =>
        t.textContent?.startsWith("David anointed"),
      )?.textContent ?? "";

    // Default framework: David anointed starts at 1025 BCE.
    expect(davidLabel()).toContain("1025 BCE");
    expect(davidLabel()).not.toContain("1015 BCE");

    fireEvent.click(screen.getByRole("button", { name: "Low Chronology" }));

    // Low chronology override: David anointed now starts at 1015 BCE.
    expect(davidLabel()).toContain("1015 BCE");
    expect(davidLabel()).not.toContain("1025 BCE");
  });

  it("unchecking a provenance filter removes the matching event from the DOM", () => {
    render(<TimelineBoard projection={fixture} />);
    expect(screen.queryByText("Battle at Aphek")).toBeTruthy();

    fireEvent.click(screen.getByRole("checkbox", { name: /archaeological/i }));

    expect(screen.queryByText("Battle at Aphek")).toBeNull();
    // Other events remain.
    expect(screen.queryByText("David anointed")).toBeTruthy();
  });

  it("clicking an event opens a side panel with its details", () => {
    render(<TimelineBoard projection={fixture} />);
    fireEvent.click(screen.getByText("David anointed"));
    const panel = screen.getByRole("complementary");
    expect(panel.textContent).toContain("David anointed");
    expect(panel.textContent).toContain("biblical");
    expect(panel.textContent).toContain("textual");
    // Links to its own profile and its place.
    expect(panel.querySelector('a[href="/events/david-anointed"]')).toBeTruthy();
    expect(panel.querySelector('a[href="/places/bethlehem"]')).toBeTruthy();
  });
});
