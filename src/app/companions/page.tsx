import type { Metadata } from "next";
import Link from "next/link";
import { Cites } from "@/components/torah/Cites";
import { Branch, Line, Person } from "@/components/torah/FollowerTree";
import { TeachersPage } from "@/components/torah/TeachersPage";
import { followerLinks } from "@/lib/torah/follower-links";
import { torahPageData } from "@/lib/torah/page-data";
import type { Follower } from "@/lib/torah/schema";

export const metadata: Metadata = { title: "Muhammad’s companions", description: "The people around the prophet of Islam, why Muslims divided into Sunni and Shia, and how his words were passed on." };
const LINK = "text-lapis underline underline-offset-2";
const H2 = "scroll-mt-6 font-display text-[1.75rem] leading-tight font-semibold tracking-tight";
const INK = "border-[var(--voice-islamic)]";
const wiki = (page: string) => ({ sourceId: "wikipedia", locus: page });
const madelung = (locus: string) => ({ sourceId: "madelung-1997", locus });

/** Each side’s order of leaders, with a link to the ones on this page. */
const LEADERS = [
  { title: "Sunni Muslims", share: "About 85 to 90 percent of Muslims", text: "They believe that Muhammad did not name anyone to follow him, and that his companions rightly chose Abu Bakr.", order: [["Abu Bakr", "abu-bakr"], ["Umar", "umar"], ["Uthman", "uthman"], ["Ali", "ali"]], cites: [madelung("p. 1"), wiki("Sunni Islam"), wiki("Succession to Muhammad")] },
  { title: "Shia Muslims", share: "About 10 to 13 percent of Muslims", text: "They believe that Muhammad named Ali, and that the leader must come from Muhammad’s family. Most hold that the first three caliphs took a place that was Ali’s.", order: [["Ali", "ali"], ["Hasan and Husayn", "husayn"], ["their descendants", "jafar"]], cites: [madelung("p. 1"), wiki("Shia Islam"), wiki("Succession to Muhammad")] },
];

export default async function CompanionsPage() {
  const { torah, sources } = await torahPageData();
  const people = torah.companions ?? [];
  const shared = { people, links: followerLinks(torah, people), sources, color: "var(--voice-islamic)", jump: "a jump in the chain" };
  const group = (g: Follower["group"]) => people.filter((p) => p.group === g);
  const muhammad = people[0];
  return (
    <TeachersPage on="/companions" title="Muhammad’s companions" intro="The people around the prophet of Islam: who they were, who led after him, and who passed on his words.">
      <div className="max-w-2xl space-y-3 leading-relaxed">
        <p>The words above each name say what links that person to the one before. Tap a name to read more.</p>
        <p>Most of what is known about these people comes from Muslim books written 100 to 250 years after Muhammad. Historians agree on the main people and events, and debate many of the details.</p>
        <ul aria-label="Key" className="space-y-2 text-sm">
          <li className="flex items-center gap-3"><span aria-hidden className={`w-9 shrink-0 border-t-2 ${INK}`} />Muslim writings say that the two knew each other, or were close family.</li>
          <li className="flex items-center gap-3"><span aria-hidden className={`w-9 shrink-0 border-t-2 border-dashed ${INK}`} />A jump in the chain: the people in between are left out.</li>
        </ul>
      </div>

      <div className="max-w-3xl">
        <Person p={muhammad} links={shared.links[muhammad.id]} sources={sources} color={shared.color} />
        <section aria-labelledby="near" className="pt-8">
          <h2 id="near" className={H2}>People who knew him</h2>
          <Branch {...shared} list={group("near")} />
        </section>
      </div>

      <section aria-labelledby="lead" className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <h2 id="lead" className={H2}>Who should lead after him?</h2>
          <p className="leading-relaxed">Muhammad died in 632. The leaders who came after him are called caliphs. Muslims disagreed about who should have been first, and this is how the two main branches of Islam began. Both report that he once stopped at a pool called Ghadir Khumm and said: “Whoever has me as his <em>mawla</em>, has Ali as his <em>mawla</em>.” The Arabic word can mean “master,” and it can also mean “friend.” Shia Muslims read it as “master.” Sunni Muslims read it as “friend.”</p>
          <p className="leading-relaxed">Some historians think that the disagreement grew up only later, after Ali’s death. Wilferd Madelung, a historian of early Islam, argues that it began on the day Muhammad died. He thinks that Ali believed from the start that he should lead. He also thinks that Muhammad spoke at the pool to support Ali, but did not name him as the next leader there.</p>
          <Cites cites={[madelung("pp. 1–2"), madelung("p. 18"), madelung("p. 141"), madelung("p. 253"), wiki("Eid al-Ghadir"), wiki("Succession to Muhammad")]} sources={sources} />
        </div>
        <div className="grid max-w-5xl gap-x-10 gap-y-10 md:grid-cols-2">
          {LEADERS.map((l, i) => (
            <div key={l.title} className="space-y-4">
              <div className={`space-y-2 border-t-2 ${INK} pt-3`}>
                <h3 className="font-display text-xl font-semibold">{l.title}</h3>
                <p className="text-sm text-foreground/75">{l.share}</p>
                <p className="leading-relaxed">{l.text}</p>
                <p className="leading-relaxed"><strong className="font-semibold">Their order:</strong> {l.order.map(([name, id], k) => <span key={id}>{k > 0 && ", then "}<a href={`#${id}`} className={LINK}>{name}</a></span>)}.</p>
                <Cites cites={l.cites} sources={sources} />
              </div>
              <Line {...shared} list={group(i === 0 ? "sunni" : "shia")} />
            </div>
          ))}
        </div>
        <p><Link href="/branches#shia" className={LINK}>See how these two divided further</Link>, on the chart of branches.</p>
      </section>

      <section aria-labelledby="words" className="max-w-3xl space-y-5">
        <div className="max-w-2xl space-y-2">
          <h2 id="words" className={H2}>How his words were passed on</h2>
          <p className="leading-relaxed">A report of what Muhammad said or did is called a hadith. Each one comes with a list of names: I heard it from this person, who heard it from that person, back to a companion. Muslim scholars judge a report by asking whether each person on the list was honest and could have met the next. Here is one well-known list.</p>
          <p className="leading-relaxed">Many modern historians doubt that the lists always go back to Muhammad himself. One scholar thought that Muslims learned the custom from Jews, who had <Link href="/rabbis" className={LINK}>a chain of rabbis</Link>.</p>
          <Cites cites={[wiki("Isnad")]} sources={sources} />
        </div>
        <Line {...shared} list={group("words")} />
      </section>
    </TeachersPage>
  );
}
