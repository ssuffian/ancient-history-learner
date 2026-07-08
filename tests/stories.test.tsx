// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { SceneCard } from "@/components/SceneCard";
import { CastCard } from "@/components/CastCard";
import { StoryCard } from "@/components/StoryCard";
import type { StoryScene } from "@/lib/projections/types";

afterEach(cleanup);

const sceneWithPlace: StoryScene = {
  eventId: "valley-of-elah-duel",
  name: "The Duel in the Valley of Elah",
  from: -1025,
  to: -1015,
  placeId: "elah",
  placeName: "Valley of Elah",
  summary: "A shepherd answers a giant no soldier would face.",
};

describe("SceneCard", () => {
  it("renders the evidence link, place link, year chips and the Meanwhile link", () => {
    render(<SceneCard scene={sceneWithPlace} number={2} />);

    // Read-the-evidence CTA → the event profile.
    const evidence = screen.getByRole("link", { name: /read the evidence/i });
    expect(evidence.getAttribute("href")).toBe("/events/valley-of-elah-duel");

    // Place link → the place profile, showing the place name.
    const place = screen.getByRole("link", { name: /valley of elah/i });
    expect(place.getAttribute("href")).toBe("/places/elah");

    // YearChip range text.
    expect(screen.getByText("1025 BCE")).toBeTruthy();
    expect(screen.getByText("1015 BCE")).toBeTruthy();

    // Meanwhile → the timeline at the rounded midpoint of from..to.
    // midpoint of -1025..-1015 = round(-1020) = -1020.
    const meanwhile = screen.getByRole("link", { name: /meanwhile/i });
    expect(meanwhile.getAttribute("href")).toBe("/timeline?at=-1020");

    // The scene number is shown.
    expect(screen.getByText("2")).toBeTruthy();
    // The event name is shown.
    expect(screen.getByText(/The Duel in the Valley of Elah/)).toBeTruthy();
  });

  it("renders no place link when the scene has no place (no dead anchor)", () => {
    const noPlace: StoryScene = { ...sceneWithPlace, placeId: undefined, placeName: undefined };
    render(<SceneCard scene={noPlace} number={1} />);
    expect(screen.queryByRole("link", { name: /valley of elah/i })).toBeNull();
    // Evidence + Meanwhile links still present.
    expect(screen.getByRole("link", { name: /read the evidence/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /meanwhile/i })).toBeTruthy();
  });
});

describe("StoryCard", () => {
  it("renders the title link, hook, and an optional meta slot", () => {
    render(
      <StoryCard
        id="david-and-goliath"
        title="David and Goliath"
        hook="A shepherd boy faces a giant."
        meta={<span>3 scenes · 4 characters</span>}
      />,
    );

    const link = screen.getByRole("link", { name: /david and goliath/i });
    expect(link.getAttribute("href")).toBe("/stories/david-and-goliath");

    expect(screen.getByText("A shepherd boy faces a giant.")).toBeTruthy();
    expect(screen.getByText("3 scenes · 4 characters")).toBeTruthy();
  });

  it("renders without a meta slot when none is given", () => {
    render(<StoryCard id="foo" title="Foo" hook="A hook." />);
    expect(screen.getByRole("link", { name: /foo/i })).toBeTruthy();
    expect(screen.getByText("A hook.")).toBeTruthy();
  });
});

describe("CastCard", () => {
  it("links the name by entity type and renders the story role in italic", () => {
    render(
      <CastCard
        entityId="david"
        name="David"
        type="person"
        role="the anointed shepherd-king"
        tagline="Israel's second king"
      />,
    );
    const link = screen.getByRole("link", { name: /david/i });
    expect(link.getAttribute("href")).toBe("/people/david");

    const role = screen.getByText(/the anointed shepherd-king/i);
    expect(role.tagName).toBe("EM");
    // The entity tagline is surfaced when present.
    expect(screen.getByText(/Israel's second king/)).toBeTruthy();
  });

  it("renders the name as plain text (no anchor) for an unresolved type", () => {
    render(<CastCard entityId="mystery" name="Mystery" type="unknown" role="a bystander" />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Mystery")).toBeTruthy();
  });
});
