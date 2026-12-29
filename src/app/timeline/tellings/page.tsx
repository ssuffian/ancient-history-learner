import type { Metadata } from "next";
import Link from "next/link";
import { TimelineTabs } from "@/components/torah/TimelineTabs";
import { TorahPage } from "@/components/torah/TorahPage";
import { WhoTellsIt } from "@/components/torah/WhoTellsIt";
import { torahPageData } from "@/lib/torah/page-data";
import { toldStories } from "@/lib/torah/tellings";

export const metadata: Metadata = { title: "Who tells it", description: "Which Jewish, Christian and Muslim writings tell each story of the Bible, and what each one says." };

const link = "text-lapis underline underline-offset-2";

export default async function TellingsPage() {
  const { torah, kb, sources } = await torahPageData();
  const { groups, cards } = toldStories(torah, kb);
  return (
    <TorahPage title="Who tells it" intro="For two thousand years people have told the stories of the Bible again, and changed them. See which writings tell each story, and what each one says." filter={false}>
      <TimelineTabs on="tellings" />
      <WhoTellsIt groups={groups} writings={torah.writings!} sources={sources} />
      <section aria-labelledby="what" className="max-w-2xl space-y-4 border-t border-[var(--limestone-line)] pt-8 leading-relaxed text-foreground/85">
        <h2 id="what" className="font-display text-2xl font-semibold tracking-tight text-foreground">What is not in the table</h2>
        <p><strong className="font-semibold text-foreground">The Bible itself.</strong> Most of these stories come from the Hebrew Bible. Jews and Christians both hold it as scripture, so it has no column and no color. “Jewish” here means what Jewish writers added later, and “Christian” means what Christian writers added.</p>
        <p><strong className="font-semibold text-foreground">Older and newer voices.</strong> Israel’s neighbors told some of these stories too, and modern scholars study them. You can find both on each story’s own page.</p>
        <p><strong className="font-semibold text-foreground">The shorter stories.</strong> The table has the {groups.flatMap((g) => g.stories).length} stories that we tell in full. We have {cards} more as short cards. For those we have not yet gathered who else tells them. They are all on the <Link href="/timeline/stories" className={link}>story timeline</Link>.</p>
      </section>
    </TorahPage>
  );
}
