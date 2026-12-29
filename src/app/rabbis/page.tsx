import type { Metadata } from "next";
import Link from "next/link";
import { OpenFromHash } from "@/components/torah/OpenFromHash";
import { RabbiChain } from "@/components/torah/RabbiChain";
import { TorahPage } from "@/components/torah/TorahPage";
import { followerLinks } from "@/lib/torah/follower-links";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "The chain of the rabbis", description: "How the rabbis say their teaching came down from Moses, through Hillel and Akiva, to the Talmud and today." };
const LINK = "text-lapis underline underline-offset-2";

export default async function RabbisPage() {
  const { torah, sources } = await torahPageData();
  const people = torah.rabbis ?? [];
  return (
    <TorahPage title="The chain of the rabbis" intro="Rabbis are the teachers of Jewish law and life. They say that their teaching goes back to Moses, from teacher to student. This is that chain. It is not a family tree." filter={false}>
      <OpenFromHash />
      <div className="max-w-2xl space-y-3 leading-relaxed">
        <p>The words above each name say what links that person to the one before. Tap a name to read more.</p>
        <ul aria-label="Key" className="space-y-2 text-sm">
          <li className="flex items-center gap-3"><span aria-hidden className="ml-4 h-7 w-5 shrink-0 border-l-2 border-[var(--voice-jewish)]" />The Bible or the rabbis’ writings name both the teacher and the student.</li>
          <li className="flex items-center gap-3"><span aria-hidden className="ml-4 h-7 w-5 shrink-0 border-l-2 border-dashed border-[var(--voice-jewish)]" />A jump in the chain: it passes over many years, or people with no names.</li>
        </ul>
      </div>
      <RabbiChain people={people} links={followerLinks(torah, people)} sources={sources} />
      <p className="max-w-2xl leading-relaxed">Christians and Muslims have chains of teachers too. See <Link href="/followers" className={LINK}>the followers of Jesus</Link> and <Link href="/companions" className={LINK}>Muhammad’s companions</Link>.</p>
    </TorahPage>
  );
}
