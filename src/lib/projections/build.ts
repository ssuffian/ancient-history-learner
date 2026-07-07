/**
 * Pure projection builders: KnowledgeBase + Graph in, plain JSON out.
 *
 * These functions are the boundary between the formal RDF core and the four
 * views. They perform NO I/O and NO RDF work — the views call them at build
 * time (static generation). Given the same inputs they always produce the same
 * output (deterministic ordering throughout).
 */
import type { KnowledgeBase } from "../content";
import type { Graph } from "../graph";
import type { Claim, Entity } from "../schema";
import type {
  MapPlace,
  MapProjection,
  Profile,
  ProfileClaim,
  ProfileSource,
  Projections,
  TimelineEvent,
  TimelineProjection,
  WebEdge,
  WebNode,
  WebProjection,
} from "./types";

/**
 * Representative-certainty ranking, strongest → weakest. Used to pick the
 * single certainty/provenance that best characterizes an event on the
 * timeline: among the event's own claims we take the STRONGEST (lowest rank
 * index). A lower number means more strongly established.
 */
const CERTAINTY_RANK: Record<string, number> = {
  attested: 0,
  textual: 1,
  traditional: 2,
  debated: 3,
  unattested: 4,
};

function rankOf(certainty: string): number {
  return CERTAINTY_RANK[certainty] ?? Number.MAX_SAFE_INTEGER;
}

/** Resolve a human name for an `assertedBy` token, only for `scholar:<id>`. */
function assertedByName(kb: KnowledgeBase, assertedBy?: string): string | undefined {
  if (!assertedBy) return undefined;
  if (assertedBy.startsWith("scholar:")) {
    const agentId = assertedBy.slice("scholar:".length);
    return kb.agents.get(agentId)?.name;
  }
  return undefined;
}

/** Map a raw Claim to a ProfileClaim, resolving citation refs and scholar name. */
function mapClaim(kb: KnowledgeBase, claim: Claim): ProfileClaim {
  return {
    id: claim.id,
    statement: claim.statement,
    provenance: claim.provenance,
    certainty: claim.certainty,
    assertedBy: claim.assertedBy,
    assertedByName: assertedByName(kb, claim.assertedBy),
    tradition: claim.tradition,
    citations: claim.citations.map((c) => {
      const src = kb.sources.get(c.sourceId);
      return {
        sourceId: c.sourceId,
        locus: c.locus,
        reference: src?.reference,
        url: src?.url,
      };
    }),
    relatedClaims: claim.relatedClaims.map((r) => ({ relation: r.relation, claim: r.claim })),
    framework: claim.framework,
  };
}

export function buildTimeline(kb: KnowledgeBase, graph: Graph): TimelineProjection {
  const lanes = graph.lanes().map((l) => ({ id: l.entity.id, name: l.entity.name }));

  const events: TimelineEvent[] = graph.byType("event").map((le) => {
    const ev = le.entity;
    if (ev.type !== "event") throw new Error(`byType('event') returned ${ev.type}`);

    // Representative certainty/provenance: pick the STRONGEST-certainty claim
    // (see CERTAINTY_RANK). Provenance is taken from that same claim so the two
    // stay consistent. Defaults when the event has no claims: textual/biblical.
    let certainty = "textual";
    let provenance = "biblical";
    let best = Number.MAX_SAFE_INTEGER;
    for (const claim of ev.claims) {
      const r = rankOf(claim.certainty);
      if (r < best) {
        best = r;
        certainty = claim.certainty;
        provenance = claim.provenance;
      }
    }

    return {
      id: ev.id,
      name: ev.name,
      laneId: ev.lane,
      from: ev.date.default.from,
      to: ev.date.default.to,
      byFramework: ev.date.byFramework,
      certainty,
      provenance,
      placeId: ev.place,
      participants: ev.participants,
    };
  });

  const frameworks = [...kb.frameworks.values()].map((f) => ({ id: f.id, label: f.label }));

  return { lanes, events, frameworks };
}

