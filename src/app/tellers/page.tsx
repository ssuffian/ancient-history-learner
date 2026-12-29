import type { Metadata } from "next";
import Link from "next/link";
import { Cites } from "@/components/torah/Cites";
import { TorahPage } from "@/components/torah/TorahPage";
import { VoiceMark } from "@/components/torah/VoiceMark";
import { Words } from "@/components/torah/Words";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "The six voices", description: "The six kinds of sources that tell these stories: what they are, when they were written, and what they care about." };

export default async function TellersPage() {
  const { torah, sources } = await torahPageData();
  return (
    <TorahPage title="The six voices" intro="Every story here is told by more than one kind of source. We sort them into six, and call them voices. The buttons under “Who’s telling it?” let you hear one at a time." tab="/tellers" filter={false}>
      <ul className="space-y-12">
        {torah.tellers.map((t) => (
          <li key={t.voice} className="grid gap-x-10 gap-y-4 border-t border-[var(--limestone-line)] pt-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
            <h2><VoiceMark voice={t.voice} className="font-display text-xl font-semibold" /></h2>
            <dl className="max-w-2xl space-y-3 leading-relaxed">
              {([["What they are", t.texts], ["When", t.when], ["What they care about", t.cares], ["Keep in mind", t.watch]] as const).map(([k, v]) => (
                <div key={k} className="sm:grid sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4"><dt className="font-semibold">{k}</dt><dd><Words text={v} /></dd></div>
              ))}
              <Cites cites={t.cites} sources={sources} />
            </dl>
          </li>
        ))}
      </ul>
      <p>Every work this site cites is listed in <Link href="/sources" className="text-lapis underline underline-offset-2">Sources</Link>.</p>
    </TorahPage>
  );
}
