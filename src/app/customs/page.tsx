import type { Metadata } from "next";
import Link from "next/link";
import { Simplified } from "@/components/torah/Simplified";
import { TorahPage } from "@/components/torah/TorahPage";
import { VoiceMark } from "@/components/torah/VoiceMark";
import { loadTorah } from "@/lib/torah/load";
import { FAITH_PEOPLE } from "@/lib/torah/voices";

export const metadata: Metadata = { title: "Rules and customs", description: "What Jews, Christians and Muslims do, side by side, and where the rules come from." };

export default async function CustomsPage() {
  const { customs = [] } = await loadTorah();
  return (
    <TorahPage title="Rules and customs" intro="What Jews, Christians and Muslims do, side by side. Each page also tells where the rules come from, and where people of the same religion disagree." filter={false}>
      <Simplified where="on each page" />
      <ul className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
        {customs.map((c) => (
          <li key={c.id} className="space-y-4 py-6">
            <h2 className="font-display text-2xl font-semibold leading-tight"><Link href={`/customs/${c.id}`} className="text-lapis hover:underline">{c.title}</Link></h2>
            <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-3">
              {FAITH_PEOPLE.map((f) => <div key={f.id}><dt><VoiceMark voice={f.id} from={f.label} /></dt><dd className="font-prose text-lg leading-relaxed">{c.lines[f.id]}</dd></div>)}
            </dl>
            <p><Link href={`/customs/${c.id}`} className="font-semibold text-lapis underline underline-offset-2">Compare them<span className="sr-only">: {c.title}</span> →</Link></p>
          </li>
        ))}
      </ul>
    </TorahPage>
  );
}
