import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Prose } from "@/components/torah/Prose";
import { loadKnowledgeBase } from "@/lib/content";
import { loadTorah } from "@/lib/torah/load";
import { questionsAbout } from "@/lib/torah/questions-about";
import { buildGraph } from "@/lib/graph";
import { profileMetadata } from "@/lib/profile-metadata";
import { buildProfile } from "@/lib/projections/build";
import { timeContext } from "@/lib/projections/time-context";
import { RelationshipList } from "@/components/RelationshipList";
import { ProfileHeader } from "@/components/ProfileHeader";
import { ProfileStories } from "@/components/ProfileStories";
import { ProfileRail } from "@/components/ProfileRail";
import { TimeStrip } from "@/components/TimeStrip";
import { Breadcrumbs, entityCrumbs } from "@/components/Breadcrumbs";
import { Words } from "@/components/torah/Words";

export async function generateStaticParams() {
  const g = buildGraph(await loadKnowledgeBase(process.cwd()));
  return g.byType("deity").map((d) => ({ slug: d.entity.id }));
}

export const generateMetadata = ({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> => profileMetadata(params);

export default async function DeityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const kb = await loadKnowledgeBase(process.cwd());
  const g = buildGraph(kb);
  const le = g.get(slug);
  if (!le || le.entity.type !== "deity") notFound();
  const profile = buildProfile(kb, g, slug);
  const e = le.entity;
  const questions = questionsAbout((await loadTorah()).questions, e.name);

  const eyebrow = e.pantheon ? `Deity · ${e.pantheon}` : "Deity";

  const meta = e.domain ? (
    <span className="text-sm text-foreground/60">Domain: {e.domain}</span>
  ) : undefined;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
      <Breadcrumbs items={entityCrumbs(profile.name, profile.eras[0])} />
      <ProfileHeader profile={profile} eyebrow={eyebrow} meta={meta} />
      <TimeStrip context={timeContext(kb, g, slug)} graph={g} />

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
          {questions.length > 0 && (
            <section aria-labelledby="questions">
              <h2 id="questions" className="mb-4 font-display text-xl font-semibold tracking-tight text-foreground">Questions people ask</h2>
              <ul className="space-y-4">
                {questions.map((q) => <li key={q.id}><Link href={`/questions/${q.id}`} className="font-semibold text-lapis underline underline-offset-2">{q.question}</Link><span className="block leading-relaxed text-foreground/85">{q.short}</span></li>)}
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
                subjectType="deity"
                derived={profile.appearsAlongside}
              />
            </section>
          )}
        </div>

        <ProfileRail
          profile={profile}
          graph={g}
          timelineHeading="Where this deity appears"
          timelineSubtitle="Events with this deity among the participants."
        />
      </div>
    </main>
  );
}
