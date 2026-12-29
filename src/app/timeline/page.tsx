import type { Metadata } from "next";
import Link from "next/link";
import { RelationFinder } from "@/components/torah/FamilyTree";
import { TimelineChart } from "@/components/torah/TimelineChart";
import { TimelineList } from "@/components/torah/TimelineList";
import { TimelineTabs } from "@/components/torah/TimelineTabs";
import { TorahPage } from "@/components/torah/TorahPage";
import { Words } from "@/components/torah/Words";
import { Cites } from "@/components/torah/Cites";
import { chartData } from "@/lib/torah/chart-data";
import { loadTorah } from "@/lib/torah/load";

export const metadata: Metadata = {
  title: "Timeline",
  description: "Adam to today on one chart: who lived when, and how the families of Moses, David, Jesus and Muhammad connect.",
};

const H2 = "font-display text-2xl font-semibold tracking-tight";
const link = "text-lapis underline underline-offset-2";

export default async function TimelinePage() {
  const [data, torah] = await Promise.all([chartData(new Date().getFullYear()), loadTorah()]);
  return (
    <TorahPage
      title="Timeline"
      intro="One family, from Adam to today. Each bar is a life. After Abraham the line splits in two: Isaac’s side leads to Moses, King David and Jesus, and Ishmael’s side leads to Muhammad."
      filter={false}
    >
      <TimelineTabs on="people" />
      <TimelineChart data={data} />

      <section aria-labelledby="how" className="space-y-6 border-t border-[var(--limestone-line)] pt-8">
        <h2 id="how" className={H2}>How to read it</h2>
        <div className="grid max-w-5xl gap-x-12 gap-y-7 leading-relaxed text-foreground/85 md:grid-cols-2">
          <div className="space-y-2">
            <h3 className="font-display text-lg font-semibold text-foreground">Two ways of counting</h3>
            <p>The chart uses two counts, one after the other. A strip marks the place where they meet.</p>
            <p><Words text={data.seam.text.replace("this line", "the strip")} /></p>
            <Cites cites={data.seam.cites} sources={data.sources} />
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-lg font-semibold text-foreground">People with no dates</h3>
            <p>Many people here have no known dates. A dashed bar means we placed them by a rule. If a text gives a clue, we follow it. If not, we space people evenly between two relatives who have a place. If only one relative does, we count 30 years for a generation. The bar is 70 years long, unless a text says how long the person lived.</p>
            <p>A dashed bar shows the order of the family. It is not a date.</p>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-lg font-semibold text-foreground">Where names are missing</h3>
            <p>A striped bar stands for people we do not show. Sometimes nobody agrees who they were. Sometimes the names are known, and we left them out. Tap the bar to see which.</p>
            <p>When a family says it comes from someone long before, we call it a claim. The chart shows who makes the claim. It does not say the claim is true.</p>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-lg font-semibold text-foreground">Where the lines go today</h3>
            <p>Two families on this chart reach the present: the kings of Jordan and the Aga Khans. Both say they come from Muhammad’s daughter Fatima.</p>
            <p>On the Jewish side we found no documented line from David to anyone alive. The last heads of the exile in Baghdad claimed one. The chart stops with them.</p>
          </div>
        </div>
      </section>

      <TimelineList data={data} />
      <RelationFinder people={torah.people} />

      <p className="max-w-2xl leading-relaxed text-foreground/85">
        For one person at a time, use the <Link href="/tree" className={link}>family tree</Link>. For maps, and what else was going on, use <Link href="/when-where" className={link}>When & where</Link>.
      </p>
    </TorahPage>
  );
}
