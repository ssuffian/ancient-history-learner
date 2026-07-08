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
  const laneEvents = g.eventsInLane(slug);

  const meta = (
    <>
      {e.origin && (
        <span className="text-sm text-foreground/60">Origin: {e.origin}</span>
      )}
      {e.relationToIsrael && (
        <span className="text-sm text-foreground/60">
          Relation to Israel: {e.relationToIsrael}
        </span>
      )}
    </>
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <ProfileHeader profile={profile} eyebrow="People / Nation" meta={meta} />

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
          {laneEvents.length > 0 && (
            <section>
              <h2 className="mb-2 font-display text-xl font-semibold tracking-tight text-foreground">
                Events on this lane
              </h2>
              <p className="mb-5 font-prose text-sm italic text-foreground/60">
                The full run of events assigned to this people&rsquo;s timeline lane.
              </p>
              <ul className="space-y-2.5">
                {laneEvents.map((event) => {
                  const ev = event.entity;
                  const from = ev.type === "event" ? ev.date.default.from : 0;
                  return (
                    <li key={ev.id} className="flex items-baseline gap-2.5">
                      <YearChip year={from} href className="shrink-0" />
                      <span className="font-prose text-sm leading-snug">
                        <EntityLink id={ev.id} graph={g} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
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
              <h2 className="eyebrow mb-1">Where this people takes part</h2>
              <p className="mb-4 font-prose text-xs italic text-foreground/55">
                Events with this people among the participants.
              </p>
              <MiniTimeline items={profile.miniTimeline} graph={g} />
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
