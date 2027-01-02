import type { Metadata } from "next";
import Link from "next/link";
import { Cites } from "@/components/torah/Cites";
import { TorahPage } from "@/components/torah/TorahPage";
import { VoiceMark } from "@/components/torah/VoiceMark";
import { Words } from "@/components/torah/Words";
import { torahPageData } from "@/lib/torah/page-data";
import type { Voice } from "@/lib/torah/schema";

export const metadata: Metadata = { title: "Who tells the stories", description: "The groups we sort the tellers into, the writings in each group, when they were written, and what they care about." };

const link = "text-lapis underline underline-offset-2";
const MORE: Partial<Record<Voice, { label: string; href: string }>> = {
  torah: { label: "Who wrote the Torah?", href: "/authors" },
  neighbors: { label: "Who the neighbors were", href: "/neighbors" },
};

export default async function TellersPage() {
  const { torah, sources } = await torahPageData();
  const names = (voice: Voice) => (torah.writings ?? []).filter((w) => w.voice === voice);
  return (
    <TorahPage title="Who tells the stories" intro="A great many people have told these stories, and they often disagree. We sort them into groups, so that you can follow one at a time with the buttons under “Who’s telling it?” Each group holds many writers." tab="/tellers" filter={false}>
      <ul className="space-y-12">
        {torah.tellers.map((t) => (
          <li key={t.voice} className="grid gap-x-10 gap-y-4 border-t border-[var(--limestone-line)] pt-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
            <h2><VoiceMark voice={t.voice} className="font-display text-xl font-semibold" /></h2>
            <dl className="max-w-2xl space-y-3 leading-relaxed">
              {([["What they are", t.texts], ["When", t.when], ["What they care about", t.cares], ["Keep in mind", t.watch]] as const).map(([k, v]) => (
                <div key={k} className="sm:grid sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4"><dt className="font-semibold">{k}</dt><dd><Words text={v} /></dd></div>
              ))}
              {names(t.voice).length > 0 && (
                <div className="sm:grid sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                  <dt className="font-semibold">Writings we use most</dt>
                  <dd><ul className="space-y-1">{names(t.voice).map((w) => <li key={w.id}>{w.id === "josephus" ? <Link href="/josephus" className={link}>{w.name}</Link> : w.name} <span className="text-foreground/70">({w.when.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())})</span></li>)}</ul></dd>
                </div>
              )}
              {MORE[t.voice] && <div><dt className="sr-only">More</dt><dd><Link href={MORE[t.voice]!.href} className={link}>{MORE[t.voice]!.label}</Link></dd></div>}
              <Cites cites={t.cites} sources={sources} />
            </dl>
          </li>
        ))}
      </ul>
      <section aria-labelledby="fit" className="max-w-2xl space-y-3 leading-relaxed">
        <h2 id="fit" className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">Why these groups?</h2>
        <p>The groups are our choice, to keep the pages easy to follow. They are not the only way to sort the tellers, and some writers fit badly. Josephus, for example, was a Jew who wrote for Romans. We put him with Jewish tradition, but the rabbis did not use his books. <Link href="/josephus" className={link}>Read more about Josephus</Link>.</p>
        <p>Some tellers have no group here. The Samaritans, a people closely related to the Jews, have their own copy of the Torah and their own traditions about it. We mention them where they come up.</p>
      </section>
      <p>Every work this site cites is listed in <Link href="/sources" className={link}>Sources</Link>.</p>
    </TorahPage>
  );
}
