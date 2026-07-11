// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { BrowseView, type BrowseSection } from "@/components/BrowseView";

afterEach(cleanup);

const WITHOUT_DEITIES: BrowseSection[] = [
  { type: "person", items: [{ id: "david", name: "David", type: "person", tagline: "Shepherd king." }] },
  { type: "people", items: [{ id: "israelites", name: "Israelites", type: "people" }] },
  { type: "place", items: [{ id: "hebron", name: "Hebron", type: "place" }] },
  { type: "event", items: [{ id: "anointing", name: "David anointed", type: "event" }] },
];

const WITH_DEITIES: BrowseSection[] = [
  ...WITHOUT_DEITIES,
  { type: "deity", items: [{ id: "yhwh", name: "YHWH", type: "deity", tagline: "The God of Israel." }] },
];

describe("BrowseView", () => {
  it("renders a section heading and cards for every populated type", () => {
    render(<BrowseView sections={WITHOUT_DEITIES} />);
    expect(screen.getByRole("heading", { name: /^People ·/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /^Peoples ·/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /^Places ·/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /^Events ·/ })).toBeTruthy();
    const davidCard = document.querySelector('a[href="/people/david"]');
    expect(davidCard).toBeTruthy();
    expect(davidCard!.textContent).toContain("David");
  });

  it("renders NO Deities section when there are no deities", () => {
    render(<BrowseView sections={WITHOUT_DEITIES} />);
    expect(screen.queryByRole("heading", { name: /Deities/ })).toBeNull();
    expect(screen.queryByText("YHWH")).toBeNull();
  });

  it("renders a Deities section (routing to /deities/<id>) only when deities exist", () => {
    render(<BrowseView sections={WITH_DEITIES} />);
    expect(screen.getByRole("heading", { name: /Deities/ })).toBeTruthy();
    const yhwhCard = document.querySelector('a[href="/deities/yhwh"]');
    expect(yhwhCard).toBeTruthy();
    expect(yhwhCard!.textContent).toContain("YHWH");
  });

  it("filters to a single type when its chip is activated", () => {
    render(<BrowseView sections={WITH_DEITIES} />);
    fireEvent.click(screen.getByRole("button", { name: /^Places$/ }));
    expect(screen.getByRole("heading", { name: /^Places ·/ })).toBeTruthy();
    // Other sections are hidden while a filter is active.
    expect(screen.queryByRole("heading", { name: /^People ·/ })).toBeNull();
    expect(screen.queryByRole("heading", { name: /Deities/ })).toBeNull();
  });
});
