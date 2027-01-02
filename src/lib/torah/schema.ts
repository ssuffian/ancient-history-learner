import { z } from "zod";
import { parseCite } from "./cite";

/** Who is telling it. The order is the order of the filter. */
export const VOICES = ["torah", "jewish", "christian", "islamic", "neighbors", "scholars"] as const;
export type Voice = (typeof VOICES)[number];
const VoiceEnum = z.enum(VOICES);

/** Written as "source" or "source|passage" in YAML. */
const Cites = z.array(z.string().transform(parseCite)).default([]);
/** Which neighbor, for the voice "neighbors". */
const From = z.string().optional();
const Sourced = z.object({ text: z.string(), cites: Cites });

/** A part of a story to read more in: one scene or one debate by its title, or without either its picture of the gods. */
export const StoryPart = z.object({ story: z.string(), scene: z.string().optional(), debate: z.string().optional() });
export type StoryPart = z.infer<typeof StoryPart>;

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

/** What one teller adds at one step of a story, and where it happens if they say. */
const Account = z.object({
  /** The member of the story's cast who tells it, and the ancient works it comes from. */
  teller: z.string().optional(), works: z.array(z.string()).default([]),
  /** Set when this is something scholars work out, not a text anyone has: says what kind. */
  theory: z.string().optional(),
  voice: VoiceEnum.exclude(["torah"]), title: z.string(), text: z.string(), place: z.string().optional(), cites: Cites,
  /** One short paragraph, always shown: what this telling changes. */
  matters: z.string().optional(),
  /** Opened in a window: only what the card does not already say. `about` names it on the button. */
  more: z.object({ about: z.string(), genesis: z.string().optional(), telling: z.array(z.string()).min(1), cites: Cites }).optional(),
});
export type Account = z.infer<typeof Account>;

/** Two accounts woven into one text. Each part says which account its verses belong to. */
const Strands = z.object({
  intro: z.array(z.string()).min(1),
  accounts: z.array(z.object({ id: z.string(), name: z.string(), known: z.string(), note: z.string() })).length(2),
  rows: z.array(z.object({ label: z.string(), cells: z.array(Sourced).length(2) })).min(1),
  caution: Sourced,
  /** Which chapters to read, as citations. */
  text: z.array(z.string().transform(parseCite)).min(1),
  /** What the window with the full text says: its title, which verses it shows, and whose division it is. */
  reader: z.object({ title: z.string(), words: z.string(), follows: z.string() }),
  /** `from` and `to` cut a verse that is shared: they are its first or last words. */
  parts: z.array(z.object({ in: z.string(), verses: z.string(), from: z.string().optional(), to: z.string().optional() })).min(2),
});
export type Strands = z.infer<typeof Strands>;

/** One mark on a story's timeline. `text` is left out when the row it opens under already says it. */
const dated = {
  title: z.string(), from: z.number().int(), to: z.number().int(), when: z.string(),
  /** The dates are a best guess. */
  guess: z.boolean().default(false),
  works: z.array(z.string()).default([]), text: z.string().optional(), cites: Cites,
};
const inOrder = [(x: { from: number; to: number }) => x.from <= x.to, "ends before it starts"] as const;
const Dated = z.object(dated).refine(...inOrder);
/** The same, for a row that several voices share. */
const VoicedDated = z.object({ ...dated, voice: VoiceEnum }).refine(...inOrder);
export type Dated = z.infer<typeof Dated>;

