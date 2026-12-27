import { z } from "zod";
import { parseCite } from "./cite";

/** Who is telling it. The order is the order of the filter. */
export const VOICES = ["torah", "jewish", "christian", "islamic", "neighbors", "scholars"] as const;
export type Voice = (typeof VOICES)[number];
const VoiceEnum = z.enum(VOICES);

/** Written as "source" or "source|passage" in YAML. */
const Cites = z.array(z.string().transform(parseCite)).default([]);
const Sourced = z.object({ text: z.string(), cites: Cites });

export const TorahPerson = z.object({
  id: z.string(),
  name: z.string(),
  /** Used in sentences when `name` carries a second name or a label. */
  short: z.string().optional(),
  gender: z.enum(["m", "f"]),
  father: z.string().optional(),
  mother: z.string().optional(),
  partners: z.array(z.string()).default([]),
  /** Siblings the text says share only one parent, when the other parent is not named. */
  halfOf: z.array(z.string()).default([]),
  /** Years from Adam, by the Hebrew text's ages. */
  born: z.number().int().optional(),
  span: z.number().int().optional(),
  /** `stated`: added up from ages the text gives. `tradition`: needs a rabbinic reading. */
  basis: z.enum(["stated", "tradition"]).optional(),
  note: z.string().optional(),
  tribe: z.boolean().optional(),
  cites: Cites,
});
export type TorahPerson = z.infer<typeof TorahPerson>;

export const TorahPlace = z.object({
  id: z.string(),
  name: z.string(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  voice: VoiceEnum.default("torah"),
  note: z.string(),
  /** Present when nobody is sure where it was. */
  candidates: z.array(z.object({ name: z.string(), lat: z.number(), lng: z.number(), note: z.string() })).default([]),
  cites: Cites,
});
export type TorahPlace = z.infer<typeof TorahPlace>;

export const GROUPS = ["beginnings", "family", "egypt", "wilderness"] as const;
const storyBase = {
  id: z.string(),
  title: z.string(),
  order: z.number().int(),
  group: z.enum(GROUPS),
  reference: z.string(),
  line: z.string(),
};
export const ComingStory = z.object({ ...storyBase, status: z.literal("coming") });
export const ReadyStory = z.object({
  ...storyBase,
  status: z.literal("ready"),
  who: z.array(z.object({ person: z.string().optional(), name: z.string(), role: z.string() })).min(1),
  places: z.array(z.string()).min(1),
  torahTime: z.object({
    label: z.string(),
    year: z.number().int().optional(),
    basis: z.enum(["stated", "tradition"]),
    text: z.string(),
    cites: Cites,
  }),
  history: z.object({
    status: z.enum(["none", "setting", "debated"]),
    label: z.string(),
    text: z.string(),
    cites: Cites,
    windows: z.array(z.object({ label: z.string(), text: z.string(), cites: Cites })).default([]),
  }),
  meanwhile: z.array(z.object({ who: z.string(), text: z.string(), cites: Cites })).default([]),
  scenes: z.array(z.object({ title: z.string(), text: z.string(), place: z.string().optional(), cites: Cites })).min(3).max(6),
  retellings: z.array(z.object({
    voice: VoiceEnum.exclude(["torah"]),
    title: z.string(),
    same: z.string(),
    different: z.string(),
    cites: Cites,
  })),
  remember: z.array(z.string()).length(3),
  check: z.array(z.object({ q: z.string(), a: z.string() })).length(3),
  next: z.string(),
  /** Id of an existing long essay in content/stories. */
  essay: z.string().optional(),
});
export const TorahStory = z.discriminatedUnion("status", [ComingStory, ReadyStory]);
export type ReadyStory = z.infer<typeof ReadyStory>;
export type TorahStory = z.infer<typeof TorahStory>;

/** One period after Moses: which stories belong to it, in reading order. */
export const LaterPeriod = z.object({
  period: z.string(),
  stories: z.array(z.string()),
  places: z.array(z.string()).default([]),
});
export type LaterPeriod = z.infer<typeof LaterPeriod>;

export const TorahName = z.object({
  id: z.string(),
  name: z.string(),
  person: z.string().optional(),
  group: z.enum(["explained", "renamed", "places"]),
  hebrew: z.string(),
  say: z.string(),
  former: z.string().optional(),
  torah: Sourced,
  scholars: Sourced.optional(),
  forms: z.array(z.object({ voice: VoiceEnum.exclude(["torah"]), form: z.string(), text: z.string(), cites: Cites })).default([]),
});
export type TorahName = z.infer<typeof TorahName>;

export const Neighbor = z.object({
  id: z.string(),
  name: z.string(),
  where: z.string(),
  line: z.string(),
  ancestor: z.string().optional(),
  stories: z.array(z.string()).default([]),
  entity: z.string().optional(),
  says: z.array(z.object({ voice: VoiceEnum, title: z.string(), text: z.string(), cites: Cites })).min(1),
});
export type Neighbor = z.infer<typeof Neighbor>;

export const SETTLED = ["widely agreed", "debated", "cannot be known", "a matter of faith"] as const;
export const Question = z.object({
  id: z.string(),
  question: z.string(),
  short: z.string(),
  settled: z.enum(SETTLED),
  stories: z.array(z.string()).default([]),
  essay: z.string().optional(),
  positions: z.array(z.object({ voice: VoiceEnum, title: z.string(), text: z.string(), cites: Cites })).min(2),
});
export type Question = z.infer<typeof Question>;

export const Teller = z.object({
  voice: VoiceEnum,
  texts: z.string(),
  when: z.string(),
  cares: z.string(),
  watch: z.string(),
  cites: Cites,
});
export type Teller = z.infer<typeof Teller>;

export interface Torah {
  stories: TorahStory[];
  /** What came after: Joshua to 70 CE. */
  later: LaterPeriod[];
  people: TorahPerson[];
  names: TorahName[];
  neighbors: Neighbor[];
  questions: Question[];
  tellers: Teller[];
  places: TorahPlace[];
}
