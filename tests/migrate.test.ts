import { describe, it, expect } from "vitest";
import {
  deriveAssertedBy,
  slugifyClaimId,
  frameworkRecords,
  scholarAgent,
  modernIdToClaim,
} from "../scripts/migrate-content";
import { Agent, Claim, Framework } from "@/lib/schema";

const noSources = new Map();

describe("deriveAssertedBy", () => {
  it("returns an already-set assertedBy unchanged", () => {
    expect(
      deriveAssertedBy(
        { provenance: "biblical", assertedBy: "tradition:jewish" } as never,
        noSources,
      ),
    ).toEqual({ assertedBy: "tradition:jewish" });
  });

  it("maps ai-synthesis provenance", () => {
    expect(
      deriveAssertedBy({ provenance: "ai-synthesis" } as never, noSources),
    ).toEqual({ assertedBy: "ai-synthesis" });
  });

  it("maps biblical provenance", () => {
    expect(
      deriveAssertedBy({ provenance: "biblical" } as never, noSources),
    ).toEqual({ assertedBy: "biblical" });
  });

  it("maps scholarly claim with a citation to scholar:<id>", () => {
    expect(
      deriveAssertedBy(
        {
          provenance: "scholarly",
          tradition: "academic",
          citations: [{ sourceId: "mccarter-1980" }],
        } as never,
        noSources,
      ),
    ).toEqual({ assertedBy: "scholar:mccarter-1980" });
  });

  it("flags scholarly/academic claim with no citation to project", () => {
    const r = deriveAssertedBy(
      { provenance: "scholarly", tradition: "academic", citations: [] } as never,
      noSources,
    );
    expect(r.assertedBy).toBe("project");
    expect(r.flagged).toMatch(/no citation/);
  });

  it("maps tradition islamic before provenance rules", () => {
    expect(
      deriveAssertedBy(
        { provenance: "extra-biblical", tradition: "islamic" } as never,
        noSources,
      ),
    ).toEqual({ assertedBy: "tradition:islamic" });
  });

  it("maps extra-biblical + quran citation to tradition:islamic", () => {
    expect(
      deriveAssertedBy(
        {
          provenance: "extra-biblical",
          citations: [{ sourceId: "quran", locus: "Q 2:251" }],
        } as never,
        noSources,
      ),
    ).toEqual({ assertedBy: "tradition:islamic" });
  });

  it("maps extra-biblical + josephus-antiquities citation to tradition:jewish", () => {
    expect(
      deriveAssertedBy(
        {
          provenance: "extra-biblical",
          citations: [{ sourceId: "josephus-antiquities" }],
        } as never,
        noSources,
      ),
    ).toEqual({ assertedBy: "tradition:jewish" });
  });

  it("flags an extra-biblical claim with an unclear tradition to project", () => {
    const r = deriveAssertedBy(
      {
        provenance: "extra-biblical",
        citations: [{ sourceId: "medinet-habu" }],
      } as never,
      noSources,
    );
    expect(r.assertedBy).toBe("project");
    expect(r.flagged).toMatch(/tradition unclear/);
  });

  it("maps archaeology provenance to project without flagging", () => {
    const r = deriveAssertedBy(
      { provenance: "archaeology", citations: [] } as never,
      noSources,
    );
    expect(r).toEqual({ assertedBy: "project" });
  });
});

describe("slugifyClaimId", () => {
  it("produces a deterministic owner-prefixed slug of the first ~5 words", () => {
    const taken = new Set<string>();
    expect(
      slugifyClaimId("david", "Samuel anointed David, youngest son of Jesse", taken),
    ).toBe("david-samuel-anointed-david-youngest-son");
  });

  it("appends a numeric suffix on collision", () => {
    const taken = new Set<string>();
    const a = slugifyClaimId("saul", "The king ruled the land", taken);
    const b = slugifyClaimId("saul", "The king ruled the land", taken);
    expect(b).not.toBe(a);
    expect(b).toBe(`${a}-2`);
  });

  it("never exceeds 60 characters", () => {
    const taken = new Set<string>();
    const long =
      "extraordinarily verbose pronouncement concerning circumstances surrounding everything";
    for (let i = 0; i < 5; i++) {
      const id = slugifyClaimId("some-long-owner-identifier", long, taken);
      expect(id.length).toBeLessThanOrEqual(60);
    }
  });

  it("adds the produced id to the taken set", () => {
    const taken = new Set<string>();
    const id = slugifyClaimId("david", "A statement here", taken);
    expect(taken.has(id)).toBe(true);
  });
});

describe("modernIdToClaim", () => {
  it("returns a schema-valid Claim", () => {
    const taken = new Set<string>();
    const claim = modernIdToClaim("shiloh", "Khirbet Seilun (Tel Shiloh)", taken);
    const parsed = Claim.safeParse(claim);
    expect(parsed.success).toBe(true);
    expect(claim.statement).toContain("Khirbet Seilun");
    expect(claim.assertedBy).toBe("project");
    expect(claim.provenance).toBe("scholarly");
  });
});

describe("frameworkRecords", () => {
  it("returns the two known frameworks, each schema-valid", () => {
    const recs = frameworkRecords();
    const ids = recs.map((r) => r.id).sort();
    expect(ids).toEqual(["high-chronology", "low-chronology"]);
    for (const r of recs) expect(Framework.safeParse(r).success).toBe(true);
  });
});

describe("scholarAgent", () => {
  it("builds a schema-valid scholar Agent from a source", () => {
    const agent = scholarAgent("mccarter-1980", {
      id: "mccarter-1980",
      type: "scholarly-work",
      reference: "P. Kyle McCarter Jr., I Samuel (Anchor Bible 8, 1980)",
    } as never);
    expect(agent).toEqual({
      id: "mccarter-1980",
      type: "scholar",
      name: "P. Kyle McCarter Jr., I Samuel (Anchor Bible 8, 1980)",
    });
    expect(Agent.safeParse(agent).success).toBe(true);
  });

  it("falls back to the source id when no reference is present", () => {
    const agent = scholarAgent("mystery", undefined);
    expect(agent.name).toBe("mystery");
    expect(Agent.safeParse(agent).success).toBe(true);
  });
});
