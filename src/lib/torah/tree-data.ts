import type { TreeData } from "@/components/torah/FamilyTree";
import { torahPageData } from "./page-data";

/** The people of the tree, with the stories and full pages that go with them. */
export async function treeData(): Promise<TreeData> {
  const { torah, kb, sources } = await torahPageData();
  const { people, names } = torah;
  const stories: TreeData["stories"] = {};
  for (const s of torah.stories)
    if (s.status === "ready") for (const w of s.who) if (w.person) (stories[w.person] ??= []).push({ id: s.id, title: s.title });
  for (const { story } of kb.stories.values())
    if (!torah.stories.some((s) => s.id === story.id))
      for (const c of story.cast) if (people.some((p) => p.id === c.entity)) (stories[c.entity] ??= []).push({ id: story.id, title: story.title });
  return { people, names, stories, sources, pages: people.filter((p) => kb.entities.get(p.id)?.entity.type === "person").map((p) => p.id) };
}
