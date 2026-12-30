import { HEBREW, NEW_TESTAMENT, type Cite } from "./cite";
import type { Voice } from "./schema";

/** The book a story is told in: "Exodus 1–15" is in Exodus. */
/** Is the story one of the Torah’s own? `later` is Joshua to 70 CE, and `after` is what came after 70 CE. */
export const inTorah = (story: { group: string }) => story.group !== "later" && story.group !== "after";
/** What a story’s own text is called: “Hebrew Bible” only where its first scene is told by a book of the Hebrew Bible. */
export const textOf = (story: { group: string; scenes?: { cites: Cite[] }[] }) =>
  inTorah(story) ? "Torah" : story.group === "later" && (!story.scenes || HEBREW[story.scenes[0].cites[0]?.sourceId]) ? "Hebrew Bible" : "main story";
/** The heading over the date that a story’s own texts give. */
export const ownCount = (story: Parameters<typeof textOf>[0]) => (textOf(story) === "main story" ? "By its first tellers’ count" : `By the ${textOf(story)}’s own count`);


export const bookOf = (story: { reference: string }) => story.reference.replace(/ [\d–:-]+$/, "");

/** Texts outside the Hebrew Bible that carry the main line of some later scenes. */
const OTHER_TEXTS: Record<string, { voice: Voice; from: string }> = {
  "1-maccabees": { voice: "jewish", from: "The First Book of Maccabees" },
  "josephus-antiquities": { voice: "jewish", from: "Josephus, a Jewish historian" },
  "josephus-wars": { voice: "jewish", from: "Josephus, a Jewish historian" },
  "talmud-bavli": { voice: "jewish", from: "The Talmud" },
  quran: { voice: "islamic", from: "The Qur’an" },
  "ibn-ishaq": { voice: "islamic", from: "Ibn Ishaq, who wrote the oldest full life of Muhammad" },
  bukhari: { voice: "islamic", from: "Al-Bukhari’s collection of reports about Muhammad" },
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
