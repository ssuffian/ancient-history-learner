/**
 * Pure projection builders: KnowledgeBase + Graph in, plain JSON out.
 *
 * These functions are the boundary between the formal RDF core and the four
 * views. They perform NO I/O and NO RDF work — the views call them at build
 * time (static generation). Given the same inputs they always produce the same
 * output (deterministic ordering throughout).
 */
import { passageHref } from "../passage-href";
import type { KnowledgeBase } from "../content";
import type { DerivedVia, Graph } from "../graph";
import type { Claim, Entity } from "../schema";
import type {
  DerivedConnection,
  EntityRef,
  EraProjection,
  EraRef,
  EraSpineSegment,
  LaneMoment,
  MapPlace,
  MapProjection,
  MeanwhileAnswer,
  Profile,
  ProfileClaim,
  ProfileSource,
  ProfileStory,
  Projections,
  ProvenanceCertaintyBucket,
  ProvenanceCountBucket,
  ProvenanceExample,
  ProvenanceSourceGroup,
  ProvenanceStats,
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

/**
 * The representative certainty/provenance for an event: among its own claims,
 * the STRONGEST certainty (lowest CERTAINTY_RANK), with provenance taken from
 * that same claim so the two stay consistent. An event with no claims defaults
 * to textual/biblical.
 */
function representativeCertainty(entity: Entity): { certainty: string; provenance: string } {
  let certainty = "textual";
  let provenance = "biblical";
  let best = Number.MAX_SAFE_INTEGER;
  for (const claim of entity.claims) {
    const r = rankOf(claim.certainty);
    if (r < best) {
      best = r;
      certainty = claim.certainty;
      provenance = claim.provenance;
    }
  }
  return { certainty, provenance };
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
        url: passageHref(c.sourceId, c.locus) ?? src?.url,
      };
    }),
    relatedClaims: claim.relatedClaims.map((r) => ({ relation: r.relation, claim: r.claim })),
    framework: claim.framework,
  };
}

/** Max rows in a profile's derived "Appears alongside" section. */
export const MAX_APPEARS_ALONGSIDE = 8;

/**
 * Plain-English gloss for a derived connection's source — the "appears together
 * in …" phrasing that keeps derived edges honest (never worded as a claim).
 */
export function derivedGloss(via: DerivedVia): string {
  if (via.kind === "lane") return `in the ${via.title} story`;
  return `in ${via.title}`;
}

