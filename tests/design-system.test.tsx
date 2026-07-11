// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

// SiteHeader uses usePathname to highlight the active route; provide a stub so
// it can render outside an App Router context.
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { YearChip } from "@/components/YearChip";
import { Drawer } from "@/components/Drawer";
import { ClaimCard } from "@/components/ClaimCard";
import { SiteHeader } from "@/components/SiteHeader";
import { StoryChip } from "@/components/StoryChip";
import type { ProfileClaim } from "@/lib/projections/types";

afterEach(cleanup);

describe("YearChip", () => {
  it("formats a negative year as 'N BCE'", () => {
    render(<YearChip year={-1010} />);
    expect(screen.getByText("1010 BCE")).toBeTruthy();
  });

  it("links to /timeline?at=<year> when href-enabled", () => {
    render(<YearChip year={-1010} href />);
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("/timeline?at=-1010");
    expect(link.textContent).toContain("1010 BCE");
  });

  it("renders no link when href is not enabled", () => {
    render(<YearChip year={-1010} />);
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("Drawer", () => {
  it("renders children when open and nothing when closed", () => {
    const { rerender } = render(
      <Drawer open onClose={() => {}} title="Details">
        <p>panel body</p>
      </Drawer>,
    );
    expect(screen.getByText("panel body")).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();

    rerender(
      <Drawer open={false} onClose={() => {}} title="Details">
        <p>panel body</p>
      </Drawer>,
    );
    expect(screen.queryByText("panel body")).toBeNull();
  });

  it("calls onClose when the close button is clicked", () => {
    const onClose = vi.fn();
    render(
      <Drawer open onClose={onClose} title="Details">
        <p>panel body</p>
      </Drawer>,
    );
    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape is pressed", () => {
    const onClose = vi.fn();
    render(
      <Drawer open onClose={onClose} title="Details">
        <p>panel body</p>
      </Drawer>,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("ClaimCard", () => {
  const claim: ProfileClaim = {
    statement: "David was anointed king at Hebron",
    provenance: "biblical",
    certainty: "textual",
    citations: [
      {
        sourceId: "2sam",
        locus: "2 Sam 5:3",
        reference: "2 Samuel",
        url: "https://example.org/2sam",
      },
    ],
    relatedClaims: [{ relation: "contradicts", claim: "claim-united-monarchy" }],
  };

  it("renders the statement BEFORE the badge row in DOM order", () => {
    render(<ClaimCard claim={claim} />);
    const statement = screen.getByText(/David was anointed king at Hebron/);
    const badge = screen.getByText("textual");
    // statement must appear before the badge in document order.
    const position = statement.compareDocumentPosition(badge);
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("renders a citation with its locus and url", () => {
    render(<ClaimCard claim={claim} />);
    const link = screen.getByRole("link", { name: /2 Samuel/ });
    expect(link.getAttribute("href")).toBe("https://example.org/2sam");
    expect(screen.getByText(/2 Sam 5:3/)).toBeTruthy();
  });

  it("renders relatedClaims as a relation link", () => {
    render(<ClaimCard claim={claim} />);
    expect(screen.getByText(/contradicts/)).toBeTruthy();
    expect(screen.getByText(/claim-united-monarchy/)).toBeTruthy();
  });

  it("renders a relatedClaims target NOT in knownIds as plain text with no anchor", () => {
    render(<ClaimCard claim={claim} knownIds={new Set(["some-other-claim"])} />);
    const relation = screen.getByText(/contradicts claim-united-monarchy/);
    expect(relation.tagName).not.toBe("A");
    expect(screen.queryByRole("link", { name: /claim-united-monarchy/ })).toBeNull();
  });

  it("renders a relatedClaims target that IS in knownIds as an in-page anchor", () => {
    render(<ClaimCard claim={claim} knownIds={new Set(["claim-united-monarchy"])} />);
    const link = screen.getByRole("link", { name: /claim-united-monarchy/ });
    expect(link.getAttribute("href")).toBe("#claim-united-monarchy");
  });
});

describe("SiteHeader", () => {
  it("renders all seven nav targets (real routes, no anchors)", () => {
    render(<SiteHeader />);
    const hrefs = [...document.querySelectorAll("nav a")].map((a) =>
      a.getAttribute("href"),
    );
    expect(hrefs).toContain("/stories");
    expect(hrefs).toContain("/timeline");
    expect(hrefs).toContain("/map");
    expect(hrefs).toContain("/web");
    expect(hrefs).toContain("/eras");
    expect(hrefs).toContain("/browse");
    expect(hrefs).toContain("/sources");
    expect(hrefs.some((h) => h?.includes("#browse"))).toBe(false);
  });
});

describe("StoryChip", () => {
  it("links to the story route", () => {
    render(<StoryChip id="david-goliath" title="David & Goliath" />);
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("/stories/david-goliath");
    expect(link.textContent).toContain("David & Goliath");
  });
});
