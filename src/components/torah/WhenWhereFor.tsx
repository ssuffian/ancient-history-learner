import Link from "next/link";
import { PeriodList } from "@/components/torah/PeriodList";
import { PeriodView } from "@/components/torah/PeriodView";
import { Prose } from "@/components/torah/Prose";
import { TorahPage } from "@/components/torah/TorahPage";
import { WhenWhereView } from "@/components/torah/WhenWhere";
import { SaveButton } from "@/components/study/SaveButton";
import { WhenWhereNav } from "@/components/torah/WhenWhereNav";
import { getGraph } from "@/lib/kb";
import { periodData } from "@/lib/torah/line";
import { torahPageData } from "@/lib/torah/page-data";

const TAB = "/when-where";

/** Every period of history, one of them, or where and when one story happens. */
export async function WhenWhereFor({ id }: { id?: string }) {
  const [{ torah, kb, sources }, graph] = await Promise.all([torahPageData(), getGraph()]);
  const periods = [...kb.eras.values()].map(({ era }) => era).sort((a, b) => a.order - b.order);
  const period = id && kb.eras.has(id) ? periodData(torah, kb, graph, id) : undefined;
  if (!id) return (
    <TorahPage title="Periods" intro="The history behind the stories, in ten parts, from Abraham’s time to the year 70, when Rome destroyed the Temple in Jerusalem. Open one to see what happened, who was around, and a map." tab={TAB} filter={false}>
      <PeriodList periods={periods} />
    </TorahPage>
  );
  if (period) return (
    <TorahPage title="Periods" intro="The history behind the stories, one part at a time: what happened, who was around, and where." tab={TAB} filter={false}>
      <WhenWhereNav periods={periods} period={period.id} />
      <SaveButton wide item={{ href: "", kind: "Period", title: period.title, text: period.hook }} />
      <PeriodView period={period} essay={period.body && <Prose source={period.body} />} />
    </TorahPage>
  );
  const story = torah.stories.find((s) => s.id === id)!;
  return (
    <TorahPage title={`${story.title}: where and when`} intro="The story has its own way of saying when it happened. Historians count differently, and often cannot say." save={{ kind: "Where and when", text: story.line }}>
      <p><Link href={`/stories/${story.id}`} className="text-lapis underline underline-offset-2">Back to the story</Link></p>
      <WhenWhereView data={{ stories: torah.stories, people: torah.people, places: torah.places, sources }} storyId={story.id} />
    </TorahPage>
  );
}
