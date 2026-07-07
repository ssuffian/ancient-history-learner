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
  participants: string[];
}
export interface TimelineProjection {
  lanes: TimelineLane[];
  events: TimelineEvent[];
  frameworks: { id: string; label: string }[];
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
  body: string;
  externalIds?: Record<string, string>;
  claims: ProfileClaim[];
  relationships: ProfileRelationship[];
  sources: ProfileSource[];
  miniTimeline: { id: string; name: string; from: number; to: number }[];
}

export interface Projections {
  timeline: TimelineProjection;
  map: MapProjection;
  web: WebProjection;
  profiles: Record<string, Profile>;
}
