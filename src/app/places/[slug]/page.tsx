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
import { Breadcrumbs, entityCrumbs } from "@/components/Breadcrumbs";
import { Words } from "@/components/torah/Words";

export async function generateStaticParams() {
  const g = buildGraph(await loadKnowledgeBase(process.cwd()));
  return g.byType("place").map((p) => ({ slug: p.entity.id }));
}

export const generateMetadata = ({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> => profileMetadata(params);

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
      <Breadcrumbs items={entityCrumbs(profile.name, profile.eras[0])} />
      <ProfileHeader profile={profile} eyebrow={eyebrow} meta={meta} />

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
          {(profile.relationships.length > 0 || profile.appearsAlongside.length > 0) && (
            <section>
              <h2 className="mb-5 font-display text-xl font-semibold tracking-tight text-foreground">
                Connections
              </h2>
              <RelationshipList
                relationships={profile.relationships}
                graph={g}
                subjectType="place"
                derived={profile.appearsAlongside}
              />
            </section>
          )}
        </div>

        <ProfileRail profile={profile} graph={g} />
      </div>
    </main>
  );
}