export const GROUPS = ["beginnings", "family", "egypt", "wilderness", "later", "after"] as const;
const storyBase = {
  id: z.string(),
  title: z.string(),
  order: z.number().int(),
  group: z.enum(GROUPS),
  reference: z.string(),
  line: z.string(),
};
export const ComingStory = z.object({ ...storyBase, status: z.literal("coming") });
const GODS = ["el", "asherah", "baal", "anat", "yam", "mot"] as const;
/** The gods of Ugarit as a family, and what the Bible does with each. The picture has a fixed place for each of the six. */
export const GodsFamily = z.object({
  title: z.string(), intro: z.string(), note: z.string(), cites: Cites,
  /** The picture in words, for people who cannot see it. */
  alt: z.string(),
  gods: z.array(z.object({
    id: z.enum(GODS), name: z.string(), job: z.string(), role: z.string(),
    /** A few words on the line that leads from this god, cut into short lines. */
    mark: z.array(z.string().max(16)).min(1).max(3), text: z.string(), bible: z.string(), cites: Cites,
  })).refine((g) => g.map((x) => x.id).join() === GODS.join(), "all six gods, in order"),
});
export type GodsFamily = z.infer<typeof GodsFamily>;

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
  /** When, and in what setting, the story was written down. The dated steps are `timeline.written`. */
  written: z.object({
    label: z.string(), short: z.string(),
    settings: z.array(z.object({ voice: VoiceEnum, title: z.string(), text: z.string(), cites: Cites })).min(2),
    clues: z.array(z.object({ title: z.string(), text: z.string(), cites: Cites })).min(1),
    caution: z.string(),
  }).optional(),
  meanwhile: z.array(z.object({ who: z.string(), text: z.string(), cites: Cites })).default([]),
  /** When it is set and written, on the scale the tellers share. Years BCE are negative. Each teller's own entries are in `cast`. */
  timeline: z.object({
    line: z.string(),
    band: z.object({ from: z.number().int(), to: z.number().int(), label: z.string() }),
    set: z.array(VoicedDated).min(1),
    written: z.array(VoicedDated).min(1),
  }),
  /** Everyone who is heard at each step, in the order they are heard, with the dated works each one speaks through. */
  cast: z.array(z.object({
    id: z.string(), voice: VoiceEnum.exclude(["torah"]), name: z.string(), when: z.string(), line: z.string(),
    works: z.array(z.string()).default([]), entries: z.array(Dated).default([]),
  })).default([]),
  scenes: z.array(z.object({
    title: z.string(), text: z.string(), place: z.string().optional(),
    /** The caption under the map while this step is being read. */
    where: z.string().optional(),
    cites: Cites, accounts: z.array(Account).default([]),
    /** One line each for tellers with little or nothing to say at this step. */
    brief: z.array(z.object({ teller: z.string(), text: z.string(), cites: Cites })).default([]),
  })).min(3).max(9),
  retellings: z.array(z.object({
    voice: VoiceEnum.exclude(["torah"]),
    from: From,
    title: z.string(),
    same: z.string(),
    different: z.string(),
    cites: Cites,
  })),
  strands: Strands.optional(),
  /** The same questions put to several texts. */
  compare: z.object({
    texts: z.array(z.object({ voice: VoiceEnum, from: From, name: z.string() })).min(2),
    rows: z.array(z.object({ label: z.string(), cells: z.array(Sourced) })).min(1),
  }).optional(),
  family: GodsFamily.optional(),
  /** The question that this story is the long version of, and what to say about it. */
  partOf: z.object({ question: z.string(), text: z.string() }).optional(),
  /** One other telling, from start to finish. It opens from its teller's row. */
  fuller: z.object({
    teller: z.string(), voice: VoiceEnum, from: From, title: z.string(), intro: z.string(),
    parts: z.array(z.object({ title: z.string(), text: z.string(), cites: Cites })).min(2),
    versions: z.array(z.object({ when: z.string(), name: z.string(), text: z.string(), cites: Cites })).default([]),
  }).optional(),
  debates: z.array(z.object({
    question: z.string(), short: z.string(),
    sides: z.array(z.object({ voice: VoiceEnum, from: From, title: z.string(), text: z.string(), cites: Cites })).min(2),
  })).default([]),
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
  /** Who was in charge, for a reader of the Stories page. */
  led: z.string(),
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
  forms: z.array(z.object({ voice: VoiceEnum.exclude(["torah"]), from: From, form: z.string(), text: z.string(), cites: Cites })).default([]),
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

