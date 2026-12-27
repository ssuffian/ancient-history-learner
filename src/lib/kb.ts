import { cache } from "react";
import { loadKnowledgeBase, type KnowledgeBase } from "./content";
import { buildGraph, type Graph } from "./graph";
import { loadTorah } from "./torah/load";
import { buildSearchIndex, type SearchDoc } from "./search";

export const getKB = cache(async (): Promise<KnowledgeBase> => {
  return loadKnowledgeBase(process.cwd());
});

export const getGraph = cache(async (): Promise<Graph> => {
  return buildGraph(await getKB());
});

/** The site-wide search index, built once server-side and shared by the layout
 *  (search palette) and the not-found net. */
export const getSearchIndex = cache(async (): Promise<SearchDoc[]> => {
  const kb = await getKB();
  return buildSearchIndex(kb, await getGraph(), await loadTorah());
});
