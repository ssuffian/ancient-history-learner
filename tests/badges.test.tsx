// @vitest-environment jsdom
import fs from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { ClaimBadge } from "@/components/ClaimBadge";
import { Certainty, Provenance } from "@/lib/schema";
import {
  ASSERTED_BY_DEFINITION,
  CERTAINTY_COPY,
  FULL_KEY_LABEL,
  PROVENANCE_COPY,
  SOURCES_HREF,
  heldByLabel,
} from "@/lib/provenance-copy";

afterEach(cleanup);

/**
 * Enum-driven completeness: every schema Provenance/Certainty value MUST have a
 * plain-English definition. A future enum value with no copy fails here loudly
 * (and the Record types make it a compile error too).
 */
describe("provenance/certainty copy completeness", () => {
  it("has non-empty copy for every Provenance enum value and no stray keys", () => {
    for (const v of Provenance.options) {
      expect(PROVENANCE_COPY[v], `missing provenance copy for "${v}"`).toBeTypeOf(
        "string",
      );
      expect(PROVENANCE_COPY[v].trim().length).toBeGreaterThan(0);
    }
    expect(Object.keys(PROVENANCE_COPY).sort()).toEqual([...Provenance.options].sort());
  });

  it("has non-empty copy for every Certainty enum value and no stray keys", () => {
    for (const v of Certainty.options) {
      expect(CERTAINTY_COPY[v], `missing certainty copy for "${v}"`).toBeTypeOf(
        "string",
      );
      expect(CERTAINTY_COPY[v].trim().length).toBeGreaterThan(0);
    }
    expect(Object.keys(CERTAINTY_COPY).sort()).toEqual([...Certainty.options].sort());
  });

  it("says the same as the key on the “How sure we are” page", () => {
    const page = fs.readFileSync("src/app/how-sure/page.tsx", "utf8");
    for (const v of Certainty.options) expect(page, v).toContain(CERTAINTY_COPY[v]);
  });
});

describe("heldByLabel", () => {
  it("reads a bare token as 'held by …' plain English, never the raw shorthand", () => {
    expect(heldByLabel("project")).toBe("held by the project");
    expect(heldByLabel("biblical")).toBe("held by the biblical text");
    expect(heldByLabel("ai-synthesis")).toBe("held by AI synthesis");
    expect(heldByLabel("tradition:islamic")).toBe("held by Islamic tradition");
    expect(heldByLabel("scholar:albright-1949")).toBe("held by albright-1949");
  });

  it("prefers a resolved display name when one is supplied", () => {
    expect(heldByLabel("scholar:x", "W. F. Albright")).toBe("held by W. F. Albright");
  });
});

describe("ClaimBadge explains itself in place", () => {
  it("discloses each chip's definition and a link to the key to /how-sure", () => {
    const html = renderToStaticMarkup(
      <ClaimBadge provenance="biblical" certainty="textual" assertedBy="project" />,
    );
    expect(html).toContain(PROVENANCE_COPY.biblical);
    expect(html).toContain(CERTAINTY_COPY.textual);
    expect(html).toContain(ASSERTED_BY_DEFINITION);
    expect(html).toContain(FULL_KEY_LABEL);
    expect(html).toContain(`href="${SOURCES_HREF}"`);
  });

  it("still shows the provenance, certainty and held-by chip labels", () => {
    const html = renderToStaticMarkup(
      <ClaimBadge provenance="biblical" certainty="textual" assertedBy="project" />,
    );
    expect(html).toContain("biblical");
    expect(html).toContain("textual");
    expect(html).toContain("held by the project");
  });

  it("exposes each chip as a keyboard-focusable <summary> disclosure", () => {
    const { container } = render(
      <ClaimBadge provenance="biblical" certainty="textual" assertedBy="project" />,
    );
    const details = container.querySelectorAll("details");
    expect(details.length).toBe(3); // provenance + certainty + assertedBy
    for (const d of details) {
      const summary = d.querySelector("summary");
      expect(summary).not.toBeNull();
      // <summary> is natively keyboard-focusable and toggles on Enter/Space.
      expect(summary!.tagName).toBe("SUMMARY");
      // and its disclosed panel links to the full key.
      const link = d.querySelector(`a[href="${SOURCES_HREF}"]`);
      expect(link).not.toBeNull();
    }
  });

  it("renders no assertedBy chip when none is supplied (only two disclosures)", () => {
    const { container } = render(
      <ClaimBadge provenance="archaeology" certainty="attested" />,
    );
    expect(container.querySelectorAll("details").length).toBe(2);
  });
});
