// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push }),
}));

import { SearchPalette } from "@/components/SearchPalette";
import { SiteHeader } from "@/components/SiteHeader";
import { ProfileHeader } from "@/components/ProfileHeader";
import NotFound from "@/app/not-found";
import type { SearchDoc } from "@/lib/search";
import type { Profile } from "@/lib/projections/types";

afterEach(() => {
  cleanup();
  push.mockReset();
});

const DOCS: SearchDoc[] = [
  { id: "david", href: "/people/david", name: "David", aka: ["Dawud"], type: "person", tagline: "Shepherd king.", importance: 100 },
  { id: "saul", href: "/people/saul", name: "Saul", aka: [], type: "person", tagline: "First king.", importance: 80 },
  { id: "hebron", href: "/places/hebron", name: "Hebron", aka: [], type: "place", importance: 40 },
  { id: "goliath-story", href: "/stories/david-and-goliath", name: "David & Goliath", aka: [], type: "story", tagline: "A shepherd, a giant.", importance: 2 },
];

function openWith(fire: () => void) {
  render(<SearchPalette docs={DOCS} />);
  expect(screen.queryByRole("dialog")).toBeNull();
  fire();
  return screen.getByRole("dialog", { name: "Search" });
}

describe("SearchPalette", () => {
  it("opens on ⌘K and shows zero-state suggestions", () => {
    const dialog = openWith(() => fireEvent.keyDown(document, { key: "k", metaKey: true }));
    expect(dialog).toBeTruthy();
    // Zero-state: highest-importance docs surface as suggestions.
    expect(screen.getByText("David")).toBeTruthy();
    expect(screen.getByText("Saul")).toBeTruthy();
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

  it("navigates to the first (highlighted) result on Enter", () => {
    openWith(() => fireEvent.keyDown(document, { key: "k", metaKey: true }));
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "david" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/people/david");
  });

  it("moves the highlight with ArrowDown before Enter navigates", () => {
    openWith(() => fireEvent.keyDown(document, { key: "k", metaKey: true }));
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "david" } });
    // "David" (person) ranks first; ArrowDown highlights the story match.
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/stories/david-and-goliath");
  });

  it("closes on Escape", () => {
    openWith(() => fireEvent.keyDown(document, { key: "k", metaKey: true }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("renders the top-ranked hit first even across type groups (exact name beats aka)", () => {
    // Query "baal": the deity Baal is an exact name match (top rank); Gideon and
    // Ish-bosheth match only via their akas. The palette groups by type, but the
    // group carrying the best hit must render first so Baal isn't buried under
    // the People group.
    const docs: SearchDoc[] = [
      { id: "baal", href: "/deities/baal", name: "Baal", aka: ["Hadad"], type: "deity", importance: 1 },
      { id: "gideon", href: "/people/gideon", name: "Gideon", aka: ["Jerubbaal"], type: "person", importance: 100 },
      { id: "ish-bosheth", href: "/people/ish-bosheth", name: "Ish-bosheth", aka: ["Ish-baal"], type: "person", importance: 80 },
    ];
    render(<SearchPalette docs={docs} />);
    fireEvent.keyDown(document, { key: "k", metaKey: true });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "baal" } });
    const options = screen.getAllByRole("option");
    expect(options[0].textContent).toContain("Baal");
  });
});

describe("SiteHeader nav truth", () => {
  it("carries the renamed nav (Connections, Eras, Browse) and drops the #browse anchor", () => {
    render(<SiteHeader />);
    const links = [...document.querySelectorAll("nav a")];
    const byLabel = new Map(links.map((a) => [a.textContent?.trim(), a.getAttribute("href")]));
    expect(byLabel.get("Connections")).toBe("/web");
    expect(byLabel.get("Eras")).toBe("/eras");
    expect(byLabel.get("Browse")).toBe("/browse");
    expect(byLabel.get("Sources")).toBe("/sources");
    expect([...byLabel.keys()]).not.toContain("Web");
    expect([...byLabel.values()].some((h) => h?.includes("#browse"))).toBe(false);
  });

  it("exposes a Search control that opens the palette via the open-search event", () => {
    render(
      <>
        <SiteHeader />
        <SearchPalette docs={DOCS} />
      </>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /search/i }));
    expect(screen.getByRole("dialog", { name: "Search" })).toBeTruthy();
  });
});

describe("not-found recovery", () => {
  it("renders the house message, importance suggestions, and escape links", async () => {
    const ui = await NotFound();
    render(ui);
    expect(screen.getByText(/Nothing at this address/i)).toBeTruthy();
    // Escape hatches: browse everything and go home.
    const hrefs = [...document.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/browse");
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
