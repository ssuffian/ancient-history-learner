import type { Metadata } from "next";
import { TreeView } from "@/components/torah/FamilyTree";
import { treeData } from "@/lib/torah/tree-data";

export const metadata: Metadata = { title: "Family tree", description: "Adam to Moses to King David, and how they are related." };

export default async function TreePage() {
  return <TreeView data={await treeData()} />;
}
