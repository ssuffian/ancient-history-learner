import type { Metadata } from "next";
import { TreeView } from "@/components/torah/FamilyTree";
import { loadTorah } from "@/lib/torah/load";
import { treeData } from "@/lib/torah/tree-data";

type Props = { params: Promise<{ person: string }> };
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await loadTorah()).people.map((p) => ({ person: p.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { person } = await params;
  const p = (await loadTorah()).people.find((x) => x.id === person);
  return p ? { title: `${p.name} in the family tree`, description: p.note ?? `Who ${p.name} was related to in the Bible: parents, children and other family.` } : {};
}

export default async function TreePersonPage({ params }: Props) {
  return <TreeView data={await treeData()} personId={(await params).person} />;
}
