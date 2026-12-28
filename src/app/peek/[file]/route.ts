import { getGraph, getKB } from "@/lib/kb";
import { buildPeek } from "@/lib/projections/peek";

export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  return [...(await getKB()).entities.keys()].map((id) => ({ file: `${id}.json` }));
}

/** GET /peek/<id>.json → the mini-profile of one entity. {@link buildPeek} holds the logic. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const peek = buildPeek(await getKB(), await getGraph(), file.replace(/\.json$/, ""));
  return peek ? Response.json(peek) : new Response("Not found", { status: 404 });
}
