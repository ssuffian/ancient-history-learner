/**
 * Task 7 — Content migration: lift existing knowledge-base content into the
 * formal factoid schema.
 *
 * Pure, unit-tested helpers + a thin file-IO runner (`main`). The migration is
 * idempotent: re-running on already-migrated content is a no-op.
 *
 *   npx tsx scripts/migrate-content.ts
 */
import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import * as yaml from "js-yaml";
import type { Agent, Claim, Framework, Source } from "../src/lib/schema";

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

/** Minimal shape we read off a raw (pre-migration) claim. */
type RawClaim = {
  id?: string;
  statement: string;
  provenance: string;
  tradition?: string;
  assertedBy?: string;
  citations?: { sourceId: string; locus?: string }[];
};

export interface DerivedAssertedBy {
  assertedBy: string;
  flagged?: string;
}

/**
 * Derive a valid `assertedBy` token for a claim. Precedence (first match wins)
 * follows the Task 7 brief exactly. `flagged` is set only when a claim is
 * defaulted to `project` in a way a human should review.
 */
export function deriveAssertedBy(
  claim: RawClaim,
  sourcesById: Map<string, Source>,
): DerivedAssertedBy {
  // 1. Already attributed — never override.
  if (claim.assertedBy) return { assertedBy: claim.assertedBy };

  const prov = claim.provenance;

  // 2 & 3. Machine / scripture provenance.
  if (prov === "ai-synthesis") return { assertedBy: "ai-synthesis" };
  if (prov === "biblical") return { assertedBy: "biblical" };

  // 4. Explicit confessional tradition (academic is NOT a valid token).
  if (claim.tradition === "islamic") return { assertedBy: "tradition:islamic" };
  if (claim.tradition === "jewish") return { assertedBy: "tradition:jewish" };
  if (claim.tradition === "christian") return { assertedBy: "tradition:christian" };

  const citations = claim.citations ?? [];

  // 5. Scholarly / academic → attribute to the cited scholar. Pick the FIRST
  // citation whose SOURCE TYPE is `scholarly-work` or `archaeological-report`
  // (a scripture/inscription proof-text cited ahead of the scholarly work must
  // NOT mint a bogus scholar agent like `scholar:1sam`). If no citation
  // resolves to such a source, default to `project` and flag for review.
  if (prov === "scholarly" || claim.tradition === "academic") {
    const SCHOLAR_SOURCE_TYPES = new Set(["scholarly-work", "archaeological-report"]);
    const scholarly = citations.find((c) => {
      const src = sourcesById.get(c.sourceId);
      return src != null && SCHOLAR_SOURCE_TYPES.has(src.type);
    });
    if (scholarly) return { assertedBy: `scholar:${scholarly.sourceId}` };
    return {
      assertedBy: "project",
      flagged:
        "scholarly/academic claim with no scholarly-work/archaeological-report citation — attributed to project, review",
    };
  }

  // 6. Extra-biblical → infer tradition from citation, else flag.
  if (prov === "extra-biblical") {
    const ids = citations.map((c) => c.sourceId);
    if (ids.includes("quran")) return { assertedBy: "tradition:islamic" };
    if (ids.includes("josephus-antiquities")) return { assertedBy: "tradition:jewish" };
    return {
      assertedBy: "project",
      flagged:
        "extra-biblical claim, tradition unclear — attributed to project, review",
    };
  }

  // 7. Archaeology → project (no flag; expected).
  if (prov === "archaeology") return { assertedBy: "project" };

  // 8. Fallback.
  return {
    assertedBy: "project",
    flagged: "unmapped provenance — attributed to project, review",
  };
}

/**
 * Build a deterministic, unique claim id: `<ownerId>-<slug of first ~5 words>`,
 * lowercase, `[a-z0-9]+` joined by `-`, capped at 60 chars. Collisions get a
 * numeric suffix. The result is added to `taken`.
 */
