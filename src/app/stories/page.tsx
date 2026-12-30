import type { Metadata } from "next";
import { StoryPath } from "@/components/torah/StoryPath";
import { TorahPage } from "@/components/torah/TorahPage";
import { storyLine } from "@/lib/torah/line";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "Stories", description: "The Torah in fourteen stories, then the stories that Jews, Christians and Muslims tell of later times, in order." };

export default async function StoriesIndexPage() {
  const { torah, kb } = await torahPageData();
  return (
    <TorahPage title="Stories" intro="One long story, in order: the Torah in fourteen parts, then Joshua, the kings, the exile, and on to the fall of the Second Temple in 70 CE. After that come stories that Jews, Christians and Muslims tell of later times." filter={false}>
      <StoryPath groups={storyLine(torah, kb)} />
    </TorahPage>
  );
}
