/**
 * View-optimized projection types.
 *
 * These are the plain-JSON shapes the four views (timeline / map / web /
 * profiles) consume. They are DERIVED from the formal RDF core — no RDF, no
 * runtime cost. Everything here is denormalized for direct rendering.
 */

export interface TimelineLane {
  id: string;
  name: string;
}
export interface TimelineEvent {
  id: string;
  name: string;
  laneId: string;
  from: number; // date.default.from — negative = BCE
  to: number; // date.default.to
  byFramework?: Record<string, { from: number; to: number }>;
  certainty: string; // representative — see buildTimeline
  provenance: string; // representative — see buildTimeline
  placeId?: string;
  placeName?: string;
  participants: { id: string; name: string; type: string }[];
}
export interface TimelineProjection {
  lanes: TimelineLane[];
  events: TimelineEvent[];
  frameworks: { id: string; label: string }[];
  // The era spine, as a straight copy of the era registry fields, sorted by
  // `order`. The timeline view uses this to band the axis into named eras.
  eras: {
    id: string;
    title: string;
    from: number;
    to: number;
    byFramework?: Record<string, { from: number; to: number }>;
    dating: string;
    order: number;
  }[];
}

/** A lightweight reference to an era, for listing on profiles/stories. */
export interface EraRef {
  id: string;
  title: string;
  dating: string;
}

/** A lightweight reference to any entity, for an era's cast lists. */
export interface EntityRef {
  id: string;
  name: string;
  type: string;
  tagline?: string;
}

/** One entry of the era spine index — enough to render a spine navigator. */
export interface EraSpineSegment {
  id: string;
  title: string;
  hook: string;
  from: number;
  to: number;
  dating: string;
  order: number;
  counts: { people: number; peoples: number; places: number; events: number; stories: number };
}

/** A fully-resolved era page: cast, member events/stories, lanes, neighbors. */
export interface EraProjection {
  id: string;
  title: string;
  hook: string;
  body: string;
  from: number;
  to: number;
  byFramework?: Record<string, { from: number; to: number }>;
  dating: string;
  order: number;
  cast: { people: EntityRef[]; peoples: EntityRef[]; places: EntityRef[] };
  // Member events, ascending by their default `from`.
  events: { id: string; name: string; from: number; to: number; certainty: string }[];
  stories: { id: string; title: string; hook: string }[];
  // Peoples-lanes with ≥1 member event in this era.
  lanes: { id: string; name: string }[];
  prev?: { id: string; title: string }; // neighbor by `order`
  next?: { id: string; title: string };
}

/** A reference to a story, for cross-linking from edges/places. */
export interface StoryRef {
  id: string;
  title: string;
}

/** A story as it appears on a cast member's profile. */
export interface ProfileStory {
  id: string;
  title: string;
  hook: string;
  role: string; // this entity's role IN THIS STORY
}

export interface MapPlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
  region?: string;
  pleiades?: string;
  modernIdentification?: { statement: string; certainty: string } | null;
  debated: boolean;
  eventIds: string[];
  // Scenes (story events) that take place here, in story order.
  scenes: { storyId: string; storyTitle: string; eventId: string; eventName: string }[];
}
export interface MapProjection {
  places: MapPlace[];
}

export interface WebNode {
  id: string;
  type: string;
  name: string;
  /**
   * Editorial importance (see {@link Graph.importanceOf}). Used to pick the
   * default focus — the single most important node, not an alphabetical
   * accident. Optional so hand-built fixtures may omit it (treated as 0).
   */
  importance?: number;
}
export interface WebEdge {
  from: string;
  to: string;
  type: string;
  label?: string;
  // Stories where BOTH endpoints of this edge are cast members.
  stories: StoryRef[];
  // DERIVED (computed co-occurrence) edges are second-class: dashed/faded, no
  // claim badges, always explained by `via`. Authored edges omit both fields.
  derived?: boolean;
  via?: { kind: string; id: string; title: string };
}
export interface WebProjection {
  nodes: WebNode[];
  edges: WebEdge[];
}

export interface ProfileCitation {
  sourceId: string;
  locus?: string;
  reference?: string;
  url?: string;
}
export interface ProfileClaim {
  id?: string;
  statement: string;
  provenance: string;
  certainty: string;
  assertedBy?: string;
  assertedByName?: string;
  tradition?: string;
  citations: ProfileCitation[];
  relatedClaims: { relation: string; claim: string }[];
  framework?: string;
}
export interface ProfileRelationship {
  to: string;
  toName: string;
  type: string;
  label?: string;
  direction: "out" | "in";
  claims: ProfileClaim[];
}
/**
 * A DERIVED "appears alongside" connection — a computed co-occurrence, never an
 * authored claim. Rendered muted, with no claim badges, and always glossed by
 * where the two entities appear together ("in Division of the Kingdom").
 */
