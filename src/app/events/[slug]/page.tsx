import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { getGraph } from "@/lib/kb";
import { loadKnowledgeBase } from "@/lib/content";
import { ClaimList } from "@/components/ClaimList";
import { EntityLink } from "@/components/EntityLink";
import { formatYear } from "@/lib/format";

export async function generateStaticParams() {
  const g = await getGraph();
  return g.byType("event").map((p) => ({ slug: p.entity.id }));
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = await getGraph();
  const le = g.get(slug);
  if (!le || le.entity.type !== "event") notFound();
  const { sources } = await loadKnowledgeBase(process.cwd());
  const e = le.entity;
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 space-y-6">
      <header>
        <h1 className="text-3xl font-serif">{e.name}</h1>
        <p className="text-zinc-500">{formatYear(e.date.default.from)} – {formatYear(e.date.default.to)}</p>
        <p className="mt-2">{e.summary}</p>
        <p className="mt-2 text-sm">Lane: <EntityLink id={e.lane} graph={g} />
          {e.place && <> · Place: <EntityLink id={e.place} graph={g} /></>}</p>
        {e.participants.length > 0 && (
          <p className="text-sm">Participants: {e.participants.map((p, i) => (
            <span key={p}>{i > 0 && ", "}<EntityLink id={p} graph={g} /></span>))}</p>
        )}
      </header>
      {le.body && <article className="prose"><MDXRemote source={le.body} /></article>}
      {e.claims.length > 0 && (<section><h2 className="font-serif text-xl">Claims</h2><ClaimList claims={e.claims} sources={sources} /></section>)}
    </main>
  );
}
