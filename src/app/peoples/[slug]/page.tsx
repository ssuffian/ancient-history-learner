import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Prose } from "@/components/torah/Prose";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { profileMetadata } from "@/lib/profile-metadata";
import { buildProfile } from "@/lib/projections/build";
import { RelationshipList } from "@/components/RelationshipList";
import { ProfileHeader } from "@/components/ProfileHeader";
import { ProfileStories } from "@/components/ProfileStories";
import { ProfileRail } from "@/components/ProfileRail";
import { EntityLink } from "@/components/EntityLink";
import { YearChip } from "@/components/YearChip";
import { Breadcrumbs, entityCrumbs } from "@/components/Breadcrumbs";
import { Words } from "@/components/torah/Words";

export async function generateStaticParams() {
  const g = buildGraph(await loadKnowledgeBase(process.cwd()));
  return g.byType("people").map((p) => ({ slug: p.entity.id }));
}

export const generateMetadata = ({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> => profileMetadata(params);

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
      <Breadcrumbs items={entityCrumbs(profile.name, profile.eras[0])} />
      <ProfileHeader profile={profile} eyebrow="People / Nation" meta={meta} />

      <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,44rem)_20rem]">
        <div className="min-w-0 space-y-12">
          {profile.summary && (
            <p className="font-prose text-lg leading-relaxed text-foreground/80">
              <Words text={profile.summary} />
            </p>
          )}
          {profile.body && (
            <div className="prose-editorial">
              <Prose source={profile.body} top />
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
                      <YearChip year={from} className="shrink-0" />
                      <span className="font-prose text-sm leading-snug">
                        <EntityLink id={ev.id} graph={g} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {(profile.relationships.length > 0 || profile.appearsAlongside.length > 0) && (
            <section>
              <h2 className="mb-5 font-display text-xl font-semibold tracking-tight text-foreground">
                Connections
              </h2>
              <RelationshipList
                relationships={profile.relationships}
                graph={g}
                subjectType="people"
                derived={profile.appearsAlongside}
              />
            </section>
          )}
        </div>

        <ProfileRail
          profile={profile}
          graph={g}
          timelineHeading="Where this people takes part"
          timelineSubtitle="Events with this people among the participants."
        />
      </div>
    </main>
  );
}
