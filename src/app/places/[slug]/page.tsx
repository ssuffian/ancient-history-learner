import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildProfile } from "@/lib/projections/build";
import { ClaimList } from "@/components/ClaimList";
import { RelationshipList } from "@/components/RelationshipList";
import { SourceList } from "@/components/SourceList";
import { ProfileHeader } from "@/components/ProfileHeader";
import { ProfileStories } from "@/components/ProfileStories";
import { MiniTimeline } from "@/components/MiniTimeline";

export async function generateStaticParams() {
  const g = buildGraph(await loadKnowledgeBase(process.cwd()));
  return g.byType("place").map((p) => ({ slug: p.entity.id }));
}

export default async function PlacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const kb = await loadKnowledgeBase(process.cwd());
  const g = buildGraph(kb);
  const le = g.get(slug);
  if (!le || le.entity.type !== "place") notFound();
  const profile = buildProfile(kb, g, slug);
  const e = le.entity;
  const eyebrow = e.region ? `Place · ${e.region}` : "Place";

  const meta = e.coordinates ? (
    <span className="inline-flex items-center rounded-[3px] border border-current/40 px-1.5 py-0.5 font-mono text-[0.6875rem] leading-none tracking-tight tabular-nums text-foreground/70">
      {e.coordinates.lat.toFixed(4)}, {e.coordinates.lng.toFixed(4)}
    </span>
  ) : undefined;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <ProfileHeader profile={profile} eyebrow={eyebrow} meta={meta} />

      <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,44rem)_20rem]">
        <div className="min-w-0 space-y-12">
          {profile.summary && (
            <p className="font-prose text-lg leading-relaxed text-foreground/80">
              {profile.summary}
            </p>
          )}
          {profile.body && (
            <div className="prose-editorial">
              <MDXRemote source={profile.body} />
            </div>
          )}
          <ProfileStories stories={profile.stories} />
          {profile.relationships.length > 0 && (
            <section>
              <h2 className="mb-5 font-display text-xl font-semibold tracking-tight text-foreground">
                Connections
              </h2>
              <RelationshipList relationships={profile.relationships} graph={g} />
            </section>
          )}
        </div>

        <aside className="space-y-8 lg:sticky lg:top-8 lg:self-start">
          {profile.claims.length > 0 && (
            <section className="rounded-sm border border-[var(--limestone-line)] bg-background/40 p-5">
              <h2 className="eyebrow mb-4">Claims</h2>
              <ClaimList claims={profile.claims} />
            </section>
          )}
          {profile.sources.length > 0 && (
            <section className="rounded-sm border border-[var(--limestone-line)] bg-background/40 p-5">
              <h2 className="eyebrow mb-4">Sources</h2>
              <SourceList sources={profile.sources} />
            </section>
          )}
          {profile.miniTimeline.length > 0 && (
            <section className="rounded-sm border border-[var(--limestone-line)] bg-background/40 p-5">
              <h2 className="eyebrow mb-4">Timeline</h2>
              <MiniTimeline items={profile.miniTimeline} graph={g} />
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
