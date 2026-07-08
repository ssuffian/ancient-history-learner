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
}
export interface WebEdge {
  from: string;
  to: string;
  type: string;
  label?: string;
  // Stories where BOTH endpoints of this edge are cast members.
  stories: StoryRef[];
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
  sources: ProfileSource[];
  miniTimeline: { id: string; name: string; from: number; to: number }[];
  stories: ProfileStory[];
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
}