export function buildMap(kb: KnowledgeBase, graph: Graph): MapProjection {
  const events = graph.byType("event");

  const places: MapPlace[] = graph
    .byType("place")
    .filter((le) => le.entity.type === "place" && le.entity.coordinates)
    .map((le) => {
      const pl = le.entity;
      if (pl.type !== "place" || !pl.coordinates) throw new Error("unreachable");

      let modernIdentification: MapPlace["modernIdentification"] = null;
      let debated = false;
      const mi = pl.modernIdentification;
      if (mi && typeof mi === "object") {
        modernIdentification = { statement: mi.statement, certainty: mi.certainty };
        debated = mi.certainty === "debated";
      } else if (typeof mi === "string") {
        // A bare string identification carries no certainty of its own; treat
        // it as debated per the build rule.
        modernIdentification = { statement: mi, certainty: "debated" };
        debated = true;
      }

      const eventIds = events
        .filter((e) => e.entity.type === "event" && e.entity.place === pl.id)
        .map((e) => e.entity.id);

      return {
        id: pl.id,
        name: pl.name,
        lat: pl.coordinates.lat,
        lng: pl.coordinates.lng,
        region: pl.region,
        pleiades: pl.externalIds?.pleiades,
        modernIdentification,
        debated,
        eventIds,
      };
    });

  return { places };
}

export function buildWeb(kb: KnowledgeBase, _graph: Graph): WebProjection {
  const nodes: WebNode[] = [];
  const edges: WebEdge[] = [];
  for (const le of kb.entities.values()) {
    nodes.push({ id: le.entity.id, type: le.entity.type, name: le.entity.name });
    for (const rel of le.entity.relationships) {
      edges.push({ from: le.entity.id, to: rel.to, type: rel.type, label: rel.label });
    }
  }
  return { nodes, edges };
}

export function buildProfile(kb: KnowledgeBase, graph: Graph, id: string): Profile {
  const le = graph.get(id);
  if (!le) throw new Error(`buildProfile: unknown entity "${id}"`);
  const entity: Entity = le.entity;

  const claims: ProfileClaim[] = entity.claims.map((c) => mapClaim(kb, c));

  // A place's modernIdentification, when authored as a Claim, is surfaced among
  // its claims so the profile view can render it alongside the others.
  if (entity.type === "place") {
    const mi = entity.modernIdentification;
    if (mi && typeof mi === "object") claims.push(mapClaim(kb, mi));
  }

  const relationships = graph.neighbors(id).map((n) => ({
    to: n.entity.entity.id,
    toName: n.entity.entity.name,
    type: n.rel.type,
    label: n.rel.label,
    direction: n.direction,
    claims: n.rel.claims.map((c) => mapClaim(kb, c)),
  }));

  // Distinct sources cited anywhere in this profile (own claims, relationship
  // claims, and a place's modernIdentification claim), resolved and sorted by
  // id for determinism.
  const sourceIds = new Set<string>();
  const collect = (cs: ProfileClaim[]) => {
    for (const c of cs) for (const cite of c.citations) sourceIds.add(cite.sourceId);
  };
  collect(claims);
  for (const r of relationships) collect(r.claims);

  const sources: ProfileSource[] = [...sourceIds]
    .sort()
    .map((sid) => kb.sources.get(sid))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .map((s) => ({ id: s.id, reference: s.reference, url: s.url, type: s.type }));

  // Events where this entity is a participant, or (for places) the event's
  // place. Sorted ascending by start year.
  const miniTimeline = graph
    .byType("event")
    .filter((e) => {
      if (e.entity.type !== "event") return false;
      return e.entity.participants.includes(id) || e.entity.place === id;
    })
    .map((e) => {
      if (e.entity.type !== "event") throw new Error("unreachable");
      return {
        id: e.entity.id,
        name: e.entity.name,
        from: e.entity.date.default.from,
        to: e.entity.date.default.to,
      };
    })
    .sort((a, b) => a.from - b.from);

  return {
    id: entity.id,
    type: entity.type,
    name: entity.name,
    aka: entity.aka,
    summary: entity.summary,
    body: le.body,
    externalIds: entity.externalIds,
    claims,
    relationships,
    sources,
    miniTimeline,
  };
}

export function buildProjections(kb: KnowledgeBase, graph: Graph): Projections {
  const profiles: Record<string, Profile> = {};
  for (const id of kb.entities.keys()) {
    profiles[id] = buildProfile(kb, graph, id);
  }
  return {
    timeline: buildTimeline(kb, graph),
    map: buildMap(kb, graph),
    web: buildWeb(kb, graph),
    profiles,
  };
}