export function slugifyClaimId(
  ownerId: string,
  statement: string,
  taken: Set<string>,
): string {
  const words = statement
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5)
    .join(" ");
  const slug = words
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const base = `${ownerId}-${slug}`.replace(/-+$/g, "");

  const clamp = (s: string) => s.slice(0, 60).replace(/-+$/g, "");
  let candidate = clamp(base);
  let n = 1;
  while (taken.has(candidate)) {
    n += 1;
    const suffix = `-${n}`;
    candidate = `${clamp(base.slice(0, 60 - suffix.length))}${suffix}`;
  }
  taken.add(candidate);
  return candidate;
}

/** The two known chronology frameworks. */
export function frameworkRecords(): Framework[] {
  return [
    {
      id: "high-chronology",
      label: "High Chronology",
      description:
        "Conventional Iron Age chronology (Mazar and others): attributes 10th-century BCE monumental construction to the United Monarchy.",
    },
    {
      id: "low-chronology",
      label: "Low Chronology",
      description:
        "Finkelstein's ~1-century downward revision of Iron I–IIA dates, reassigning 'Solomonic' architecture (Megiddo, Hazor, Gezer) to the 9th-century Omrides.",
    },
  ];
}

/** Build a scholar Agent record for a cited source. */
export function scholarAgent(sourceId: string, source: Source | undefined): Agent {
  return { id: sourceId, type: "scholar", name: source?.reference ?? sourceId };
}

/** Convert a place's string `modernIdentification` into a Claim object. */
export function modernIdToClaim(
  placeId: string,
  value: string,
  taken: Set<string>,
): Claim {
  return {
    id: slugifyClaimId(placeId, `modern identification ${value}`, taken),
    statement: `Commonly identified with ${value}.`,
    provenance: "scholarly",
    certainty: "debated",
    assertedBy: "project",
    citations: [],
    relatedClaims: [],
  };
}

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------

const ENTITY_DIRS = ["people", "peoples", "places", "events"] as const;

interface MigrationCounts {
  claimsGivenIds: number;
  claimsPreservedIds: number;
  assertedByByCategory: Record<string, number>;
  modernIdConversions: number;
}

interface FlaggedEntry {
  owner: string;
  statement: string;
  reason: string;
}

