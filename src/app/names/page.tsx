import type { Metadata } from "next";
import Link from "next/link";
import { Words } from "@/components/torah/Words";
import { Cites } from "@/components/torah/Cites";
import { TorahPage } from "@/components/torah/TorahPage";
import { VoiceGroup, VoiceNote } from "@/components/torah/VoiceGroup";
import { VoiceMark } from "@/components/torah/VoiceMark";
import { SaveButton } from "@/components/study/SaveButton";
import { citeNames } from "@/lib/torah/cite";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "Names", description: "What the names in the Torah mean, and who gets a new one." };

const GROUPS = [
  { id: "explained", title: "Names the Torah explains", text: "Parents name children for what they feel or hope. The meanings are often puns, not dictionary entries." },
  { id: "renamed", title: "People who get a new name", text: "A new name marks a turning point." },
  { id: "places", title: "Places named for what happened there", text: "The map remembers the stories." },
] as const;

export default async function NamesPage() {
  const { torah, sources } = await torahPageData();
  return (
    <TorahPage title="Names" intro="Learn what a name means and you often have the story." tab="/names">
      <VoiceNote has={torah.names.flatMap((n) => [...n.forms.map((f) => f.voice), ...(n.scholars ? ["scholars" as const] : [])])} />
      {GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={g.id} className="space-y-6">
          <div className="space-y-1">
            <h2 id={g.id} className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">{g.title}</h2>
            <p className="text-foreground/75">{g.text}</p>
          </div>
          <ul className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
            {torah.names.filter((n) => n.group === g.id).map((n) => (
              <li key={n.id} id={n.id} className="grid gap-x-10 gap-y-3 py-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
                <div>
                  <p lang="he" dir="rtl" className="text-left font-serif text-4xl leading-tight">{n.hebrew}</p>
                  <h3 className="mt-1 font-display text-xl font-semibold">
                    {n.person ? <Link href={`/tree/${n.person}`} className="text-lapis hover:underline">{n.name}</Link> : n.name}
                  </h3>
                  <p className="text-sm text-foreground/70">{n.say}</p>
                  <SaveButton className="-ml-2" item={{ href: `#${n.id}`, kind: "Name", title: n.name, text: n.torah.text, sources: citeNames(n.torah.cites, sources) }} />
                  {n.former && <p className="text-sm text-foreground/70">Before: {n.former}</p>}
                </div>
                <div className="max-w-2xl space-y-4">
                  <div className="space-y-1.5">
                    <p className="font-prose text-lg leading-relaxed"><Words text={n.torah.text} /></p>
                    <Cites cites={n.torah.cites} sources={sources} />
                  </div>
                  {(n.scholars || n.forms.length > 0) && (
                    <VoiceGroup
                      entries={[
                        ...n.forms.map((f) => ({ voice: f.voice, from: f.from, title: f.form, text: f.text, cites: f.cites })),
                        ...(n.scholars ? [{ voice: "scholars" as const, from: undefined, title: "", text: n.scholars.text, cites: n.scholars.cites }] : []),
                      ].map((x) => ({
                        key: x.voice, voice: x.voice,
                        node: (
                          <div className="space-y-1">
                            <VoiceMark voice={x.voice} from={x.from} />
                            <p className="leading-relaxed text-foreground/85">{x.title && <strong className="font-semibold text-foreground">{x.title}. </strong>}<Words text={x.text} /></p>
                            <Cites cites={x.cites} sources={sources} />
                          </div>
                        ),
                      }))}
                      quiet
                    />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </TorahPage>
  );
}