export function buildTimeline(kb: KnowledgeBase, graph: Graph): TimelineProjection {
  const lanes = graph.lanes().map((l) => ({ id: l.entity.id, name: l.entity.name }));

  const events: TimelineEvent[] = graph.byType("event").map((le) => {
    const ev = le.entity;
    if (ev.type !== "event") throw new Error(`byType('event') returned ${ev.type}`);

    // Representative certainty/provenance: the strongest-certainty claim (see
    // representativeCertainty). Defaults to textual/biblical when no claims.
    const { certainty, provenance } = representativeCertainty(ev);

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

  // Era spine: a straight copy of the era registry fields, sorted by `order`.
  const eras = [...kb.eras.values()]
    .map((le) => le.era)
    .sort((a, b) => a.order - b.order)
    .map((e) => ({
      id: e.id,
      title: e.title,
      from: e.from,
      to: e.to,
      byFramework: e.byFramework,
      dating: e.dating,
      order: e.order,
    }));

  return { lanes, events, frameworks, eras };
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

export function buildWeb(kb: KnowledgeBase, graph: Graph): WebProjection {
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
    // Carry editorial importance so the view can open on the most important
    // node by default, rather than an alphabetical accident.
    nodes.push({
      id: le.entity.id,
      type: le.entity.type,
      name: le.entity.name,
      importance: graph.importanceOf(le.entity.id),
    });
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

  // Derived (computed) edges join the graph as second-class citizens: dashed,
  // faded, no claims, behind a "Shared history" toggle. Undirected-dedupe by
  // unordered pair + via kind so each co-occurrence draws at most one spoke.
  const derivedSeen = new Set<string>();
  for (const le of kb.entities.values()) {
    for (const d of graph.derivedNeighbors(le.entity.id)) {
      const a = le.entity.id;
      const b = d.entity.entity.id;
      const key = a < b ? `${a}|${b}|${d.via.kind}` : `${b}|${a}|${d.via.kind}`;
      if (derivedSeen.has(key)) continue;
      derivedSeen.add(key);
      edges.push({
        from: a,
        to: b,
        type: d.via.kind,
        stories: [],
        derived: true,
        via: d.via,
      });
    }
  }
  return { nodes, edges };
}

export function buildProfile(
  kb: KnowledgeBase,
  graph: Graph,
  id: string,
  membership?: EraMembership,
): Profile {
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

  // Derived "Appears alongside": one row per target (first via wins the gloss,
  // since derivedNeighbors is already importance-ordered), capped.
  const derivedSeen = new Set<string>();
  const appearsAlongside: DerivedConnection[] = [];
  for (const d of graph.derivedNeighbors(id)) {
    const tid = d.entity.entity.id;
    if (derivedSeen.has(tid)) continue;
    derivedSeen.add(tid);
    appearsAlongside.push({
      id: tid,
      name: d.entity.entity.name,
      type: d.entity.entity.type,
      via: d.via,
      gloss: derivedGloss(d.via),
    });
    if (appearsAlongside.length >= MAX_APPEARS_ALONGSIDE) break;
  }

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

  // Eras this entity belongs to (default-view membership unless a precomputed
  // one is passed in), sorted by era `order`.
  const eras = eraRefsFor(kb, membership ?? computeEraMembership(kb, graph), id);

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
    appearsAlongside,
    sources,
    miniTimeline,
    stories,
    eras,
  };
}

/**
 * Resolve one story into a render-ready projection: cast members joined to
 * their entities (name/type/tagline) and scenes joined to their events (and
 * each event's place). Throws on an unknown story id — callers guard.
 */
export function buildStory(
  kb: KnowledgeBase,
  graph: Graph,
  id: string,
  membership?: EraMembership,
): StoryProjection {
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

  const eras = eraRefsFor(kb, membership ?? computeEraMembership(kb, graph), id);

  return { id: story.id, title: story.title, hook: story.hook, body: ls.body, cast, scenes, eras };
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

/** Membership sets for a single era, keyed by member kind. */
export interface EraMembershipSets {
  events: Set<string>;
  people: Set<string>;
  peoples: Set<string>;
  places: Set<string>;
  stories: Set<string>;
}
export type EraMembership = Map<string, EraMembershipSets>;

/**
 * Resolve the ACTIVE range of a dated thing under an optional framework. Rule 1:
 * `byFramework?.[frameworkId] ?? default`. Applies identically to eras (era
 * from/to + `era.byFramework`) and events (`date.default` + `date.byFramework`).
 */
function activeRange(
  fallback: { from: number; to: number },
  byFramework: Record<string, { from: number; to: number }> | undefined,
  frameworkId?: string,
): { from: number; to: number } {
  return (frameworkId ? byFramework?.[frameworkId] : undefined) ?? fallback;
}

/**
 * PURE. Compute which entities/events/stories belong to each era, under the
 * default view or a given chronology framework. Returns a Map keyed by era id
 * (every era gets an entry, even if empty). The six rules from the brief:
 *
 *  1. Active range = `byFramework?.[frameworkId] ?? default` on BOTH sides.
 *  2. An EVENT is a member of every era whose active range overlaps the event's
 *     active range (inclusive): `evFrom <= eraTo && evTo >= eraFrom`.
 *  3. PEOPLE/PEOPLES inherit via member events: each participant id and the
 *     event's `lane` id join the era, classified into `people` (type "person")
 *     vs `peoples` (type "people") by the entity's ACTUAL type.
 *  4. PLACES inherit via member events' `place`.
 *  5. A STORY is a member of every era any of its scene events belongs to.
 *  6. Explicit `entity.eras` tags ADD membership (any entity type, incl.
 *     events) — tags are additive; they never remove computed membership. Sets
 *     dedupe so a tag pointing at an already-computed era is a no-op.
 */
export function computeEraMembership(
  kb: KnowledgeBase,
  graph: Graph,
  frameworkId?: string,
): EraMembership {
  const membership: EraMembership = new Map();
  for (const id of kb.eras.keys()) {
    membership.set(id, {
      events: new Set(),
      people: new Set(),
      peoples: new Set(),
      places: new Set(),
      stories: new Set(),
    });
  }

  // Precompute each era's active range once.
  const eraRanges = [...kb.eras.values()].map((le) => ({
    id: le.era.id,
    range: activeRange({ from: le.era.from, to: le.era.to }, le.era.byFramework, frameworkId),
  }));

  // Classify an entity id into the correct membership set of an era (rule 3).
  const addEntity = (sets: EraMembershipSets, entityId: string): void => {
    const ent = graph.get(entityId)?.entity;
    if (!ent) return;
    if (ent.type === "person") sets.people.add(entityId);
    else if (ent.type === "people") sets.peoples.add(entityId);
    else if (ent.type === "place") sets.places.add(entityId);
    // events are tracked in `events`; handled by their own tag path below.
  };

  // Rules 2–4: events drive inheritance of people/peoples/places.
  for (const le of graph.byType("event")) {
    const ev = le.entity;
    if (ev.type !== "event") continue;
    const evRange = activeRange(ev.date.default, ev.date.byFramework, frameworkId);
    for (const { id: eraId, range } of eraRanges) {
      // Rule 2: inclusive overlap on both boundaries.
      if (evRange.from <= range.to && evRange.to >= range.from) {
        const sets = membership.get(eraId)!;
        sets.events.add(ev.id); // the event itself
        // Rule 3: participants + the lane peoples inherit.
        for (const pid of ev.participants) addEntity(sets, pid);
        addEntity(sets, ev.lane);
        // Rule 4: the event's place inherits.
        if (ev.place) sets.places.add(ev.place);
      }
    }
  }

  // Rule 5: a story belongs to every era any of its scene events belongs to.
  for (const ls of kb.stories.values()) {
    for (const eventId of ls.story.scenes) {
      for (const sets of membership.values()) {
        if (sets.events.has(eventId)) sets.stories.add(ls.story.id);
      }
    }
  }

  // Rule 6: explicit `entity.eras` tags ADD membership (additive; Sets dedupe).
  for (const le of kb.entities.values()) {
    const ent = le.entity;
    for (const eraId of ent.eras) {
      const sets = membership.get(eraId);
      if (!sets) continue; // tag pointing at an unknown era → ignored
      if (ent.type === "event") sets.events.add(ent.id);
      else addEntity(sets, ent.id);
    }
  }

  return membership;
}

/** Resolve an entity id to an EntityRef (name/type/tagline). */
function entityRef(graph: Graph, id: string): EntityRef | undefined {
  const ent = graph.get(id)?.entity;
  if (!ent) return undefined;
  return { id: ent.id, name: ent.name, type: ent.type, tagline: ent.tagline };
}

/** Resolve a sorted list of EntityRefs from a set of ids (sorted by id). */
function refsOf(graph: Graph, ids: Set<string>): EntityRef[] {
  return [...ids]
    .sort()
    .map((id) => entityRef(graph, id))
    .filter((r): r is EntityRef => Boolean(r));
}

/**
 * PURE. Build a full era projection: cast refs, member events (ascending by
 * default `from`), stories, lanes (peoples that are the `lane` of ≥1 member
 * event), and prev/next neighbors by `order`. Throws on an unknown era id.
 */
export function buildEra(
  kb: KnowledgeBase,
  graph: Graph,
  id: string,
  membership: EraMembership,
): EraProjection {
  const le = kb.eras.get(id);
  if (!le) throw new Error(`buildEra: unknown era "${id}"`);
  const era = le.era;
  const sets = membership.get(id) ?? {
    events: new Set<string>(),
    people: new Set<string>(),
    peoples: new Set<string>(),
    places: new Set<string>(),
    stories: new Set<string>(),
  };

  const cast = {
    people: refsOf(graph, sets.people),
    peoples: refsOf(graph, sets.peoples),
    places: refsOf(graph, sets.places),
  };

  // Member events, ascending by DEFAULT `from` (the default view's ordering).
  const events = [...sets.events]
    .map((eid) => {
      const ev = graph.get(eid)?.entity;
      if (!ev || ev.type !== "event") return undefined;
      const { certainty } = representativeCertainty(ev);
      return {
        id: ev.id,
        name: ev.name,
        from: ev.date.default.from,
        to: ev.date.default.to,
        certainty,
      };
    })
    .filter((e): e is NonNullable<typeof e> => Boolean(e))
    .sort((a, b) => a.from - b.from || a.id.localeCompare(b.id));

  // Lanes: the peoples in `cast.peoples` that are the `lane` of ≥1 member event.
  const memberLaneIds = new Set<string>();
  for (const eid of sets.events) {
    const ev = graph.get(eid)?.entity;
    if (ev?.type === "event") memberLaneIds.add(ev.lane);
  }
  const lanes = cast.peoples
    .filter((p) => memberLaneIds.has(p.id))
    .map((p) => ({ id: p.id, name: p.name }));

  const stories = [...sets.stories]
    .map((sid) => kb.stories.get(sid))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .map((s) => ({ id: s.story.id, title: s.story.title, hook: s.story.hook }))
    .sort((a, b) => a.id.localeCompare(b.id));

  // prev/next by `order` — the immediate neighbors on the ordered spine.
  const ordered = [...kb.eras.values()].map((l) => l.era).sort((a, b) => a.order - b.order);
  const idx = ordered.findIndex((e) => e.id === id);
  const prevEra = idx > 0 ? ordered[idx - 1] : undefined;
  const nextEra = idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1] : undefined;

  return {
    id: era.id,
    title: era.title,
    hook: era.hook,
    body: le.body,
    from: era.from,
    to: era.to,
    byFramework: era.byFramework,
    dating: era.dating,
    order: era.order,
    cast,
    events,
    stories,
    lanes,
    prev: prevEra ? { id: prevEra.id, title: prevEra.title } : undefined,
    next: nextEra ? { id: nextEra.id, title: nextEra.title } : undefined,
  };
}

/**
 * PURE. Build the era spine index: every era, ordered by `order`, with member
 * counts taken from the membership set sizes.
 */
export function buildSpine(kb: KnowledgeBase, membership: EraMembership): EraSpineSegment[] {
  return [...kb.eras.values()]
    .map((le) => le.era)
    .sort((a, b) => a.order - b.order)
    .map((era) => {
      const sets = membership.get(era.id);
      return {
        id: era.id,
        title: era.title,
        hook: era.hook,
        from: era.from,
        to: era.to,
        dating: era.dating,
        order: era.order,
        counts: {
          people: sets?.people.size ?? 0,
          peoples: sets?.peoples.size ?? 0,
          places: sets?.places.size ?? 0,
          events: sets?.events.size ?? 0,
          stories: sets?.stories.size ?? 0,
        },
      };
    });
}

/**
 * The eras an id belongs to, as EraRefs sorted by era `order`. `id` matches on
 * any membership set (events/people/peoples/places/stories).
 */
function eraRefsFor(kb: KnowledgeBase, membership: EraMembership, id: string): EraRef[] {
  return [...kb.eras.values()]
    .map((le) => le.era)
    .filter((era) => {
      const sets = membership.get(era.id);
      if (!sets) return false;
      return (
        sets.events.has(id) ||
        sets.people.has(id) ||
        sets.peoples.has(id) ||
        sets.places.has(id) ||
        sets.stories.has(id)
      );
    })
    .sort((a, b) => a.order - b.order)
    .map((era) => ({ id: era.id, title: era.title, dating: era.dating }));
}

// Certainty levels strong → weak (the ink-density scale). Fixed so the page
// order never depends on Map iteration.
const CERTAINTY_ORDER = ["attested", "textual", "traditional", "debated", "unattested"] as const;
// Source types in the order the Source schema enumerates them.
const SOURCE_TYPE_ORDER = [
  "biblical-text", "inscription", "archaeological-report", "scholarly-work", "tradition",
] as const;
const TRADITION_ORDER = ["jewish", "christian", "islamic", "academic"] as const;
// Attribution buckets, in the order they read on the page.
const ATTRIBUTION_ORDER = ["biblical", "scholar", "tradition", "project", "ai-synthesis"] as const;
const ATTRIBUTION_LABEL: Record<string, string> = {
  biblical: "Biblical text",
  scholar: "A named scholar",
  tradition: "A religious tradition",
  project: "The project",
  "ai-synthesis": "AI synthesis (flagged)",
};
const TRADITION_LABEL: Record<string, string> = {
  jewish: "Jewish", christian: "Christian", islamic: "Islamic", academic: "Academic",
};

/** Bucket an `assertedBy` token into its attribution kind, or undefined when
 *  the claim names no holder. */
function attributionKind(assertedBy?: string): string | undefined {
  if (!assertedBy) return undefined;
  if (assertedBy.startsWith("scholar:")) return "scholar";
  if (assertedBy.startsWith("tradition:")) return "tradition";
  if (assertedBy === "biblical" || assertedBy === "project" || assertedBy === "ai-synthesis") {
    return assertedBy;
  }
  return undefined;
}

/** Every claim in the KB paired with the entity it lives on, in a stable
 *  traversal order: entities by id, then own claims, relationship claims, and
 *  (for places) a Claim-shaped modernIdentification. */
function walkClaims(kb: KnowledgeBase): { claim: Claim; entity: Entity }[] {
  const out: { claim: Claim; entity: Entity }[] = [];
  const entities = [...kb.entities.values()]
    .map((le) => le.entity)
    .sort((a, b) => a.id.localeCompare(b.id));
  for (const entity of entities) {
    for (const claim of entity.claims) out.push({ claim, entity });
    for (const rel of entity.relationships) {
      for (const claim of rel.claims) out.push({ claim, entity });
    }
    if (entity.type === "place") {
      const mi = entity.modernIdentification;
      if (mi && typeof mi === "object") out.push({ claim: mi, entity });
    }
  }
  return out;
}

/**
 * PURE. Aggregate the whole knowledge base into the figures the Sources page
 * needs: total claims, the certainty scale with counts + a representative
 * example per level, attribution and tradition breakdowns, the chronology
 * frameworks, and every registered source grouped by type. Deterministic:
 * example claims are the FIRST match in `walkClaims` order (no randomness).
 */
export function buildProvenance(kb: KnowledgeBase): ProvenanceStats {
  const walked = walkClaims(kb);

  const certCounts = new Map<string, number>();
  const certExample = new Map<string, ProvenanceExample>();
  const attrCounts = new Map<string, number>();
  const tradCounts = new Map<string, number>();

  for (const { claim, entity } of walked) {
    certCounts.set(claim.certainty, (certCounts.get(claim.certainty) ?? 0) + 1);
    if (!certExample.has(claim.certainty)) {
      certExample.set(claim.certainty, {
        statement: claim.statement,
        certainty: claim.certainty,
        provenance: claim.provenance,
        assertedBy: claim.assertedBy,
        assertedByName: assertedByName(kb, claim.assertedBy),
        entityId: entity.id,
        entityName: entity.name,
        entityType: entity.type,
      });
    }
    const kind = attributionKind(claim.assertedBy);
    if (kind) attrCounts.set(kind, (attrCounts.get(kind) ?? 0) + 1);
    if (claim.tradition) tradCounts.set(claim.tradition, (tradCounts.get(claim.tradition) ?? 0) + 1);
  }

  const certainty: ProvenanceCertaintyBucket[] = CERTAINTY_ORDER.map((level) => ({
    level,
    count: certCounts.get(level) ?? 0,
    example: certExample.get(level),
  }));

  const attribution: ProvenanceCountBucket[] = ATTRIBUTION_ORDER.flatMap((key) => {
    const count = attrCounts.get(key) ?? 0;
    return count > 0 ? [{ key, label: ATTRIBUTION_LABEL[key], count }] : [];
  });

  const traditions: ProvenanceCountBucket[] = TRADITION_ORDER.flatMap((key) => {
    const count = tradCounts.get(key) ?? 0;
    return count > 0 ? [{ key, label: TRADITION_LABEL[key], count }] : [];
  });

  const frameworks = [...kb.frameworks.values()].map((f) => ({
    id: f.id,
    label: f.label,
    description: f.description,
  }));

  // Sources grouped by type (fixed type order; within a type, sorted by id).
  const allSources = [...kb.sources.values()];
  const groups: ProvenanceSourceGroup[] = SOURCE_TYPE_ORDER.flatMap((type) => {
    const items = allSources
      .filter((s) => s.type === type)
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((s) => ({ id: s.id, reference: s.reference, url: s.url, type: s.type }));
    return items.length > 0 ? [{ type, count: items.length, items }] : [];
  });

  return {
    totalClaims: walked.length,
    certainty,
    attribution,
    traditions,
    frameworks,
    sources: { total: allSources.length, groups },
  };
}

export function buildProjections(kb: KnowledgeBase, graph: Graph): Projections {
  // Compute era membership ONCE (default view — frameworkId undefined) and share
  // it across all downstream builders. Framework-aware recomputation, where a
  // view needs it, happens client-side and is not this build's concern.
  const membership = computeEraMembership(kb, graph);

  const profiles: Record<string, Profile> = {};
  for (const id of kb.entities.keys()) {
    profiles[id] = buildProfile(kb, graph, id, membership);
  }
  const stories: Record<string, StoryProjection> = {};
  for (const id of kb.stories.keys()) {
    stories[id] = buildStory(kb, graph, id, membership);
  }
  const eras: Record<string, EraProjection> = {};
  for (const id of kb.eras.keys()) {
    eras[id] = buildEra(kb, graph, id, membership);
  }
  return {
    timeline: buildTimeline(kb, graph),
    map: buildMap(kb, graph),
    web: buildWeb(kb, graph),
    profiles,
    stories,
    eras,
    spine: buildSpine(kb, membership),
  };
}
