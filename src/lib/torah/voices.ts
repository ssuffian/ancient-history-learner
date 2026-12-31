import { VOICES, type Voice } from "./schema";

export type Filter = "all" | Voice;

export const VOICE_LABEL: Record<Voice, string> = {
  torah: "Torah",
  jewish: "Jewish tradition",
  christian: "Christian Bible",
  islamic: "Qur’an and Islam",
  neighbors: "Neighbors’ stories",
  scholars: "Scholars",
};

/** One view in plain text, with whose it is: "Scholars: Two stories in one. The text …" */
export const viewText = (v: { voice: Voice; from?: string; title: string; text: string }) => `${v.from ?? VOICE_LABEL[v.voice]}: ${v.title}${/[.?!”]$/.test(v.title) ? "" : "."} ${v.text}`;

export const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Everyone" },
  { id: "torah", label: "Torah alone" },
  ...VOICES.filter((v) => v !== "torah").map((v) => ({ id: v, label: VOICE_LABEL[v] })),
];

export const asFilter = (raw: string | null | undefined): Filter | undefined =>
  FILTERS.find((f) => f.id === raw)?.id;

/** The Torah is always shown; one chosen voice hides the others. */
export const shows = (filter: Filter, voice: Voice) => filter === "all" || voice === "torah" || voice === filter;

/** The three religions, as filters on the timelines. */
export type Faith = Extract<Voice, "jewish" | "christian" | "islamic">;
export const FAITHS: { id: Faith; label: string }[] = [{ id: "jewish", label: "Jewish" }, { id: "christian", label: "Christian" }, { id: "islamic", label: "Muslim" }];
/** The people of each religion, for pages about what they do. */
export const FAITH_PEOPLE: { id: Faith; label: string }[] = [{ id: "jewish", label: "Jews" }, { id: "christian", label: "Christians" }, { id: "islamic", label: "Muslims" }];
