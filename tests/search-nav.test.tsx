// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

import { SearchPalette } from "@/components/SearchPalette";
import { SiteHeader } from "@/components/SiteHeader";
import { ProfileHeader } from "@/components/ProfileHeader";
import NotFound from "@/app/not-found";
import type { Entry } from "@/lib/find/types";
import type { Profile } from "@/lib/projections/types";

afterEach(() => {
  cleanup();
});

const ENTRIES: Entry[] = [
  { id: "david", href: "/people/david", name: "David", also: ["Dawud"], kind: "Person", text: "Shepherd king.", weight: 60 },
  { id: "saul", href: "/people/saul", name: "Saul", also: [], kind: "Person", text: "First king.", weight: 50 },
  { id: "hebron", href: "/places/hebron", name: "Hebron", also: [], kind: "Place", weight: 40 },
  { id: "goliath", href: "/stories/david-and-goliath", name: "David & Goliath", also: [], kind: "Story", text: "A shepherd, a giant.", weight: 2 },
  { id: "shibboleth", name: "Shibboleth", also: [], kind: "Saying", text: "A word that shows who belongs.", weight: 5 },
];

function openWith(fire: () => void) {
  render(<SearchPalette entries={ENTRIES} />);
  expect(screen.queryByRole("dialog")).toBeNull();
  fire();
  return screen.getByRole("dialog", { name: "Search" });
}

describe("SearchPalette", () => {
  it("opens on ⌘K and says what it is for", () => {
    const dialog = openWith(() => fireEvent.keyDown(document, { key: "k", metaKey: true }));
    expect(dialog).toBeTruthy();
    expect(screen.getByText(/Heard something/)).toBeTruthy();
  });

  it("opens on Ctrl+K", () => {
    openWith(() => fireEvent.keyDown(document, { key: "k", ctrlKey: true }));
    expect(screen.getByRole("dialog", { name: "Search" })).toBeTruthy();
  });

  it("opens on the '/' shortcut", () => {
    openWith(() => fireEvent.keyDown(document, { key: "/" }));
    expect(screen.getByRole("dialog", { name: "Search" })).toBeTruthy();
  });

  it("opens on the 'open-search' window event (the header button's channel)", () => {
    openWith(() => fireEvent(window, new Event("open-search")));
    expect(screen.getByRole("dialog", { name: "Search" })).toBeTruthy();
  });

  it("filters results as the query is typed", () => {
    openWith(() => fireEvent.keyDown(document, { key: "k", metaKey: true }));
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "hebr" } });
    expect(screen.getByText("Hebron")).toBeTruthy();
    expect(screen.queryByText("Saul")).toBeNull();
  });

  it("opens the first (highlighted) answer on Enter, in the same window", () => {
    openWith(() => fireEvent.keyDown(document, { key: "k", metaKey: true }));
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "david" } });
    fireEvent.keyDown(input, { key: "Enter" });
    const dialog = screen.getByRole("dialog", { name: "Search" });
    expect(dialog.textContent).toContain("Shepherd king.");
    expect(screen.queryByRole("option")).toBeNull();
    expect(screen.getByRole("link", { name: "Open the full page: David" }).getAttribute("href")).toBe("/people/david");
  });

  it("moves the highlight with ArrowDown before Enter opens it", () => {
    openWith(() => fireEvent.keyDown(document, { key: "k", metaKey: true }));
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "david" } });
    // "David" (person) ranks first; ArrowDown highlights the story match.
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByRole("link", { name: /Open the full page/ }).getAttribute("href")).toBe("/stories/david-and-goliath");
  });

  it("closes on Escape", () => {
    openWith(() => fireEvent.keyDown(document, { key: "k", metaKey: true }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows an answer that has no page of its own, and goes back to the list with the question kept", () => {
    openWith(() => fireEvent.keyDown(document, { key: "k", metaKey: true }));
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "shibboleth" } });
    const options = screen.getAllByRole("option");
    expect(options[0].textContent).toContain("A word that shows who belongs.");
    expect(options.at(-1)!.textContent).toContain("See everything for “shibboleth”");
    fireEvent.click(options[0]);
    expect(screen.getByRole("heading", { name: /Shibboleth/ })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Open the full page/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Back to the list" }));
    expect(screen.getByRole<HTMLInputElement>("combobox").value).toBe("shibboleth");
    expect(screen.getAllByRole("option").length).toBeGreaterThan(1);
  });

  it("shows every answer in the same window, and closes when a link leaves the page", () => {
    openWith(() => fireEvent.keyDown(document, { key: "k", metaKey: true }));
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "david" } });
    fireEvent.click(screen.getAllByRole("option").at(-1)!);
    expect(screen.getByRole("region", { name: "Answers" }).textContent).toContain("A shepherd, a giant.");
    expect(screen.getByRole("link", { name: /page of their own/ }).getAttribute("href")).toBe("/search?q=david");
    fireEvent.click(screen.getByRole("link", { name: "David" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("SiteHeader search", () => {
  it("has a field that opens the palette via the open-search event", () => {
    render(
      <>
        <SiteHeader />
        <SearchPalette entries={ENTRIES} />
      </>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: /look it up/i }));
    expect(screen.getByRole("dialog", { name: "Search" })).toBeTruthy();
  });
});

describe("SiteHeader menu on a phone", () => {
  it("opens with a button, and closes when a page is chosen", () => {
    render(<SiteHeader />);
    const button = screen.getByRole("button", { name: "Menu" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(screen.getByRole("link", { name: "Stories" }));
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });
});

describe("not-found recovery", () => {
  it("renders the house message, importance suggestions, and escape links", async () => {
    const ui = await NotFound();
    render(ui);
    expect(screen.getByText(/Nothing at this address/i)).toBeTruthy();
    // Ways out: all stories, and home.
    const hrefs = [...document.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/stories");
    expect(hrefs).toContain("/");
    // At least one profile suggestion link.
    expect(hrefs.some((h) => /^\/(people|peoples|places|events|deities)\//.test(h ?? ""))).toBe(true);
  });
});

describe("ProfileHeader aka spacing", () => {
  it("reads 'David aka Dawud' with a literal space in textContent", () => {
    const profile: Profile = {
      appearsAlongside: [],
      id: "david",
      type: "person",
      name: "David",
      aka: ["Dawud"],
      summary: "",
      tagline: "Shepherd king.",
      body: "",
      claims: [],
      relationships: [],
      sources: [],
      miniTimeline: [],
      stories: [],
      eras: [],
    };
    const { container } = render(<ProfileHeader profile={profile} eyebrow="Person" />);
    expect(container.textContent).toContain("David aka Dawud");
    // Robustness: the separating space must be OWNED by the aka span, not a
    // fragile sibling {" "} text node that a production build can drop (which
    // is how the live heading collapsed to "Davidaka Dawud").
    const akaSpan = container.querySelector("h1 span");
    expect(akaSpan?.textContent).toBe(" aka Dawud");
  });
});
