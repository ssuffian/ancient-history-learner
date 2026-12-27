import type { Metadata } from "next";
import { Suspense } from "react";
import { TorahPage } from "@/components/torah/TorahPage";
import { WhenWhereFromUrl, WhenWhereView } from "@/components/torah/WhenWhere";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = { title: "When & where", description: "Where each story happens, who was alive, and what else was going on." };

export default async function WhenWherePage() {
  const { torah, sources } = await torahPageData();
  const data = { stories: torah.stories, people: torah.people, places: torah.places, sources };
  return (
    <TorahPage
      title="When & where"
      intro="The Torah counts its own years. History counts differently, and often cannot say. This page keeps the two apart."
    >
      <Suspense fallback={<WhenWhereView data={data} />}><WhenWhereFromUrl data={data} /></Suspense>
    </TorahPage>
  );
}
