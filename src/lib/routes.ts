import type { EntityType } from "./schema";

/**
 * Entity type → the profile section (URL segment) it lives under. Shared by the
 * peek projection, EntityLink, and every component that links to a profile so
 * the mapping lives in exactly one place.
 */
export const ROUTE: Record<EntityType, string> = {
  person: "people",
  people: "peoples",
  place: "places",
  event: "events",
  deity: "deities",
};

/** The profile href for an entity of a given type. */
export function hrefFor(type: EntityType, id: string): string {
  return `/${ROUTE[type]}/${id}`;
}
