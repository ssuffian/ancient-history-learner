import type { Metadata } from "next";
import { TorahPage } from "@/components/torah/TorahPage";
import { WhenWhereView } from "@/components/torah/WhenWhere";
import { one, torahPageData, type Query } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "When & where", description: "Where each story happens, who was alive, and what else was going on." };

/** Dynamic for the same reason as the family tree: see src/app/tree/page.tsx. */
export default async function WhenWherePage({ searchParams }: { searchParams: Promise<Query> }) {
  const { torah, sources } = await torahPageData();
  const data = { stories: torah.stories, people: torah.people, places: torah.places, sources };
  return (
    <TorahPage
      title="When & where"
      intro="The Torah counts its own years. History counts differently, and often cannot say. This page keeps the two apart."
    >
      <WhenWhereView data={data} storyId={one((await searchParams).story)} />
    </TorahPage>
  );
}
