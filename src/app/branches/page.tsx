import type { Metadata } from "next";
import { BranchChart } from "@/components/torah/BranchChart";
import { Cites } from "@/components/torah/Cites";
import { SplitText } from "@/components/torah/SplitText";
import { TeachersPage } from "@/components/torah/TeachersPage";
import { Words } from "@/components/torah/Words";
import { rows } from "@/lib/torah/branches";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "Branches", description: "How Judaism, Christianity and Islam divided into the groups of today, on one chart: what each split was about, and what each group is now." };
const H2 = "scroll-mt-6 font-display text-2xl font-semibold tracking-tight";
const PARTS = [
  { title: "Before the religions parted", faiths: ["shared"] },
  { title: "Jews", faiths: ["jewish"] },
  { title: "Christians", faiths: ["christian"] },
  { title: "Muslims", faiths: ["islamic"] },
  { title: "Religions of their own", faiths: ["beside"] },
];

export default async function BranchesPage() {
  const { torah, sources } = await torahPageData();
  const { groups, others } = torah.branches!;
  const list = rows(groups);
  return (
    <TeachersPage on="/branches" title="Branches" intro="How Judaism, Christianity and Islam divided into the groups of today. Judaism and Christianity both grew out of the Judaism of the Second Temple. Islam began later, in Arabia.">
      <aside aria-label="About this page" className="max-w-2xl space-y-2 rounded-sm border-l-4 border-[var(--bronze)] bg-[color-mix(in_srgb,var(--bronze)_10%,var(--background))] px-4 py-3">
        <p className="leading-relaxed"><strong className="font-semibold">This page is a simplification, and most of it was summarized by AI.</strong> It makes generalizations and assumptions. A few sentences cannot describe what millions of people believe, and members of a group may describe it differently.</p>
        <p className="leading-relaxed">The AI worked mostly from Wikipedia, and it can make mistakes. Follow the links under each group to check what it says.</p>
      </aside>
      <p className="max-w-2xl leading-relaxed">Each bar is a group, and time runs from left to right. A line leads from each group to the one it came out of. Tap a bar to read what the split was about, and what the group is like today.</p>
      <BranchChart groups={groups} sources={sources} thisYear={new Date().getFullYear()} />

      <section aria-labelledby="how" className="max-w-2xl space-y-3">
        <h2 id="how" className={H2}>How to read it</h2>
        <p className="leading-relaxed">Most of these groups say that they kept the first faith, and that the others left it. The chart does not decide who is right. It shows when groups parted, as historians tell it.</p>
        <p className="leading-relaxed">Some groups have no line. For some, nobody is sure what they came out of. Others began with people from several groups, or did not begin as a split from another group. Tap the group to read why.</p>
        <p className="leading-relaxed">There are thousands of churches and communities. This chart has the largest ones, and small ones that people often ask about.</p>
      </section>

      <section aria-labelledby="others" className="space-y-5">
        <div className="space-y-1">
          <h2 id="others" className={H2}>Names that are not branches</h2>
          <p className="max-w-2xl leading-relaxed text-foreground/85">You may hear these names too. They are parts of a group above, or run through several of them.</p>
        </div>
        <ul className="grid max-w-5xl gap-x-10 gap-y-6 sm:grid-cols-2">
          {others.map((o) => (
            <li key={o.title} className="space-y-1.5">
              <h3 className="font-display text-lg font-semibold">{o.title}</h3>
              <p className="leading-relaxed"><Words text={o.text} /></p>
              <Cites cites={o.cites} sources={sources} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="list" className="max-w-3xl space-y-8">
        <h2 id="list" className={H2}>All the groups in a list</h2>
        {PARTS.map((p) => (
          <div key={p.title} className="space-y-3">
            <h3 className="font-display text-xl font-semibold">{p.title}</h3>
            <div className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
              {list.filter((g) => p.faiths.includes(g.faith)).sort((a, b) => a.from - b.from).map((g) => (
                <details key={g.id} className="py-3">
                  <summary className="cursor-pointer font-medium">{g.name}</summary>
                  <div className="space-y-3 pt-3 pl-4"><SplitText g={g} sources={sources} /></div>
                </details>
              ))}
            </div>
          </div>
        ))}
      </section>
    </TeachersPage>
  );
}
