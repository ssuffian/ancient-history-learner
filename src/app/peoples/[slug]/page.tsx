import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { getGraph } from "@/lib/kb";
import { loadKnowledgeBase } from "@/lib/content";
import { ClaimList } from "@/components/ClaimList";
import { RelationshipList } from "@/components/RelationshipList";
import { EntityLink } from "@/components/EntityLink";

export async function generateStaticParams() {
  const g = await getGraph();
  return g.byType("people").map((p) => ({ slug: p.entity.id }));
}

export default async function PeoplePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = await getGraph();
  const le = g.get(slug);
  if (!le || le.entity.type !== "people") notFound();
  const { sources } = await loadKnowledgeBase(process.cwd());
  const e = le.entity;
  const timeline = g.eventsInLane(slug);
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 space-y-6">
      <header>
        <h1 className="text-3xl font-serif">{e.name}</h1>
        {e.origin && <p className="text-zinc-500">Origin: {e.origin}</p>}
        {e.relationToIsrael && <p className="text-zinc-500">Relation to Israel: {e.relationToIsrael}</p>}
        <p className="mt-2">{e.summary}</p>
      </header>
      {le.body && <article className="prose"><MDXRemote source={le.body} /></article>}
      {e.claims.length > 0 && (<section><h2 className="font-serif text-xl">Claims</h2><ClaimList claims={e.claims} sources={sources} /></section>)}
      {timeline.length > 0 && (
        <section>
          <h2 className="font-serif text-xl">Timeline in this lane</h2>
          <ul className="list-disc pl-4">
            {timeline.map((event) => (
              <li key={event.entity.id}><EntityLink id={event.entity.id} graph={g} /></li>
            ))}
          </ul>
        </section>
      )}
      <section><h2 className="font-serif text-xl">Connections</h2><RelationshipList neighbors={g.neighbors(slug)} graph={g} /></section>
    </main>
  );
}
