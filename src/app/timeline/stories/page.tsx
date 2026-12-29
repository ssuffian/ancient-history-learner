import type { Metadata } from "next";
import { StoryTimes } from "@/components/torah/StoryTimes";
import { TorahPage } from "@/components/torah/TorahPage";
import { torahPageData } from "@/lib/torah/page-data";
import { storyTimes } from "@/lib/torah/story-times";

export const metadata: Metadata = { title: "Story timeline", description: "Every story: when it is set, when it was written, and what people still do because of it." };

export default async function StoryTimelinePage() {
  const { torah, kb, sources } = await torahPageData();
  return (
    <TorahPage title="Story timeline" intro="When each story takes place, and when it was probably written. The two can be more than a thousand years apart." tab="/timeline/stories" filter={false}>
      <StoryTimes groups={storyTimes(torah, kb)} sources={sources} />
    </TorahPage>
  );
}