/** An ancient work, or a set of tablets, that a telling comes from. */
export const Work = z.object({
  id: z.string(), name: z.string(), who: z.string(), when: z.string(),
  /** Id of the people in neighbors.yaml it belongs to. */
  neighbor: z.string().optional(),
  about: z.array(z.string()).min(1), cites: Cites,
});
export type Work = z.infer<typeof Work>;

/** A word readers can tap. `match` lists the spellings to look for; the term itself if left out. */
export const Word = z.object({ term: z.string(), match: z.array(z.string()).optional(), hebrew: z.string().optional(), text: z.string(),
  /** Where to read more. Only needed when no page has the word's own name: see word-pages.ts. */
  page: z.string().startsWith("/").optional(),
});
/** `more`: the page to go on to, by name. */
export type Word = z.infer<typeof Word> & { more?: { label: string; href: string } };

/** When a book was probably written, for stories that only have a card. */
export const Book = z.object({
  id: z.string(), name: z.string(), from: z.number().int(), to: z.number().int(), label: z.string(), text: z.string(), cites: Cites,
}).refine(...inOrder);
export type Book = z.infer<typeof Book>;

export const CARD_KINDS = ["story", "saying", "person", "being", "idea"] as const;
/** The groups of the story timeline: the Torah's own, the periods after it, and what came after 70 CE. */
const slug = (s: string) => s.normalize("NFD").replace(/[^\p{L}\p{N}\s-]/gu, "").trim().toLowerCase().replace(/\s+/g, "-");
/** A short answer for something people say or mention. */
export const Card = z.object({
  term: z.string(), kind: z.enum(CARD_KINDS),
  /** Other spellings, and phrases people use. */
  also: z.array(z.string()).default([]),
  text: z.string(), cites: Cites,
  /** The unwritten story this card stands in for. */
  tells: z.string().optional(),
  stories: z.array(z.string()).default([]),
  questions: z.array(z.string()).default([]),
  when: z.object({
    group: z.string(),
    set: z.object({ from: z.number().int().optional(), to: z.number().int().optional(), label: z.string(), guess: z.boolean().default(false), cites: Cites.default([]) })
      .refine((s) => (s.from === undefined) === (s.to === undefined) && (s.from ?? 0) <= (s.to ?? 0), "needs both years, in order"),
    /** Id of an entry in books.yaml. */
    wrote: z.string(),
  }).optional(),
}).transform((c) => ({ ...c, id: slug(c.term) }));
export type Card = z.infer<typeof Card>;

/** Something people still do because of a story outside the Torah. */
export const Tradition = z.object({
  id: z.string(), name: z.string(), also: z.array(z.string()).default([]),
  /** A story id, or a card's term. */
  story: z.string(),
  holiday: z.string().optional(),
  when: z.string(), text: z.string(), cites: Cites,
});
export type Tradition = z.infer<typeof Tradition>;

export const SETTLED = ["widely agreed", "debated", "cannot be known", "a matter of faith"] as const;
/** One step of a history. */
export const Step = z.object({
  when: z.string(), title: z.string(), text: z.string(), cites: Cites,
  /** Where a story tells this step in full. */
  more: StoryPart.optional(),
});
export type Step = z.infer<typeof Step>;
export const Question = z.object({
  id: z.string(),
  question: z.string(),
  short: z.string(),
  settled: z.enum(SETTLED),
  stories: z.array(z.string()).default([]),
  essay: z.string().optional(),
  /** What happened, in order, when the answer is a history. */
  steps: z.array(Step).default([]),
  /** The long version of this answer: a whole story, or one of its debates, which then asks the question in the same words. */
  longer: z.object({ story: z.string(), debate: z.string().optional() }).optional(),
  /** Ids of questions that follow on from this one. */
  related: z.array(z.string()).default([]),
  positions: z.array(z.object({ voice: VoiceEnum, from: From, title: z.string(), text: z.string(), cites: Cites })).min(2),
});
export type Question = z.infer<typeof Question>;

