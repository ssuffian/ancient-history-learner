import type { Metadata } from "next";
import { WhenWhereFor } from "@/components/torah/WhenWhereFor";
import { torahPageData } from "@/lib/torah/page-data";

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;

/** Stories and periods share this address, so no two may share an id; tests/static-site.test.ts checks. */
export async function generateStaticParams() {
  const { torah, kb } = await torahPageData();
  return [...torah.stories.filter((s) => s.status === "ready").map((s) => s.id), ...kb.eras.keys()].map((id) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const { torah, kb } = await torahPageData();
  const period = kb.eras.get(id)?.era.title;
  const story = torah.stories.find((s) => s.id === id)?.title;
  return period ? { title: period } : story ? { title: `${story}: where and when` } : {};
}

export default async function WhenWhereIdPage({ params }: Props) {
  return <WhenWhereFor id={(await params).id} />;
}
