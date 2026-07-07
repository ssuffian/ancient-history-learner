import path from "node:path";
import type { KnowledgeBase } from "./content";
import type { Claim } from "./schema";

export interface LintIssue { level: "error" | "warning"; entity?: string; message: string; }

function* allClaims(kb: KnowledgeBase): Generator<{ owner: string; claim: Claim }> {
  for (const le of kb.entities.values()) {
    for (const claim of le.entity.claims) yield { owner: le.entity.id, claim };
    for (const rel of le.entity.relationships)
      for (const claim of rel.claims) yield { owner: le.entity.id, claim };
  }
}

export function lintKnowledgeBase(kb: KnowledgeBase): LintIssue[] {
  const issues: LintIssue[] = [];
  const has = (id: string) => kb.entities.has(id);

  // Collect every claim id in the KB.
  const claimIds = new Set<string>();
  for (const { claim } of allClaims(kb)) if (claim.id) claimIds.add(claim.id);

  const citedSources = new Set<string>();

  for (const le of kb.entities.values()) {
    const e = le.entity;
    const base = path.basename(le.filePath).replace(/\.mdx$/, "");
    if (e.id !== base)
      issues.push({ level: "error", entity: e.id, message: `id "${e.id}" does not match filename "${base}"` });

    for (const rel of e.relationships)
      if (!has(rel.to))
        issues.push({ level: "error", entity: e.id, message: `relationship target "${rel.to}" not found` });

    if (e.type === "event") {
      if (!has(e.lane)) issues.push({ level: "error", entity: e.id, message: `lane "${e.lane}" not found` });
      if (e.place && !has(e.place)) issues.push({ level: "error", entity: e.id, message: `place "${e.place}" not found` });
      for (const p of e.participants)
        if (!has(p)) issues.push({ level: "error", entity: e.id, message: `participant "${p}" not found` });
    }
  }

  for (const { owner, claim } of allClaims(kb)) {
    for (const c of claim.citations) {
      citedSources.add(c.sourceId);
      if (!kb.sources.has(c.sourceId))
        issues.push({ level: "error", entity: owner, message: `citation source "${c.sourceId}" not registered` });
    }
    for (const rc of claim.relatedClaims)
      if (!claimIds.has(rc.claim))
        issues.push({ level: "error", entity: owner, message: `relatedClaims target "${rc.claim}" not found` });
  }

  for (const [id] of kb.sources)
    if (!citedSources.has(id))
      issues.push({ level: "warning", message: `source "${id}" is not cited by any claim` });

  return issues;
}