/** The page “Who wrote the Torah?”. */
export const Authors = z.object({
  writers: z.array(z.object({ id: z.string(), /** What scholars call this writer. */ letter: z.string().optional(), name: z.string(), sign: z.string(), where: z.string(), who: z.string(), when: z.string(), sure: z.string(), cites: Cites })).min(1),
  name: z.array(Sourced).min(1),
  clues: z.array(z.object({ title: z.string(), text: z.string(), cites: Cites })).min(1),
  examples: z.array(z.object({ title: z.string(), /** Our full story about it. */ story: z.string().optional(), writers: z.array(z.string()).min(1), text: z.string(), cites: Cites })).min(1),
  views: z.array(z.object({ title: z.string(), text: z.string(), cites: Cites })).min(1),
});
export type Authors = z.infer<typeof Authors>;

/** The page about Josephus, the Jewish historian (content/torah/josephus.yaml). */
const Told = z.object({ title: z.string(), text: z.string(), cites: Cites });
export const Josephus = z.object({
  life: z.array(Told.extend({ when: z.string() })).min(1),
  books: z.array(Told.extend({ when: z.string() })).min(1),
  only: z.array(Told).min(1),
  jesus: z.array(Told).min(1),
  trust: z.array(Told).min(1),
  after: z.array(Told).min(1),
});
export type Josephus = z.infer<typeof Josephus>;

export const Teller = z.object({
  voice: VoiceEnum,
  texts: z.string(),
  when: z.string(),
  cares: z.string(),
  watch: z.string(),
  cites: Cites,
});
export type Teller = z.infer<typeof Teller>;

const Part = z.object({ title: z.string(), text: z.string(), cites: Cites });
const reading = {
  id: z.string(), name: z.string(), hebrew: z.string(), means: z.string(), line: z.string(),
  parts: z.array(Part).min(2),
  matters: z.string(),
  /** Something to argue about at the table. */
  ask: z.object({ q: z.string(), text: z.string(), cites: Cites }),
};
/** One of the 54 weekly portions. `reading` counts verses as the Hebrew text does. */
export const Portion = z.object({ ...reading, reading: z.string() });
export type Portion = z.infer<typeof Portion>;
const Ask = z.object({ q: z.string(), text: z.string(), cites: Cites });
/** A holiday: its story, how it changed, and how its main religious branches keep it (content/torah/holidays). */
export const Holiday = z.object({
  id: z.string(), name: z.string(),
  /** Other names and spellings, for the search page. */
  also: z.array(z.string()).default([]),
  faith: z.enum(["jewish", "christian", "islamic"]),
  /** The name in its own script. */
  hebrew: z.string(), means: z.string(), when: z.string(), line: z.string(),
  /** The month it is near, 1 to 12, to put the list in order; a half comes after the whole. Left out for the Sabbath, which is every week. */
  season: z.number().min(1).max(12.5).optional(),
  story: z.array(Part).min(2),
  /** Where the story comes from, and whether it is in the Torah. */
  rests: z.string(),
  changed: z.array(Part.extend({ from: z.number().int(), to: z.number().int(), when: z.string() })).min(3),
  around: z.array(Part.extend({ place: z.string(), who: z.string() })).min(3),
  disputed: z.array(z.object({ claim: z.string(), text: z.string(), cites: Cites })).default([]),
  matters: z.string().optional(),
  asks: z.array(Ask).min(1),
  /** The stories it is about: story ids, or the terms of cards. */
  tells: z.array(z.string()).default([]),
  /** Other stories read or remembered on it. */
  stories: z.array(z.string()).default([]), portions: z.array(z.string()).default([]), questions: z.array(z.string()).default([]),
});
export type Holiday = z.infer<typeof Holiday>;
/** An episode of Data Over Dogma, and what it can be read beside. */
export const Podcast = z.object({
  title: z.string(), date: z.iso.date(), minutes: z.number().int().positive(), url: z.url(), about: z.string(),
  portions: z.array(z.string()).default([]), holidays: z.array(z.string()).default([]), stories: z.array(z.string()).default([]),
});
export type Podcast = z.infer<typeof Podcast>;
export const Calendar = z.object({
  source: z.string(),
  weeks: z.array(z.object({ date: z.iso.date(), portions: z.array(z.string()).min(1).max(2), reading: z.string(), haftarah: z.string(), special: z.string().optional() })),
  /** Jewish holidays. On some Sabbaths one of these takes the place of the weekly portion. */
  holidays: z.array(z.object({ holiday: z.string(), start: z.iso.date(), end: z.iso.date() })),
  /** Christian and Muslim holidays, from scripts/other-holidays.mjs. `who`: when churches keep different days. */
  others: z.array(z.object({ holiday: z.string(), start: z.iso.date(), end: z.iso.date(), who: z.string().optional() })).default([]),
});
export type Calendar = z.infer<typeof Calendar>;
/** The Gospel read each Sunday in the churches that share the Revised Common Lectionary (sundays.json), with a line of ours on each (gospels.yaml). */
export const Sundays = z.object({ source: z.string(), link: z.url(), sundays: z.array(z.object({ date: z.iso.date(), reading: z.string().min(1) })) });
export interface Sunday { date: string; reading: string; line: string }
/** How a religion reads its scripture through the year (cycles.yaml). */
export const Cycle = z.object({ faith: z.enum(["jewish", "christian", "islamic"]), title: z.string(), line: z.string(), text: z.string(), cites: Cites });
export type Cycle = z.infer<typeof Cycle>;

