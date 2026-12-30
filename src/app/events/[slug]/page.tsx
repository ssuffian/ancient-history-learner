import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Prose } from "@/components/torah/Prose";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { profileMetadata } from "@/lib/profile-metadata";
import { buildProfile } from "@/lib/projections/build";
import { timeContext } from "@/lib/projections/time-context";
import { RelationshipList } from "@/components/RelationshipList";
import { ProfileHeader } from "@/components/ProfileHeader";
import { ProfileStories } from "@/components/ProfileStories";
import { ProfileRail } from "@/components/ProfileRail";
import { EntityLink } from "@/components/EntityLink";
import { YearChip } from "@/components/YearChip";
import { TimeStrip } from "@/components/TimeStrip";
import { Breadcrumbs, entityCrumbs } from "@/components/Breadcrumbs";
import { Words } from "@/components/torah/Words";

export async function generateStaticParams() {
  const g = buildGraph(await loadKnowledgeBase(process.cwd()));
  return g.byType("event").map((p) => ({ slug: p.entity.id }));
}

export const generateMetadata = ({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> => profileMetadata(params);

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

  const meta = (
    <span className="inline-flex items-center gap-1.5">
      <YearChip year={from} />
      {to !== from && (
        <>
          <span className="text-foreground/40" aria-hidden>
            –
          </span>
          <YearChip year={to} />
        </>
      )}
    </span>
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <Breadcrumbs items={entityCrumbs(profile.name, profile.eras[0])} />
      <ProfileHeader profile={profile} eyebrow={`Event · ${laneName}`} meta={meta} />
      <TimeStrip context={timeContext(kb, g, slug)} graph={g} />

      <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,44rem)_20rem]">
        <div className="min-w-0 space-y-12">
          {profile.summary && (
            <p className="font-prose text-lg leading-relaxed text-foreground/80">
              <Words text={profile.summary} />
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
              <Prose source={profile.body} top />
            </div>
          )}
          <ProfileStories stories={profile.stories} />
          {(profile.relationships.length > 0 || profile.appearsAlongside.length > 0) && (
            <section>
              <h2 className="mb-5 font-display text-xl font-semibold tracking-tight text-foreground">
                Connections
              </h2>
              <RelationshipList
                relationships={profile.relationships}
                graph={g}
                subjectType="event"
                derived={profile.appearsAlongside}
              />
            </section>
          )}
        </div>

        <ProfileRail profile={profile} graph={g} meanwhile={profile.eras[0]?.id} />
      </div>
    </main>
  );
}
