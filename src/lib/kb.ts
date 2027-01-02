import { loadKnowledgeBase, type KnowledgeBase } from "./content";
import { once } from "./once";
import { buildProjections } from "./projections/build";
import type { Projections } from "./projections/types";
import { buildGraph, type Graph } from "./graph";

export const getKB = once(async (): Promise<KnowledgeBase> => {
  return loadKnowledgeBase(process.cwd());
});

export const getGraph = once(async (): Promise<Graph> => {
  return buildGraph(await getKB());
});

export const getProjections = once(async (): Promise<Projections> => {
  return buildProjections(await getKB(), await getGraph());
});