const Say = z.object({ answer: z.string(), text: z.string(), cites: Cites });
const FaithView = z.object({ voice: z.enum(["jewish", "christian", "islamic", "scholars"]), title: z.string(), text: z.string(), cites: Cites });
/** One topic of “Rules and customs”: what each religion does, side by side (customs.yaml). */
export const Custom = z.object({
  id: z.string(), title: z.string(),
  /** What else people type to find it. */
  also: z.array(z.string()).default([]),
  /** Cards that lead here from the search. */
  cards: z.array(z.string()).default([]),
  short: z.string(),
  /** One line for each religion, for the list of topics. */
  lines: z.object({ jewish: z.string(), christian: z.string(), islamic: z.string() }),
  rows: z.array(z.object({ ask: z.string(), jewish: Say, christian: Say, islamic: Say })).min(3),
  shared: z.array(z.object({ title: z.string(), text: z.string(), cites: Cites })).default([]),
  steps: z.array(Step).min(1),
  /** Where the members of one religion disagree. */
  differ: z.array(FaithView).min(3),
  /** Reasons that have been given for the rules. */
  why: z.array(FaithView).min(2),
  /** Pages here that tell more. */
  links: z.array(z.object({ label: z.string(), href: z.string().startsWith("/") })).default([]),
});
export type Custom = z.infer<typeof Custom>;

/** One group on the chart of branches (branches.yaml). */
export const SplitGroup = z.object({
  id: z.string(), name: z.string(),
  /** The name on the bar, when the full one is long. */
  short: z.string().optional(),
  /** `shared`: before the religions parted. `beside`: a religion of its own that grew out of one of the three. */
  faith: z.enum(["shared", "jewish", "christian", "islamic", "beside"]),
  parent: z.string().optional(), side: z.enum(["above", "below"]).default("below"),
  /** It grew apart over many years. */
  slow: z.boolean().default(false),
  from: z.number().int(), to: z.number().int().optional(),
  /** The start is an estimate. */
  about: z.boolean().default(false),
  when: z.string(), split: z.string(), now: z.string(), size: z.string().optional(),
  cites: Cites, links: z.array(z.object({ label: z.string(), href: z.string().startsWith("/") })).default([]),
});
export type SplitGroup = z.infer<typeof SplitGroup>;
export const Branches = z.object({ groups: z.array(SplitGroup).min(1), others: z.array(z.object({ title: z.string(), text: z.string(), cites: Cites })).default([]) });
export type Branches = z.infer<typeof Branches>;

