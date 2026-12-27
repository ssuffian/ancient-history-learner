import type { Metadata } from "next";
import { MDXRemote } from "next-mdx-remote/rsc";
import { PeriodView } from "@/components/torah/PeriodView";
import { TorahPage } from "@/components/torah/TorahPage";
import { WhenWhereView } from "@/components/torah/WhenWhere";
import { WhenWhereNav } from "@/components/torah/WhenWhereNav";
import { getGraph } from "@/lib/kb";
import { periodData } from "@/lib/torah/line";
import { one, torahPageData, type Query } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "When & where", description: "Where each story happens, who was alive, and what else was going on, up to 70 CE." };

/** Dynamic for the same reason as the family tree: see src/app/tree/page.tsx. */
export default async function WhenWherePage({ searchParams }: { searchParams: Promise<Query> }) {
  const [{ torah, kb, sources }, graph, query] = await Promise.all([torahPageData(), getGraph(), searchParams]);
  const wanted = one(query.period);
  const period = wanted ? periodData(torah, kb, graph, wanted) : undefined;
  const ready = torah.stories.filter((s) => s.status === "ready");
  const story = ready.find((s) => s.id === one(query.story)) ?? ready[0];
  const periods = [...kb.eras.values()].map(({ era }) => era).sort((a, b) => a.order - b.order);
  return (
    <TorahPage
      title="When & where"
      intro="The Torah counts its own years. History counts differently, and often cannot say. This page keeps the two apart."
      filter={!period}
    >
      <WhenWhereNav stories={torah.stories} periods={periods} story={period ? undefined : story.id} period={period?.id} />
      {period
        ? <PeriodView period={period} essay={period.body && <MDXRemote source={period.body} />} />
        : <WhenWhereView data={{ stories: torah.stories, people: torah.people, places: torah.places, sources }} storyId={story.id} />}
    </TorahPage>
  );
}
