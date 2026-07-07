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
import { formatYear } from "@/lib/format";

export async function generateStaticParams() {
  const g = buildGraph(await loadKnowledgeBase(process.cwd()));
  return g.byType("event").map((p) => ({ slug: p.entity.id }));
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const kb = await loadKnowledgeBase(process.cwd());
  const g = buildGraph(kb);
  const le = g.get(slug);
  if (!le || le.entity.type !== "event") notFound();
  const profile = buildProfile(kb, g, slug);
  const e = le.entity;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 space-y-6">
      <ProfileHeader
        profile={profile}
        meta={
          <div className="space-y-1 text-sm text-zinc-500">
            <p>
              {formatYear(e.date.default.from)} – {formatYear(e.date.default.to)}
            </p>
            <p>
              Lane: <EntityLink id={e.lane} graph={g} />
              {e.place && (
                <>
                  {" · "}Place: <EntityLink id={e.place} graph={g} />
                </>
              )}
            </p>
            {e.participants.length > 0 && (
              <p>
                Participants:{" "}
                {e.participants.map((p, i) => (
                  <span key={p}>
                    {i > 0 && ", "}
                    <EntityLink id={p} graph={g} />
                  </span>
                ))}
              </p>
            )}
          </div>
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
