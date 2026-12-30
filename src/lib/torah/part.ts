import type { StoryPart, Torah } from "./schema";

/** One part of a story, for a "Read more": its address and its name. Undefined when the story does not have it. */
export function partOf(stories: Torah["stories"], { story, scene, debate }: StoryPart): { href: string; name: string } | undefined {
  const s = stories.find((x) => x.id === story);
  if (s?.status !== "ready") return undefined;
  const at = (id: string, name: string) => ({ href: `/stories/${story}#${id}`, name });
  if (scene) {
    const i = s.scenes.findIndex((x) => x.title === scene);
    return i < 0 ? undefined : at(`step-${i + 1}`, scene);
  }
  if (debate) {
    const i = s.debates.findIndex((x) => x.question === debate);
    return i < 0 ? undefined : at(debateId(i), debate);
  }
  return s.family && at("gods", "a picture of the gods");
}

export const debateId = (i: number) => `debate-${i + 1}`;
