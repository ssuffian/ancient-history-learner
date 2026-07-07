import { cache } from "react";
import { loadKnowledgeBase } from "./content";
import { buildGraph, type Graph } from "./graph";

export const getGraph = cache(async (): Promise<Graph> => {
  return buildGraph(await loadKnowledgeBase(process.cwd()));
});
export const getSources = cache(async () => (await loadKnowledgeBase(process.cwd())).sources);
