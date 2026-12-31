import type { Metadata } from "next";
import { RabbiChain } from "@/components/torah/RabbiChain";
import { TeachersPage } from "@/components/torah/TeachersPage";
import { followerLinks } from "@/lib/torah/follower-links";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "The chain of the rabbis", description: "How the rabbis say their teaching came down from Moses, through Hillel and Akiva, to the Talmud and today." };

export default async function RabbisPage() {
  const { torah, sources } = await torahPageData();
  const people = torah.rabbis ?? [];
  return (
    <TeachersPage on="/rabbis" title="The chain of the rabbis" intro="Rabbis are the teachers of Jewish law and life. They say that their teaching goes back to Moses, from teacher to student. This is that chain.">
      <div className="max-w-2xl space-y-3 leading-relaxed">
        <p>The words above each name say what links that person to the one before. Tap a name to read more.</p>
        <ul aria-label="Key" className="space-y-2 text-sm">
          <li className="flex items-center gap-3"><span aria-hidden className="ml-4 h-7 w-5 shrink-0 border-l-2 border-[var(--voice-jewish)]" />The Hebrew Bible or the rabbis’ writings name both the teacher and the student.</li>
          <li className="flex items-center gap-3"><span aria-hidden className="ml-4 h-7 w-5 shrink-0 border-l-2 border-dashed border-[var(--voice-jewish)]" />A jump in the chain: it passes over many years, or people with no names.</li>
        </ul>
      </div>
      <RabbiChain people={people} links={followerLinks(torah, people)} sources={sources} />
    </TeachersPage>
  );
}
