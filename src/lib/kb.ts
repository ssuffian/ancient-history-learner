import { cache } from "react";
import { loadKnowledgeBase, type KnowledgeBase } from "./content";
import { buildGraph, type Graph } from "./graph";

export const getKB = cache(async (): Promise<KnowledgeBase> => {
  return loadKnowledgeBase(process.cwd());
});

export const getGraph = cache(async (): Promise<Graph> => {
  return buildGraph(await getKB());
});
