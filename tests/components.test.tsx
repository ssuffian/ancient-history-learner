import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ClaimBadge } from "@/components/ClaimBadge";
import { ClaimList } from "@/components/ClaimList";
import { EntityLink } from "@/components/EntityLink";
import { RelationshipList } from "@/components/RelationshipList";
import { SourceList } from "@/components/SourceList";
import { MiniTimeline } from "@/components/MiniTimeline";
import { ProfileHeader } from "@/components/ProfileHeader";
import { ProfileStories } from "@/components/ProfileStories";
import { buildGraph } from "@/lib/graph";
import { loadKnowledgeBase } from "@/lib/content";
import type {
  Profile,
  ProfileClaim,
  ProfileRelationship,
  ProfileSource,
  ProfileStory,
} from "@/lib/projections/types";
import path from "node:path";

const fixtureDir = path.join(__dirname, "fixtures/valid");

describe("components", () => {
  it("ClaimBadge shows provenance and certainty labels", () => {
    const html = renderToStaticMarkup(<ClaimBadge provenance="biblical" certainty="textual" />);
    expect(html).toContain("biblical");
    expect(html).toContain("textual");
  });

  it("EntityLink resolves an id to a named link with the right route", async () => {
    const g = buildGraph(await loadKnowledgeBase(fixtureDir));
    const html = renderToStaticMarkup(<EntityLink id="david" graph={g} />);
    expect(html).toContain("/people/david");
    expect(html).toContain("David");
  });

  it("EntityLink falls back to raw id when unknown", async () => {
    const g = buildGraph(await loadKnowledgeBase(fixtureDir));
    const html = renderToStaticMarkup(<EntityLink id="nobody" graph={g} />);
    expect(html).toContain("nobody");
  });

  it("ClaimList renders provenance, certainty and assertedBy (resolved name)", () => {
    const claim: ProfileClaim = {
      id: "c1",
      statement: "David unified the kingdom",
      provenance: "scholarly",
      certainty: "debated",
      assertedBy: "scholar:finkelstein-silberman-2001",
      assertedByName: "Finkelstein & Silberman",
      citations: [],
      relatedClaims: [],
    };
    const html = renderToStaticMarkup(<ClaimList claims={[claim]} />);
    expect(html).toContain("David unified the kingdom");
    expect(html).toContain("scholarly");
    expect(html).toContain("debated");
    expect(html).toContain("Finkelstein &amp; Silberman");
  });

  it("ClaimList renders a readable assertedBy token when no name is resolved", () => {
    const claim: ProfileClaim = {
      statement: "The anointing occurred at Hebron",
      provenance: "biblical",
      certainty: "traditional",
      assertedBy: "tradition:biblical",
      citations: [],
      relatedClaims: [],
    };
    const html = renderToStaticMarkup(<ClaimList claims={[claim]} />);
    expect(html).toContain("Biblical tradition");
  });

  it("ClaimList shows tradition and relatedClaims", () => {
    const claim: ProfileClaim = {
      statement: "Contested unification",
      provenance: "scholarly",
      certainty: "debated",
      tradition: "minimalist",
      citations: [],
      relatedClaims: [{ relation: "contradicts", claim: "claim-united-monarchy" }],
    };
    const other: ProfileClaim = { id: "claim-united-monarchy", statement: "One kingdom", provenance: "biblical", certainty: "textual", citations: [], relatedClaims: [] };
    const html = renderToStaticMarkup(<ClaimList claims={[claim, other]} />);
    expect(html).toContain("minimalist");
    expect(html).toContain("Disagrees with another statement here");
    expect(html).toContain('href="#claim-united-monarchy"');
  });

  it("ClaimList renders a citation with locus, linking its url", () => {
    const claim: ProfileClaim = {
      statement: "Anointed king",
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
      relatedClaims: [],
    };
    const html = renderToStaticMarkup(<ClaimList claims={[claim]} />);
    expect(html).toContain("https://example.org/2sam");
    expect(html).toContain("2 Samuel");
    expect(html).toContain("2 Sam 5:3");
  });

  it("RelationshipList renders toName linked to the target route with direction and claims", async () => {
    const g = buildGraph(await loadKnowledgeBase(fixtureDir));
    const rel: ProfileRelationship = {
      to: "david",
      toName: "David",
      type: "successor-of",
      label: "succeeded",
      direction: "out",
      claims: [
        {
          statement: "Succeeded Saul",
          provenance: "biblical",
          certainty: "textual",
          citations: [],
          relatedClaims: [],
        },
      ],
    };
    const html = renderToStaticMarkup(<RelationshipList relationships={[rel]} graph={g} />);
    expect(html).toContain("David");
    expect(html).toContain("/people/david");
    expect(html).toContain("successor-of");
    expect(html).toContain("succeeded");
    expect(html).toContain("textual");
    expect(html).toContain("Succeeded Saul");
  });

  it("SourceList renders a reference and links its url", () => {
    const sources: ProfileSource[] = [
      {
        id: "2sam",
        reference: "2 Samuel",
        url: "https://example.org/2sam",
        type: "biblical-text",
      },
    ];
    const html = renderToStaticMarkup(<SourceList sources={sources} />);
    expect(html).toContain("2 Samuel");
    expect(html).toContain("https://example.org/2sam");
    expect(html).toContain("biblical-text");
  });

  it("ProfileStories renders a story card with role and a link to the story", () => {
    const stories: ProfileStory[] = [
      {
        id: "david-and-goliath",
        title: "David and Goliath",
        hook: "A shepherd boy faces a giant.",
        role: "Saul's daughter, David's first wife",
      },
    ];
    const html = renderToStaticMarkup(<ProfileStories stories={stories} />);
    expect(html).toContain("In the stories");
    expect(html).toContain("David and Goliath");
    expect(html).toContain("/stories/david-and-goliath");
    expect(html).toContain("Saul&#x27;s daughter, David&#x27;s first wife");
  });

  it("ProfileStories renders nothing (no heading) when there are no stories", () => {
    const html = renderToStaticMarkup(<ProfileStories stories={[]} />);
    expect(html).toBe("");
    expect(html).not.toContain("In the stories");
  });

  it("MiniTimeline pairs each year with its event", async () => {
    const g = buildGraph(await loadKnowledgeBase(fixtureDir));
    const html = renderToStaticMarkup(
      <MiniTimeline
        items={[{ id: "david-anointed", name: "David anointed", from: -1010, to: -1010 }]}
        graph={g}
      />,
    );
    expect(html).toContain("1010 BCE");
    expect(html).toContain("David anointed");
  });

  it("ProfileHeader renders the tagline in italic under the title", () => {
    const profile: Profile = {
      appearsAlongside: [],
      id: "david",
      type: "person",
      name: "David",
      aka: [],
      summary: "Judahite shepherd anointed by Samuel.",
      tagline: "Shepherd. Outlaw. King.",
      body: "",
      claims: [],
      relationships: [],
      sources: [],
      miniTimeline: [],
      stories: [],
      eras: [],
    };
    const html = renderToStaticMarkup(
      <ProfileHeader profile={profile} eyebrow="Person" />,
    );
    expect(html).toContain("David");
    expect(html).toContain("Shepherd. Outlaw. King.");
    // The tagline sits in an italic paragraph.
    expect(html).toMatch(/italic[^>]*>Shepherd\. Outlaw\. King\./);
  });
});
