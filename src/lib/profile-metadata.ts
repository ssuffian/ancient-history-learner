import type { Metadata } from "next";
import { getGraph } from "./kb";

/** The browser-tab title and search-result text of a person, event, place, nation or god. */
export async function profileMetadata(params: Promise<{ slug: string }>): Promise<Metadata> {
  const entity = (await getGraph()).get((await params).slug)?.entity;
  return entity ? { title: entity.name, description: entity.summary } : {};
}
