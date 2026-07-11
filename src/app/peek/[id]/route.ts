import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildPeek } from "@/lib/projections/peek";

/**
 * GET /peek/[id] → the peek mini-profile as JSON, or 404 when the id is
 * unknown. A thin shell over {@link buildPeek}: the projection carries all the
 * logic; this handler only loads the knowledge base and serializes the result.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const kb = await loadKnowledgeBase(process.cwd());
  const graph = buildGraph(kb);
  const peek = buildPeek(kb, graph, id);
  if (!peek) return new Response("Not found", { status: 404 });
  return Response.json(peek);
}
