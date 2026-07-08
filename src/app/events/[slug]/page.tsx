import Link from "next/link";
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
import { EntityLink } from "@/components/EntityLink";
import { YearChip } from "@/components/YearChip";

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
  const laneName = g.get(e.lane)?.entity.name ?? e.lane;
  const { from, to } = e.date.default;
  const midpoint = Math.round((from + to) / 2);

  const meta = (
    <span className="inline-flex items-center gap-1.5">
      <YearChip year={from} href />
      {to !== from && (
        <>
          <span className="text-foreground/40" aria-hidden>
            –
          </span>
          <YearChip year={to} href />
        </>
      )}
    </span>
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <ProfileHeader profile={profile} eyebrow={`Event · ${laneName}`} meta={meta} />

      <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,44rem)_20rem]">
        <div className="min-w-0 space-y-12">
          {profile.summary && (
            <p className="font-prose text-lg leading-relaxed text-foreground/80">
              {profile.summary}
            </p>
          )}
          {(e.place || e.participants.length > 0) && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 font-prose text-sm">
              {e.place && (
                <>
                  <dt className="eyebrow pt-0.5">Place</dt>
                  <dd>
                    <EntityLink id={e.place} graph={g} />
                  </dd>
                </>
              )}
              {e.participants.length > 0 && (
                <>
                  <dt className="eyebrow pt-0.5">Participants</dt>
                  <dd className="flex flex-wrap gap-x-3 gap-y-1">
                    {e.participants.map((p) => (
                      <EntityLink key={p} id={p} graph={g} />
                    ))}
                  </dd>
                </>
              )}
            </dl>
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
          <section className="rounded-sm border border-[var(--limestone-line)] bg-background/40 p-5">
            <h2 className="eyebrow mb-4">Timeline</h2>
            {profile.miniTimeline.length > 0 && (
              <MiniTimeline items={profile.miniTimeline} graph={g} />
            )}
            <Link
              href={`/timeline?at=${midpoint}`}
              className="mt-4 inline-flex items-center gap-1 font-prose text-sm text-lapis underline underline-offset-2"
            >
              Meanwhile, elsewhere →
            </Link>
          </section>
        </aside>
      </div>
    </main>
  );
}
