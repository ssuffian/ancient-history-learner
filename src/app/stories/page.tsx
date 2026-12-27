import type { Metadata } from "next";
import Link from "next/link";
import { StoryPath } from "@/components/torah/StoryPath";
import { TorahPage } from "@/components/torah/TorahPage";
import { loadTorah } from "@/lib/torah/load";

export const metadata: Metadata = { title: "Stories", description: "The Torah in fourteen stories, in order." };

export default async function StoriesIndexPage() {
  const { stories } = await loadTorah();
  return (
    <TorahPage title="Stories" intro="The Torah in fourteen stories, in order. Each one leads to the next." filter={false}>
      <StoryPath stories={stories} />
      <p>What happens next, from Joshua to Rome, is in <Link href="/after" className="text-lapis underline underline-offset-2">After the Torah</Link>.</p>
    </TorahPage>
  );
}
