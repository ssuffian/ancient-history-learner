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
  LaneMoment,
  MapPlace,
  MapProjection,
  MeanwhileAnswer,
  Profile,
  ProfileClaim,
  ProfileSource,
  ProfileStory,
  Projections,
  StoryProjection,
  StoryRef,
  StoryScene,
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

    // Resolve each participant id to {id, name, type} via the graph. The
    // linter guarantees every authored participant resolves to a known
    // entity, but we skip silently rather than throw if one doesn't.
    const participants = ev.participants.flatMap((pid) => {
      const p = graph.get(pid)?.entity;
      return p ? [{ id: p.id, name: p.name, type: p.type }] : [];
    });
    const placeName = ev.place ? graph.get(ev.place)?.entity.name : undefined;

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
      placeName,
      participants,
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

      // Scenes hosted here: for every story, in story order, each scene whose
      // event is placed at this place. Stories are visited in KB insertion
      // order; scenes within a story keep their authored order.
      const scenes: MapPlace["scenes"] = [...kb.stories.values()].flatMap((ls) =>
        ls.story.scenes
          .filter((eventId) => {
            const ev = graph.get(eventId)?.entity;
            return ev?.type === "event" && ev.place === pl.id;
          })
          .map((eventId) => ({
            storyId: ls.story.id,
            storyTitle: ls.story.title,
            eventId,
            eventName: graph.get(eventId)!.entity.name,
          })),
      );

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
        scenes,
      };
    });

  return { places };
}