const Year = z.number().int();
/** Dates a chart bar can carry. `about` names the ends that are estimates. */
const span = {
  from: Year.optional(), to: Year.optional(), about: z.array(z.enum(["from", "to"])).default([]),
  /** What the bar covers, when it is not a whole life. */
  shows: z.enum(["life", "king", "leader"]).default("life"),
};
/** Someone who comes after people.yaml. Years are BCE (negative) or CE. */
const LaterPerson = TorahPerson.omit({ born: true, span: true, basis: true, tribe: true }).extend({
  ...span,
  /** A year in which they were already grown up, when nothing else is known. */
  alive: Year.optional(),
  living: z.boolean().default(false),
  /** The dates in words. */
  when: z.string().optional(),
  /** Hidden until asked for. */
  side: z.boolean().default(false),
  /** Raised by `father`, but not his son by birth. */
  raised: z.boolean().default(false),
  /** Said where a family line stops. */
  ends: z.string().optional(),
});
export type LaterPerson = z.infer<typeof LaterPerson>;
const Clue = z.object({ id: z.string(), why: z.string(), with: z.string().optional(), before: z.string().optional(), after: z.string().optional(), alive: Year.optional() })
  .refine((c) => [c.with, c.before, c.after, c.alive].filter((x) => x !== undefined).length === 1, "needs exactly one of with, before, after, alive");
export type Clue = z.infer<typeof Clue>;
const Gap = z.object({
  id: z.string(), from: z.string(), to: z.string(), claim: z.boolean().default(false),
  label: z.string(), title: z.string(), text: z.string(), cites: Cites,
  lists: z.array(z.object({ name: z.string(), names: z.array(z.string()).min(1) })).default([]),
});
export type Gap = z.infer<typeof Gap>;
/** The chart of everyone's lives, from Adam to today. */
const Corner = z.tuple([z.number(), z.number()]);
/** A people or a state on the places map. Its shapes are drawn by scripts/build-territories.mjs. */
export const Territory = z.object({
  id: z.string(), name: z.string(), kind: z.enum(["state", "people"]), hue: z.number().min(0).max(360),
  people: z.string().optional(),
  text: z.string(),
  stories: z.array(z.string()).default([]),
  cites: Cites,
  /** Names in the Cliopatria dataset, with our own first and last year where history is better known. */
  borders: z.array(z.union([z.string(), z.object({ name: z.string(), from: Year.optional(), to: Year.optional() })])).optional(), from: Year.optional(), until: Year.optional(),
  /** Why the map starts and stops showing them, when we drew the shape. */
  dates: z.string().optional(),
  /** Our own rough shapes, as longitude and latitude. */
  drawn: z.array(z.object({ from: Year, to: Year, rings: z.array(z.array(Corner).min(3)).min(1) })).optional(),
}).refine((t) => !t.borders !== !t.drawn, "give either borders or drawn").refine((t) => !t.drawn || t.dates, "say in dates why the map starts and stops showing them");
export type Territory = z.infer<typeof Territory>;
/** The explainer behind a people or a state on the places map. */
export const PeopleMore = z.object({
  /** Id in territories.yaml. */
  id: z.string(),
  parts: z.array(z.object({ title: z.string(), text: z.string(), cites: Cites })).min(2),
  /** Names of things the search page knows, to open in place. */
  see: z.array(z.string()).min(1),
  /** Id in neighbors.yaml. */
  neighbor: z.string().optional(),
});
export type PeopleMore = z.infer<typeof PeopleMore>;
export const Territories = z.object({
  moments: z.array(z.object({ year: Year, title: z.string(), text: z.string(), story: z.string().optional() })),
  territories: z.array(Territory),
});
export type Territories = z.infer<typeof Territories>;

