import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildSpine, computeEraMembership } from "@/lib/projections/build";
import { EraNotFound } from "@/components/EraNotFound";

/**
 * Segment-level not-found for /eras/**. A wrong era slug (from `notFound()` in
 * [slug]/page.tsx) lands here — the full spine as recovery, not a bare 404.
 */
export default async function ErasNotFound() {
  const kb = await loadKnowledgeBase(process.cwd());
  const g = buildGraph(kb);
  const spine = buildSpine(kb, computeEraMembership(kb, g));
  return <EraNotFound spine={spine} />;
}
