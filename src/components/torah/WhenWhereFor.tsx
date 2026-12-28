import { MDXRemote } from "next-mdx-remote/rsc";
import { PeriodView } from "@/components/torah/PeriodView";
import { TorahPage } from "@/components/torah/TorahPage";
import { WhenWhereView } from "@/components/torah/WhenWhere";
import { WhenWhereNav } from "@/components/torah/WhenWhereNav";
import { getGraph } from "@/lib/kb";
import { periodData } from "@/lib/torah/line";
import { torahPageData } from "@/lib/torah/page-data";

/** One story in the Torah, or one period of history. Without an id, the first story. */
export async function WhenWhereFor({ id }: { id?: string }) {
  const [{ torah, kb, sources }, graph] = await Promise.all([torahPageData(), getGraph()]);
  const period = id && kb.eras.has(id) ? periodData(torah, kb, graph, id) : undefined;
  const ready = torah.stories.filter((s) => s.status === "ready");
  const story = ready.find((s) => s.id === id) ?? ready[0];
  const periods = [...kb.eras.values()].map(({ era }) => era).sort((a, b) => a.order - b.order);
  return (
    <TorahPage
      title="When & where"
      intro="The Torah counts its own years. History counts differently, and often cannot say."
      filter={!period}
    >
      <WhenWhereNav stories={torah.stories} periods={periods} story={period ? undefined : story.id} period={period?.id} />
      {period
        ? <PeriodView period={period} essay={period.body && <MDXRemote source={period.body} />} />
        : <WhenWhereView data={{ stories: torah.stories, people: torah.people, places: torah.places, sources }} storyId={story.id} />}
    </TorahPage>
  );
}
