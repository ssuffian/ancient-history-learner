import type { Metadata } from "next";
import Link from "next/link";
import { FollowerTree } from "@/components/torah/FollowerTree";
import { OpenFromHash } from "@/components/torah/OpenFromHash";
import { TorahPage } from "@/components/torah/TorahPage";
import { searchLink } from "@/lib/find/build";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "The followers of Jesus", description: "How the teaching of Jesus passed from person to person, from Peter and Paul to the popes." };
const LINK = "text-lapis underline underline-offset-2";

export default async function FollowersPage() {
  const { torah, sources } = await torahPageData();
  const people = torah.followers ?? [];
  const links = Object.fromEntries(people.map((p) => [p.id, [
    ...p.see.map((s) => ({ label: s, href: searchLink(s) })),
    ...p.holidays.map((id) => ({ label: torah.holidays.find((h) => h.id === id)!.name, href: `/holidays/${id}` })),
  ]]));
  return (
    <TorahPage title="The followers of Jesus" intro="Jesus left no writings. What he taught passed from person to person, and this tree shows who was linked to whom. It is not a family tree." filter={false}>
      <OpenFromHash />
      <div className="max-w-2xl space-y-3 leading-relaxed">
        <p>The words above each name say what links that person to the one before. Tap a name to read more.</p>
        <ul aria-label="Key" className="space-y-2 text-sm">
          <li className="flex items-center gap-3"><span aria-hidden className="w-9 shrink-0 border-t-2 border-[var(--voice-christian)]" />The New Testament, the Christian part of the Bible, tells of this link.</li>
          <li className="flex items-center gap-3"><span aria-hidden className="w-9 shrink-0 border-t-2 border-dashed border-[var(--voice-christian)]" />Not in the Bible: later writers or churches tell of this link.</li>
        </ul>
      </div>
      <FollowerTree people={people} links={links} sources={sources} />
      <p className="max-w-2xl leading-relaxed">For the family that the Gospels give Jesus, back to King David, see <Link href="/timeline#jesus" className={LINK}>Jesus on the timeline</Link>.</p>
    </TorahPage>
  );
}
