import type { KnowledgeBase } from "../content";
import { storyTimes } from "./story-times";
import type { Cite } from "./cite";
import { FAITHS, type Faith } from "./voices";
import type { ReadyStory, Torah, Voice, Writing } from "./schema";

const isFaith = (v: Voice): v is Faith => FAITHS.some((f) => f.id === v);

/** What one writer says about one story. */
export interface Telling { title: string; when: string; from: number; voice: Faith; text?: string; cites: Cite[]; /** Ids in writings.yaml. None: it is one of the others. */ writings: string[] }
export interface ToldStory { id: string; title: string; setLabel: string; wroteLabel: string; tellings: Telling[] }
export interface ToldGroup { id: string; label: string; stories: ToldStory[] }

/** Every Jewish, Christian and Muslim writing that a full story quotes, oldest first. */
export function tellings(story: ReadyStory, writings: Writing[]): Telling[] {
  return story.cast.flatMap((m) => {
    const { voice } = m;
    if (!isFaith(voice)) return [];
    return m.entries.map(({ title, when, from, text, cites }) => ({
      title, when, from, voice, text, cites,
      writings: writings.filter((w) => cites.some((c) => w.sources.includes(c.sourceId))).map((w) => w.id),
    }));
  }).sort((a, b) => a.from - b.from);
}

/** The full stories by period, with who tells each one. The cards have only their own book so far, so they are counted and not listed. */
export function toldStories(torah: Torah, kb: KnowledgeBase): { groups: ToldGroup[]; cards: number } {
  const full = new Map(torah.stories.filter((s): s is ReadyStory => s.status === "ready").map((s) => [s.id, s]));
  const all = storyTimes(torah, kb);
  const groups = all.map((g) => ({
    id: g.id, label: g.label,
    stories: g.stories.flatMap(({ id, title, setLabel, wroteLabel }) => {
      const s = full.get(id);
      return s ? [{ id, title, setLabel, wroteLabel, tellings: tellings(s, torah.writings ?? []) }] : [];
    }),
  })).filter((g) => g.stories.length > 0);
  return { groups, cards: all.flatMap((g) => g.stories).length - groups.flatMap((g) => g.stories).length };
}
