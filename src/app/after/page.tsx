import type { Metadata } from "next";
import Link from "next/link";
import { EraIndex, type EraIndexEntry } from "@/components/EraIndex";
import { StoryCard } from "@/components/StoryCard";
import { TorahPage } from "@/components/torah/TorahPage";
import { getGraph } from "@/lib/kb";
import { buildProjections } from "@/lib/projections/build";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "After the Torah", description: "From Joshua to the fall of the Second Temple." };

const CAST = 4;
/** The eras the Torah itself covers; here only as background. */
const TORAH_ERAS = new Set(["patriarchs", "egypt-and-exodus"]);

export default async function AfterPage() {
  const { torah, kb } = await torahPageData();
  const g = await getGraph();
  const { spine, eras, stories } = buildProjections(kb, g);
  const entries: EraIndexEntry[] = spine.map((seg) => ({
    ...seg,
    cast: [...eras[seg.id].cast.people, ...eras[seg.id].cast.peoples, ...eras[seg.id].cast.places]
      .sort((a, b) => g.importanceOf(b.id) - g.importanceOf(a.id) || a.name.localeCompare(b.name))
      .slice(0, CAST),
    storyCount: eras[seg.id].stories.length,
  }));
  const told = new Set(torah.stories.map((s) => s.id));
  return (
    <TorahPage title="After the Torah" intro="What came next: Joshua, the judges and kings, the exile, and on to the fall of the Second Temple in 70 CE." filter={false}>
      <p className="flex flex-wrap gap-x-6 gap-y-2">
        <Link href="/timeline" className="text-lapis underline underline-offset-2">Timeline of this period</Link>
        <Link href="/map" className="text-lapis underline underline-offset-2">Map of this period</Link>
      </p>
      <section aria-labelledby="eras" className="space-y-5">
        <h2 id="eras" className="font-display text-2xl font-semibold tracking-tight">The eras</h2>
        <EraIndex entries={entries.filter((e) => !TORAH_ERAS.has(e.id))} total={entries.length} />
      </section>
      <section aria-labelledby="stories" className="space-y-5">
        <h2 id="stories" className="font-display text-2xl font-semibold tracking-tight">Stories</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.values(stories).filter((s) => !told.has(s.id)).map((s) => (
            <li key={s.id}><StoryCard id={s.id} title={s.title} hook={s.hook} /></li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="background" className="space-y-5">
        <h2 id="background" className="font-display text-2xl font-semibold tracking-tight">Background to the Torah itself</h2>
        <EraIndex entries={entries.filter((e) => TORAH_ERAS.has(e.id))} total={entries.length} />
      </section>
    </TorahPage>
  );
}
