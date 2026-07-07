import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildProfile } from "@/lib/projections/build";
import { ClaimList } from "@/components/ClaimList";
import { RelationshipList } from "@/components/RelationshipList";
import { SourceList } from "@/components/SourceList";
import { ProfileHeader } from "@/components/ProfileHeader";
import { MiniTimeline } from "@/components/MiniTimeline";
import { EntityLink } from "@/components/EntityLink";

export async function generateStaticParams() {
  const g = buildGraph(await loadKnowledgeBase(process.cwd()));
  return g.byType("people").map((p) => ({ slug: p.entity.id }));
}

export default async function PeoplePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const kb = await loadKnowledgeBase(process.cwd());
  const g = buildGraph(kb);
  const le = g.get(slug);
  if (!le || le.entity.type !== "people") notFound();
  const profile = buildProfile(kb, g, slug);
  const e = le.entity;
  const timeline = g.eventsInLane(slug);

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 space-y-6">
      <ProfileHeader
        profile={profile}
        meta={
          <>
            {e.origin && <p className="text-zinc-500">Origin: {e.origin}</p>}
            {e.relationToIsrael && <p className="text-zinc-500">Relation to Israel: {e.relationToIsrael}</p>}
          </>
        }
      />
      {profile.body && (
        <article className="prose dark:prose-invert">
          <MDXRemote source={profile.body} />
        </article>
      )}
      {profile.claims.length > 0 && (
        <section>
          <h2 className="font-serif text-xl">Claims</h2>
          <ClaimList claims={profile.claims} />
        </section>
      )}
      {timeline.length > 0 && (
        <section>
          <h2 className="font-serif text-xl">Timeline in this lane</h2>
          <ul className="list-disc pl-4">
            {timeline.map((event) => (
              <li key={event.entity.id}>
                <EntityLink id={event.entity.id} graph={g} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {profile.relationships.length > 0 && (
        <section>
          <h2 className="font-serif text-xl">Connections</h2>
          <RelationshipList relationships={profile.relationships} graph={g} />
        </section>
      )}
      {profile.sources.length > 0 && (
        <section>
          <h2 className="font-serif text-xl">Sources</h2>
          <SourceList sources={profile.sources} />
        </section>
      )}
      {profile.miniTimeline.length > 0 && (
        <section>
          <h2 className="font-serif text-xl">Timeline</h2>
          <MiniTimeline items={profile.miniTimeline} graph={g} />
        </section>
      )}
    </main>
  );
}
