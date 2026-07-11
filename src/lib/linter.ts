import path from "node:path";
import type { KnowledgeBase } from "./content";
import type { Claim } from "./schema";

export interface LintIssue { level: "error" | "warning"; entity?: string; message: string; }

function* allClaims(kb: KnowledgeBase): Generator<{ owner: string; claim: Claim }> {
  for (const le of kb.entities.values()) {
    const e = le.entity;
    for (const claim of e.claims) yield { owner: e.id, claim };
    for (const rel of e.relationships)
      for (const claim of rel.claims) yield { owner: e.id, claim };
    // A place's modernIdentification is a real claim when it is an object.
    if (e.type === "place" && e.modernIdentification && typeof e.modernIdentification !== "string")
      yield { owner: e.id, claim: e.modernIdentification };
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

    for (const rel of e.relationships) {
      if (!has(rel.to))
        issues.push({ level: "error", entity: e.id, message: `relationship target "${rel.to}" not found` });
      // kinship is only meaningful on descent edges.
      if (rel.kinship && rel.type !== "descent")
        issues.push({
          level: "warning",
          entity: e.id,
          message: `relationship to "${rel.to}" sets kinship "${rel.kinship}" but type is "${rel.type}" (kinship is only meaningful on descent)`,
        });
    }

    if (e.type === "event") {
      if (!has(e.lane)) issues.push({ level: "error", entity: e.id, message: `lane "${e.lane}" not found` });
      if (e.place && !has(e.place)) issues.push({ level: "error", entity: e.id, message: `place "${e.place}" not found` });
      for (const p of e.participants)
        if (!has(p)) issues.push({ level: "error", entity: e.id, message: `participant "${p}" not found` });
      // Formal model: every chronology framework a date is scoped to must be registered.
      if (e.date.byFramework)
        for (const key of Object.keys(e.date.byFramework))
          if (!kb.frameworks.has(key))
            issues.push({ level: "error", entity: e.id, message: `event "${e.id}" byFramework key "${key}" not found` });
    }

    // Presence-level nudge: geographic/biographical entities should carry stable external ids.
    if ((e.type === "place" || e.type === "person") && (!e.externalIds || Object.keys(e.externalIds).length === 0))
      issues.push({ level: "warning", entity: e.id, message: `entity "${e.id}" has no externalIds (consider adding pleiades/wikidata)` });
  }

  // Formal-model claim integrity: id, uniqueness, attribution, framework scope.
  const idCounts = new Map<string, number>();
  for (const { owner, claim } of allClaims(kb)) {
    if (!claim.id) {
      issues.push({ level: "error", entity: owner, message: "claim missing id" });
    } else {
      idCounts.set(claim.id, (idCounts.get(claim.id) ?? 0) + 1);
    }
    const id = claim.id ?? "";

    if (!claim.assertedBy) {
      issues.push({ level: "error", entity: owner, message: `claim "${id}" missing assertedBy` });
    } else {
      // Only scholar:<slug> resolves against the agents registry; the other tokens are closed.
      const scholar = /^scholar:(.+)$/.exec(claim.assertedBy);
      if (scholar) {
        const slug = scholar[1];
        const agent = kb.agents.get(slug);
        if (!agent || agent.type !== "scholar")
          issues.push({ level: "error", entity: owner, message: `claim "${id}" assertedBy "scholar:${slug}" not found in agents registry` });
      }
    }

    if (claim.framework && !kb.frameworks.has(claim.framework))
      issues.push({ level: "error", entity: owner, message: `claim "${id}" framework "${claim.framework}" not found` });

    for (const c of claim.citations) {
      citedSources.add(c.sourceId);
      if (!kb.sources.has(c.sourceId))
        issues.push({ level: "error", entity: owner, message: `citation source "${c.sourceId}" not registered` });
    }
    for (const rc of claim.relatedClaims)
      if (!claimIds.has(rc.claim))
        issues.push({ level: "error", entity: owner, message: `relatedClaims target "${rc.claim}" not found` });
  }

  for (const [id, count] of idCounts)
    if (count > 1)
      issues.push({ level: "error", message: `duplicate claim id "${id}"` });

  for (const [id] of kb.sources)
    if (!citedSources.has(id))
      issues.push({ level: "warning", message: `source "${id}" is not cited by any claim` });

  // Stories: editorial framings over existing entities/events (no claims).
  for (const ls of kb.stories.values()) {
    const s = ls.story;
    const storyBase = path.basename(ls.filePath).replace(/\.mdx$/, "");
    if (s.id !== storyBase)
      issues.push({ level: "error", entity: s.id, message: `story id "${s.id}" does not match filename "${storyBase}"` });

    for (const member of s.cast)
      if (!has(member.entity))
        issues.push({ level: "error", entity: s.id, message: `story cast entity "${member.entity}" not found` });

    for (const scene of s.scenes) {
      const target = kb.entities.get(scene);
      if (!target)
        issues.push({ level: "error", entity: s.id, message: `story scene "${scene}" not found` });
      else if (target.entity.type !== "event")
        issues.push({ level: "error", entity: s.id, message: `story scene "${scene}" is not an event (type "${target.entity.type}")` });
    }

    if (s.cast.length < 2 || s.scenes.length === 0)
      issues.push({ level: "warning", entity: s.id, message: `story "${s.id}" is thin (fewer than 2 cast members or no scenes)` });
  }

  // Entity era override tags must resolve to a loaded era.
  for (const le of kb.entities.values()) {
    const e = le.entity;
    for (const tag of e.eras)
      if (!kb.eras.has(tag))
        issues.push({ level: "error", entity: e.id, message: `entity "${e.id}" era tag "${tag}" not found` });
  }

  // Eras: the curated spine. Total order (unique `order`), registered frameworks,
  // and a near-total-overlap sanity check on default ranges.
  const orderCounts = new Map<number, number>();
  const loadedEras = [...kb.eras.values()];
  for (const lera of loadedEras) {
    const era = lera.era;
    const eraBase = path.basename(lera.filePath).replace(/\.mdx$/, "");
    if (era.id !== eraBase)
      issues.push({ level: "error", entity: era.id, message: `era id "${era.id}" does not match filename "${eraBase}"` });

    orderCounts.set(era.order, (orderCounts.get(era.order) ?? 0) + 1);

    if (era.byFramework)
      for (const key of Object.keys(era.byFramework))
        if (!kb.frameworks.has(key))
          issues.push({ level: "error", entity: era.id, message: `era "${era.id}" byFramework key "${key}" not found` });
  }
  for (const [order, count] of orderCounts)
    if (count > 1)
      issues.push({ level: "error", message: `duplicate era order ${order} (the spine must have a total order)` });

  // Near-total overlap: two eras whose default ranges overlap by more than 50%
  // of the smaller span. Adjacent eras touching only at a boundary (overlap 0)
  // are expected and do not warn.
  for (let i = 0; i < loadedEras.length; i++)
    for (let j = i + 1; j < loadedEras.length; j++) {
      const a = loadedEras[i].era;
      const b = loadedEras[j].era;
      const overlap = Math.min(a.to, b.to) - Math.max(a.from, b.from);
      if (overlap <= 0) continue;
      const smaller = Math.min(a.to - a.from, b.to - b.from);
      if (smaller > 0 && overlap > 0.5 * smaller)
        issues.push({
          level: "warning",
          message: `eras "${a.id}" and "${b.id}" default ranges overlap by more than 50% of the smaller (likely an authoring mistake)`,
        });
    }

  return issues;
}