export interface DerivedConnection {
  id: string;
  name: string;
  type: string;
  via: { kind: string; id: string; title: string };
  gloss: string; // e.g. "in Division of the Kingdom" / "in the Israelites story"
}
export interface ProfileSource {
  id: string;
  reference: string;
  url?: string;
  type: string;
}
export interface Profile {
  id: string;
  type: string;
  name: string;
  aka: string[];
  summary: string;
  tagline?: string;
  body: string;
  externalIds?: Record<string, string>;
  claims: ProfileClaim[];
  relationships: ProfileRelationship[];
  // Derived co-occurrence connections ("Appears alongside"), capped at 8,
  // ranked by target importance. Second-class citizens: no claims, muted.
  appearsAlongside: DerivedConnection[];
  sources: ProfileSource[];
  miniTimeline: { id: string; name: string; from: number; to: number }[];
  stories: ProfileStory[];
  // Eras this entity belongs to (computed membership), sorted by era `order`.
  eras: EraRef[];
}

/** One scene of a story: an event, resolved with its place, in authored order. */
export interface StoryScene {
  eventId: string;
  name: string;
  from: number;
  to: number;
  placeId?: string;
  placeName?: string;
  summary: string;
}

export interface StoryProjection {
  id: string;
  title: string;
  hook: string;
  body: string;
  cast: { entityId: string; name: string; type: string; role: string; tagline?: string }[];
  scenes: StoryScene[]; // in authored order
  // Eras this story belongs to (via any scene event), sorted by era `order`.
  eras: EraRef[];
}

/**
 * The state of one lane at a given year, as answered by `meanwhileAt`.
 *  - `during`  — an event in the lane spans the year.
 *  - `nearest` — no event spans the year; this is the closest one, with the
 *                direction (before/after) and the year `gap` to its boundary.
 *  - `quiet`   — the lane has no events at all.
 */
export type LaneMoment =
  | { state: "during"; eventId: string; name: string; from: number; to: number }
  | {
      state: "nearest";
      direction: "before" | "after";
      eventId: string;
      name: string;
      from: number;
      to: number;
      gap: number;
    }
  | { state: "quiet" };

export interface MeanwhileAnswer {
  atYear: number;
  lanes: { laneId: string; laneName: string; moment: LaneMoment }[];
}

export interface Projections {
  timeline: TimelineProjection;
  map: MapProjection;
  web: WebProjection;
  profiles: Record<string, Profile>;
  stories: Record<string, StoryProjection>;
  eras: Record<string, EraProjection>;
  spine: EraSpineSegment[];
}

// --- Provenance (the Sources page) ---------------------------------------

/** A single claim, denormalized enough for the provenance page to render it
 *  and link to the entity it lives on. */
export interface ProvenanceExample {
  statement: string;
  certainty: string;
  provenance: string;
  assertedBy?: string;
  assertedByName?: string;
  entityId: string;
  entityName: string;
  entityType: string; // EntityType — the page maps it to a profile route
}
/** One certainty level with its live count and a representative example. */
export interface ProvenanceCertaintyBucket {
  level: string;
  count: number;
  example?: ProvenanceExample;
}
/** A labelled count bucket (attribution kind, tradition). */
export interface ProvenanceCountBucket {
  key: string;
  label: string;
  count: number;
}
export interface ProvenanceSourceItem {
  id: string;
  reference: string;
  url?: string;
  type: string;
}
export interface ProvenanceSourceGroup {
  type: string;
  count: number;
  items: ProvenanceSourceItem[];
}
export interface ProvenanceFramework {
  id: string;
  label: string;
  description: string;
}
export interface ProvenanceStats {
  /** Total claims across the whole knowledge base. */
  totalClaims: number;
  /** Certainty levels in fixed strong→weak order (every level always present). */
  certainty: ProvenanceCertaintyBucket[];
  /** Attribution kinds (biblical / scholar / tradition / project / ai-synthesis),
   *  counting only claims that name who holds the reading. Nonzero only. */
  attribution: ProvenanceCountBucket[];
  /** Traditions a claim is read within (nonzero only), fixed order. */
  traditions: ProvenanceCountBucket[];
  /** Chronology frameworks, in KB order. */
  frameworks: ProvenanceFramework[];
  /** Every registered source, grouped by type (nonempty groups only). */
  sources: { total: number; groups: ProvenanceSourceGroup[] };
}
