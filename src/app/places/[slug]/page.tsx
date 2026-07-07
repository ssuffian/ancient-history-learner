import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { getGraph } from "@/lib/kb";
import { loadKnowledgeBase } from "@/lib/content";
import { ClaimList } from "@/components/ClaimList";
import { RelationshipList } from "@/components/RelationshipList";

export async function generateStaticParams() {
  const g = await getGraph();
  return g.byType("place").map((p) => ({ slug: p.entity.id }));
}

export default async function PlacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = await getGraph();
  const le = g.get(slug);
  if (!le || le.entity.type !== "place") notFound();
  const { sources } = await loadKnowledgeBase(process.cwd());
  const e = le.entity;
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 space-y-6">
      <header>
        <h1 className="text-3xl font-serif">{e.name}</h1>
        {e.region && <p className="text-zinc-500">Region: {e.region}</p>}
        {e.modernIdentification && <p className="text-zinc-500">Modern identification: {typeof e.modernIdentification === "string" ? e.modernIdentification : e.modernIdentification.statement}</p>}
        {e.coordinates && <p className="text-zinc-500">{e.coordinates.lat}, {e.coordinates.lng}</p>}
        <p className="mt-2">{e.summary}</p>
      </header>
      {le.body && <article className="prose"><MDXRemote source={le.body} /></article>}
      {e.claims.length > 0 && (<section><h2 className="font-serif text-xl">Claims</h2><ClaimList claims={e.claims} sources={sources} /></section>)}
      <section><h2 className="font-serif text-xl">Connections</h2><RelationshipList neighbors={g.neighbors(slug)} graph={g} /></section>
    </main>
  );
}