async function listMdx(dir: string): Promise<string[]> {
  try {
    const names = await fs.readdir(dir);
    return names.filter((n) => n.endsWith(".mdx")).sort().map((n) => path.join(dir, n));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
}

async function fileExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

/** Iterate every claim array on an entity's raw frontmatter (top-level + rel). */
function* claimArrays(data: Record<string, unknown>): Generator<RawClaim[]> {
  if (Array.isArray(data.claims)) yield data.claims as RawClaim[];
  if (Array.isArray(data.relationships)) {
    for (const rel of data.relationships as Record<string, unknown>[]) {
      if (Array.isArray(rel.claims)) yield rel.claims as RawClaim[];
    }
  }
}

export async function main(root = process.cwd()): Promise<void> {
  const contentRoot = path.join(root, "content");

  // Load sources (read-only; needed for scholar-agent names).
  const sourcesById = new Map<string, Source>();
  const sourceDir = path.join(contentRoot, "sources");
  for (const name of (await fs.readdir(sourceDir)).filter((n) => n.endsWith(".yaml"))) {
    const raw = await fs.readFile(path.join(sourceDir, name), "utf8");
    const s = yaml.load(raw) as Source;
    sourcesById.set(s.id, s);
  }

  // Gather every entity file.
  const files: string[] = [];
  for (const dir of ENTITY_DIRS) files.push(...(await listMdx(path.join(contentRoot, dir))));

  // First pass: collect all EXISTING claim ids so generated ids never collide.
  const taken = new Set<string>();
  const parsedFiles = new Map<string, matter.GrayMatterFile<string>>();
  for (const file of files) {
    const gm = matter(await fs.readFile(file, "utf8"));
    parsedFiles.set(file, gm);
    for (const arr of claimArrays(gm.data as Record<string, unknown>)) {
      for (const c of arr) if (c.id) taken.add(c.id);
    }
    // A pre-migrated place whose modernIdentification is already a Claim object.
    const mi = (gm.data as Record<string, unknown>).modernIdentification;
    if (mi && typeof mi === "object" && (mi as RawClaim).id) taken.add((mi as RawClaim).id!);
  }

  const counts: MigrationCounts = {
    claimsGivenIds: 0,
    claimsPreservedIds: 0,
    assertedByByCategory: {},
    modernIdConversions: 0,
  };
  const flagged: FlaggedEntry[] = [];
  const scholarSourceIds = new Set<string>();
  const usedFrameworkKeys = new Set<string>();

  const bump = (assertedBy: string) => {
    // Group scholar:<id> and tradition:<x> under a stable category label.
    const key = assertedBy.includes(":") ? assertedBy.split(":")[0] + ":*" : assertedBy;
    counts.assertedByByCategory[key] = (counts.assertedByByCategory[key] ?? 0) + 1;
  };

  const enrichClaim = (owner: string, c: RawClaim) => {
    if (c.id) counts.claimsPreservedIds += 1;
    else {
      c.id = slugifyClaimId(owner, c.statement, taken);
      counts.claimsGivenIds += 1;
    }
    const before = c.assertedBy;
    const { assertedBy, flagged: note } = deriveAssertedBy(c, sourcesById);
    if (!before) c.assertedBy = assertedBy;
    bump(c.assertedBy!);
    if (assertedBy.startsWith("scholar:")) scholarSourceIds.add(assertedBy.slice("scholar:".length));
    if (note) flagged.push({ owner, statement: c.statement, reason: note });
  };

  // Second pass: mutate + re-serialize.
  for (const file of files) {
    const gm = parsedFiles.get(file)!;
    const data = gm.data as Record<string, unknown>;
    const owner = String(data.id);

    for (const arr of claimArrays(data)) {
      for (const c of arr) enrichClaim(owner, c);
    }

    // Collect chronology framework keys actually used.
    const date = data.date as { byFramework?: Record<string, unknown> } | undefined;
    if (date?.byFramework) for (const k of Object.keys(date.byFramework)) usedFrameworkKeys.add(k);

    // Convert a string modernIdentification into a Claim.
    const mi = data.modernIdentification;
    if (typeof mi === "string") {
      const claim = modernIdToClaim(owner, mi, taken);
      data.modernIdentification = claim;
      counts.modernIdConversions += 1;
      bump(claim.assertedBy!);
    }

    await fs.writeFile(file, matter.stringify(gm.content, data), "utf8");
  }

  // Write scholar agent files (idempotent: skip existing).
  const agentsDir = path.join(contentRoot, "agents");
  await fs.mkdir(agentsDir, { recursive: true });
  const agentsCreated: string[] = [];
  for (const id of [...scholarSourceIds].sort()) {
    const target = path.join(agentsDir, `${id}.yaml`);
    if (await fileExists(target)) continue;
    await fs.writeFile(target, yaml.dump(scholarAgent(id, sourcesById.get(id))), "utf8");
    agentsCreated.push(id);
  }

  // Write framework files for frameworks actually used (idempotent).
  const frameworksDir = path.join(contentRoot, "frameworks");
  await fs.mkdir(frameworksDir, { recursive: true });
  const frameworksCreated: string[] = [];
  for (const rec of frameworkRecords()) {
    if (!usedFrameworkKeys.has(rec.id)) continue;
    const target = path.join(frameworksDir, `${rec.id}.yaml`);
    if (await fileExists(target)) continue;
    await fs.writeFile(target, yaml.dump(rec), "utf8");
    frameworksCreated.push(rec.id);
  }

  // Scholar attributions whose underlying source is NOT a scholarly-work
  // (the "first citation" rule caught a scripture/inscription proof-text) —
  // semantically odd, surfaced for human/Fable review.
  const NON_SCHOLAR_TYPES = new Set(["biblical-text", "inscription", "tradition"]);
  const scholarAnomalies = [...scholarSourceIds]
    .filter((id) => NON_SCHOLAR_TYPES.has(sourcesById.get(id)?.type ?? ""))
    .sort()
    .map((id) => ({ id, type: sourcesById.get(id)?.type ?? "unknown" }));

  // Migration report.
  const reportPath = path.join(root, ".superpowers", "sdd", "migration-report.md");
  await fs.writeFile(reportPath, renderReport({
    counts,
    agentsCreated,
    allScholarIds: [...scholarSourceIds].sort(),
    frameworksCreated,
    usedFrameworkKeys: [...usedFrameworkKeys].sort(),
    flagged,
    scholarAnomalies,
  }), "utf8");

  // eslint-disable-next-line no-console
  console.log(
    `Migration complete: ${counts.claimsGivenIds} ids generated, ` +
      `${counts.claimsPreservedIds} preserved, ${counts.modernIdConversions} modernIdentification conversions, ` +
      `${agentsCreated.length} agents + ${frameworksCreated.length} frameworks written, ` +
      `${flagged.length} flagged. Report: ${reportPath}`,
  );
}

function renderReport(r: {
  counts: MigrationCounts;
  agentsCreated: string[];
  allScholarIds: string[];
  frameworksCreated: string[];
  usedFrameworkKeys: string[];
  flagged: FlaggedEntry[];
  scholarAnomalies: { id: string; type: string }[];
}): string {
  const cat = Object.entries(r.counts.assertedByByCategory)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `- \`${k}\`: ${v}`)
    .join("\n");

  const flaggedSection = r.flagged.length
    ? r.flagged
        .map(
          (f) =>
            `- **${f.owner}** — "${f.statement.slice(0, 90)}${f.statement.length > 90 ? "…" : ""}"\n  - reason: ${f.reason}`,
        )
        .join("\n")
    : "_None._";

  return `# Content migration report

Generated by \`scripts/migrate-content.ts\`.

## Claim ids
- generated: ${r.counts.claimsGivenIds}
- preserved (already had ids): ${r.counts.claimsPreservedIds}

## assertedBy by category
${cat}

## modernIdentification conversions
- string → Claim: ${r.counts.modernIdConversions}

## Agents
- scholar attributions referenced: ${r.allScholarIds.map((s) => `\`${s}\``).join(", ") || "none"}
- agent files created this run: ${r.agentsCreated.map((s) => `\`${s}\``).join(", ") || "none (already existed)"}

## Frameworks
- framework keys used in content: ${r.usedFrameworkKeys.map((s) => `\`${s}\``).join(", ") || "none"}
- framework files created this run: ${r.frameworksCreated.map((s) => `\`${s}\``).join(", ") || "none (already existed)"}

## FLAGGED — claims defaulted to \`project\` that need human/Fable review (${r.flagged.length})
${flaggedSection}

## Scholar-attribution review (${r.scholarAnomalies.length})
The \`deriveAssertedBy\` rule now attributes a scholarly/academic claim to the FIRST citation
whose source type is \`scholarly-work\` or \`archaeological-report\`, so a scripture/inscription
proof-text cited ahead of the scholarly work no longer mints a bogus scholar agent (e.g.
\`scholar:1sam\`). Any \`scholar:<id>\` whose underlying source is nonetheless not a scholarly
source is surfaced here for review:
${r.scholarAnomalies.length ? r.scholarAnomalies.map((a) => `- \`scholar:${a.id}\` (source type: ${a.type})`).join("\n") : "_None._"}
`;
}

// Run when invoked directly (not when imported by tests).
const invokedDirectly =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].endsWith("migrate-content.ts");
if (invokedDirectly) {
  main().catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  });
}
