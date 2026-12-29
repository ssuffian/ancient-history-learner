import { NEW_TESTAMENT, type Cite } from "./cite";
import type { Voice } from "./schema";

/** The book a story is told in: "Exodus 1–15" is in Exodus. */
/** What a story’s own text is called: the Torah, or for later stories the Bible. */
export const textOf = (story: { group: string }) => (story.group === "later" ? "Bible" : "Torah");

export const bookOf = (story: { reference: string }) => story.reference.replace(/ [\d–:-]+$/, "");

/** Texts outside the Hebrew Bible that carry the main line of some later scenes. */
const OTHER_TEXTS: Record<string, { voice: Voice; from: string }> = {
  "1-maccabees": { voice: "jewish", from: "The First Book of Maccabees" },
  "josephus-antiquities": { voice: "jewish", from: "Josephus, a Jewish historian" },
  "josephus-wars": { voice: "jewish", from: "Josephus, a Jewish historian" },
  "talmud-bavli": { voice: "jewish", from: "The Talmud" },
  "ugaritic-texts": { voice: "neighbors", from: "Clay tablets from Ugarit" },
  "kuntillet-ajrud": { voice: "scholars", from: "Writing found in the desert" },
};

/** Who tells the main text of a scene. Its first citation decides. */
export function sceneText(story: { group: string }, cites: Cite[]): { voice: Voice; from: string } {
  const id = cites[0]?.sourceId;
  if (id && OTHER_TEXTS[id]) return OTHER_TEXTS[id];
  if (id && NEW_TESTAMENT[id]) return { voice: "christian", from: "The New Testament" };
  return { voice: "torah", from: `The ${textOf(story)}` };
}