const FaithEnum = z.enum(["jewish", "christian", "islamic"]);
/** A column on the page “Who tells it”. */
/** Someone in a tree of teachers and students: the followers of Jesus, the rabbis, or Muhammad’s companions. */
export const Follower = z.object({
  id: z.string(), name: z.string(),
  /** The name in full, where the short one is shared. */
  title: z.string().optional(), also: z.array(z.string()).default([]),
  /** The person above, and what joins the two. `later`: only a later writer or church says so. */
  from: z.string().optional(), tie: z.string().optional(), basis: z.enum(["bible", "later"]).optional(),
  group: z.enum(["knew", "after", "start", "pairs", "temple", "books", "now", "near", "sunni", "shia", "words"]).optional(),
  /** A branch off the main line, on a page that runs in one line. */
  side: z.boolean().default(false),
  when: z.string(), line: z.string(), text: z.string(), cites: Cites,
  /** Cards and holidays to go on to. */
  see: z.array(z.string()).default([]), holidays: z.array(z.string()).default([]),
  /** Other pages to go on to. */
  go: z.array(z.object({ label: z.string(), href: z.string().startsWith("/") })).default([]),
}).refine((f) => !f.from === !f.tie && !f.from === !f.basis, "give from, tie and basis together");
export type Follower = z.infer<typeof Follower>;
export const Writing = z.object({
  id: z.string(), name: z.string(), /** For the top of the column. */ short: z.string(), voice: FaithEnum,
  from: Year, when: z.string(), text: z.string(), /** Source ids that belong to it. */ sources: z.array(z.string()).min(1),
});
export type Writing = z.infer<typeof Writing>;

export const Timeline = z.object({
  seam: z.object({ title: z.string(), text: z.string(), cites: Cites }),
  clues: z.array(Clue),
  /** Dates for people who are in people.yaml. With a basis, they are on the count from Adam. */
  dates: z.array(z.object({ id: z.string(), ...span, basis: z.enum(["stated", "tradition"]).optional(), text: z.string().optional(), cites: Cites })),
  main: z.array(z.string()),
  /** `faiths`: the religions that trace themselves through this line. */
  lines: z.array(z.object({ id: z.string(), faiths: z.array(FaithEnum).min(1), title: z.string(), from: z.string(), to: z.string(), text: z.string() })),
  people: z.array(LaterPerson),
  gaps: z.array(Gap),
  stretches: z.array(z.object({ title: z.string(), from: Year, to: Year.optional(), count: z.enum(["text", "history"]) })),
  moments: z.array(z.object({ event: z.string(), title: z.string(), year: Year })),
});
export type Timeline = z.infer<typeof Timeline>;

const Words = z.record(z.string(), z.array(z.string()).min(1));
/** The words that someone might type to find something, by group and then by its name (search-words.yaml). */
export const SearchWords = z.strictObject({
  questions: Words, stories: Words, cards: Words, "rules and customs": Words, holidays: Words, "holiday traditions": Words, rabbis: Words, companions: Words, followers: Words, "other names": Words,
});
export type SearchWords = z.infer<typeof SearchWords>;

export interface Torah {
  books?: Book[];
  cards?: Card[];
  traditions?: Tradition[];
  /** Other spellings for things explained elsewhere, by the name they have on the site. */
  also?: Record<string, string[]>;
  timeline?: Timeline;
  writings?: Writing[];
  authors?: Authors;
  josephus?: Josephus;
  followers?: Follower[];
  rabbis?: Follower[];
  companions?: Follower[];
  map?: Territories;
  /** The explainers for the places map. */
  peoples?: PeopleMore[];
  podcasts: Podcast[];
  works: Work[];
  glossary: Word[];
  portions: Portion[];
  holidays: Holiday[];
  calendar: Calendar;
  sundays?: { source: string; link: string; list: Sunday[] };
  cycles?: Cycle[];
  customs?: Custom[];
  branches?: Branches;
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