export function buildWeb(kb: KnowledgeBase, _graph: Graph): WebProjection {
  const nodes: WebNode[] = [];
  const edges: WebEdge[] = [];

  // Precompute each story's cast id set so an edge can be matched against every
  // story in one pass.
  const storyCasts = [...kb.stories.values()].map((ls) => ({
    id: ls.story.id,
    title: ls.story.title,
    cast: new Set(ls.story.cast.map((c) => c.entity)),
  }));

  for (const le of kb.entities.values()) {
    nodes.push({ id: le.entity.id, type: le.entity.type, name: le.entity.name });
    for (const rel of le.entity.relationships) {
      // Stories where BOTH endpoints of this edge are cast members, sorted by
      // title for determinism.
      const stories: StoryRef[] = storyCasts
        .filter((s) => s.cast.has(le.entity.id) && s.cast.has(rel.to))
        .map((s) => ({ id: s.id, title: s.title }))
        .sort((a, b) => a.title.localeCompare(b.title));
      edges.push({ from: le.entity.id, to: rel.to, type: rel.type, label: rel.label, stories });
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

  // Stories whose cast includes this entity, with this entity's role in each,
  // sorted by title for determinism.
  const stories: ProfileStory[] = [...kb.stories.values()]
    .flatMap((ls) => {
      const member = ls.story.cast.find((c) => c.entity === id);
      if (!member) return [];
      return [{ id: ls.story.id, title: ls.story.title, hook: ls.story.hook, role: member.role }];
    })
    .sort((a, b) => a.title.localeCompare(b.title));

  return {
    id: entity.id,
    type: entity.type,
    name: entity.name,
    aka: entity.aka,
    summary: entity.summary,
    tagline: entity.tagline,
    body: le.body,
    externalIds: entity.externalIds,
    claims,
    relationships,
    sources,
    miniTimeline,
    stories,
  };
}

/**
 * Resolve one story into a render-ready projection: cast members joined to
 * their entities (name/type/tagline) and scenes joined to their events (and
 * each event's place). Throws on an unknown story id — callers guard.
 */
export function buildStory(kb: KnowledgeBase, graph: Graph, id: string): StoryProjection {
  const ls = kb.stories.get(id);
  if (!ls) throw new Error(`buildStory: unknown story "${id}"`);
  const story = ls.story;

  const cast = story.cast.map((c) => {
    const ent = graph.get(c.entity)?.entity;
    return {
      entityId: c.entity,
      name: ent?.name ?? c.entity,
      type: ent?.type ?? "unknown",
      role: c.role,
      tagline: ent?.tagline,
    };
  });

  // Scenes preserve the story's AUTHORED order (not chronological order).
  const scenes: StoryScene[] = story.scenes.map((eventId) => {
    const ev = graph.get(eventId)?.entity;
    if (!ev || ev.type !== "event") {
      // Unknown or non-event reference — surface it minimally rather than crash.
      return { eventId, name: eventId, from: 0, to: 0, summary: "" };
    }
    const placeId = ev.place;
    const placeName = placeId ? graph.get(placeId)?.entity.name : undefined;
    return {
      eventId,
      name: ev.name,
      from: ev.date.default.from,
      to: ev.date.default.to,
      placeId,
      placeName,
      summary: ev.summary,
    };
  });

  return { id: story.id, title: story.title, hook: story.hook, body: ls.body, cast, scenes };
}

/**
 * PURE. Given the built timeline, answer "at year `atYear`, what is each lane
 * doing?" — the engine behind the "meanwhile" feature. When `frameworkId` is
 * given, each event's range is that framework's dating if it has one, else its
 * default range (`byFramework?.[frameworkId] ?? {from,to}`).
 *
 * Per lane:
 *  - DURING: some event's range contains `atYear`. If several overlap, we pick
 *    the one that STARTED most recently (latest `from`) — the freshest ongoing
 *    event best reads as "what's happening right now". (Ties on `from` keep the
 *    earlier-listed event.)
 *  - NEAREST: no overlap. `before` = the event with the greatest `to` strictly
 *    before `atYear`; `after` = the event with the smallest `from` strictly
 *    after `atYear`. `gap` is the boundary distance (`atYear - to` / `from -
 *    atYear`). We pick the smaller gap; on a TIE we prefer `before` (the past
 *    that just ended).
 *  - QUIET: the lane has no events.
 */
export function meanwhileAt(
  timeline: TimelineProjection,
  atYear: number,
  frameworkId?: string,
): MeanwhileAnswer {
  const lanes = timeline.lanes.map((lane) => {
    const evs = timeline.events
      .filter((e) => e.laneId === lane.id)
      .map((e) => {
        const r = (frameworkId ? e.byFramework?.[frameworkId] : undefined) ?? {
          from: e.from,
          to: e.to,
        };
        return { eventId: e.id, name: e.name, from: r.from, to: r.to };
      });

    let moment: LaneMoment;
    if (evs.length === 0) {
      moment = { state: "quiet" };
    } else {
      const during = evs.filter((e) => e.from <= atYear && atYear <= e.to);
      if (during.length > 0) {
        // tie-break: latest `from`; on equal `from`, keep the earlier-listed.
        const pick = during.reduce((a, b) => (b.from > a.from ? b : a));
        moment = {
          state: "during",
          eventId: pick.eventId,
          name: pick.name,
          from: pick.from,
          to: pick.to,
        };
      } else {
        let before: (typeof evs)[number] | undefined;
        let after: (typeof evs)[number] | undefined;
        for (const e of evs) {
          if (e.to < atYear && (!before || e.to > before.to)) before = e;
          if (e.from > atYear && (!after || e.from < after.from)) after = e;
        }
        const beforeGap = before ? atYear - before.to : Infinity;
        const afterGap = after ? after.from - atYear : Infinity;
        if (before && beforeGap <= afterGap) {
          // tie (beforeGap === afterGap) → prefer `before`.
          moment = {
            state: "nearest",
            direction: "before",
            eventId: before.eventId,
            name: before.name,
            from: before.from,
            to: before.to,
            gap: beforeGap,
          };
        } else if (after) {
          moment = {
            state: "nearest",
            direction: "after",
            eventId: after.eventId,
            name: after.name,
            from: after.from,
            to: after.to,
            gap: afterGap,
          };
        } else {
          // Unreachable: a non-empty lane always has a during/before/after.
          moment = { state: "quiet" };
        }
      }
    }

    return { laneId: lane.id, laneName: lane.name, moment };
  });

  return { atYear, lanes };
}

export function buildProjections(kb: KnowledgeBase, graph: Graph): Projections {
  const profiles: Record<string, Profile> = {};
  for (const id of kb.entities.keys()) {
    profiles[id] = buildProfile(kb, graph, id);
  }
  const stories: Record<string, StoryProjection> = {};
  for (const id of kb.stories.keys()) {
    stories[id] = buildStory(kb, graph, id);
  }
  return {
    timeline: buildTimeline(kb, graph),
    map: buildMap(kb, graph),
    web: buildWeb(kb, graph),
    profiles,
    stories,
  };
}
