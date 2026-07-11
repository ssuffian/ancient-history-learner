import { z } from "zod";

export const EntityType = z.enum(["person", "people", "place", "event", "deity"]);
export type EntityType = z.infer<typeof EntityType>;

/**
 * Kinship qualifier on a `descent` relationship. Describes the `to` entity
 * RELATIVE TO the declaring entity: `david.mdx` declaring
 * `{ to: jesse, type: descent, kinship: father }` reads "Jesse is David's
 * father." Only meaningful when `type === "descent"` (the linter warns
 * otherwise). `ancestor`/`descendant` are non-immediate and are excluded from
 * the immediate-family strip computed by `graph.kin`.
 */
export const Kinship = z.enum([
  "father", "mother", "son", "daughter", "ancestor", "descendant", "sibling",
]);
export type Kinship = z.infer<typeof Kinship>;

export const Provenance = z.enum([
  "biblical", "extra-biblical", "archaeology", "scholarly", "ai-synthesis",
]);
export const Certainty = z.enum([
  "attested", "textual", "traditional", "debated", "unattested",
]);
export const Tradition = z.enum(["jewish", "christian", "islamic", "academic"]);

// who holds this reading — factoid attribution
export const AssertedBy = z
  .string()
  .regex(
    /^(biblical|ai-synthesis|project|tradition:(jewish|christian|islamic)|scholar:[a-z0-9][a-z0-9-]*)$/,
    "assertedBy must be 'biblical' | 'ai-synthesis' | 'project' | 'tradition:<jewish|christian|islamic>' | 'scholar:<slug>'",
  );

export const ExternalIds = z.object({
  pleiades: z.string().optional(),
  wikidata: z.string().optional(),
  snap: z.string().optional(),
  oracc: z.string().optional(),
  cdli: z.string().optional(),
});
export type ExternalIds = z.infer<typeof ExternalIds>;

export const SourceRef = z.object({
  sourceId: z.string(),
  locus: z.string().optional(), // e.g. "1 Sam 8:5"
});

export const RelatedClaim = z.object({
  relation: z.enum(["contradicts", "supports", "refines"]),
  claim: z.string(), // a claim id elsewhere in the KB
});

export const Claim = z.object({
  id: z.string().optional(),
  statement: z.string().min(1),
  provenance: Provenance,
  certainty: Certainty,
  tradition: Tradition.optional(),
  assertedBy: AssertedBy.optional(),
  framework: z.string().optional(), // chronology framework id this claim is scoped to
  citations: z.array(SourceRef).default([]),
  relatedClaims: z.array(RelatedClaim).default([]),
});
export type Claim = z.infer<typeof Claim>;

export const RelType = z.enum([
  "descent", "marriage", "tribal-membership",
  "conflict", "alliance", "covenant", "succession",
]);
export type RelType = z.infer<typeof RelType>;
export const Relationship = z.object({
  to: z.string(),
  type: RelType,
  label: z.string().optional(),
  // Only meaningful when type === "descent" (linter warns if set otherwise).
  // Describes the `to` entity relative to the declaring entity.
  kinship: Kinship.optional(),
  claims: z.array(Claim).default([]),
});
export type Relationship = z.infer<typeof Relationship>;

export const Year = z.number().int(); // negative = BCE
export const DateRange = z.object({ from: Year, to: Year })
  .refine((r) => r.from <= r.to, { message: "from must be <= to (from is earlier)" });
export const EventDate = z.object({
  default: DateRange,
  byFramework: z.record(z.string(), DateRange).optional(),
});

const base = {
  id: z.string(),
  name: z.string(),
  aka: z.array(z.string()).default([]),
  summary: z.string(),
  tagline: z.string().optional(),
  claims: z.array(Claim).default([]),
  relationships: z.array(Relationship).default([]),
  externalIds: ExternalIds.optional(),
  eras: z.array(z.string()).default([]), // explicit era override tags; default empty
  // Editorial importance override (1 = minor, 5 = pivotal). Optional everywhere;
  // no backfill required. Feeds graph.importanceOf when set.
  prominence: z.number().int().min(1).max(5).optional(),
};

export const Person = z.object({
  type: z.literal("person"),
  ...base,
  tribe: z.string().optional(),
  traditions: z.array(Tradition).default([]),
});
export const People = z.object({
  type: z.literal("people"),
  ...base,
  origin: z.string().optional(),
  relationToIsrael: z.string().optional(),
});
export const Place = z.object({
  type: z.literal("place"),
  ...base,
  coordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
  region: z.string().optional(),
  modernIdentification: z.union([Claim, z.string()]).optional(),
});
export const EventEntity = z.object({
  type: z.literal("event"),
  ...base,
  date: EventDate,
  lane: z.string(),
  participants: z.array(z.string()).default([]),
  place: z.string().optional(),
});

export const Deity = z.object({
  type: z.literal("deity"),
  ...base,
  domain: z.string().optional(), // sphere(s) of influence, e.g. "covenant, storm"
  pantheon: z.string().optional(), // e.g. "Israelite", "Canaanite"
});

export const Entity = z.discriminatedUnion("type", [Person, People, Place, EventEntity, Deity]);
export type Entity = z.infer<typeof Entity>;

export const AgentType = z.enum(["scholar", "tradition", "project"]);
export const Agent = z.object({
  id: z.string(),
  type: AgentType,
  name: z.string(),
  externalIds: ExternalIds.optional(),
});
export type Agent = z.infer<typeof Agent>;

export const Framework = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string(),
  sourceRef: z.string().optional(), // a source id justifying the framework
});
export type Framework = z.infer<typeof Framework>;

// A curated narrative framing over existing entities/events. Carries NO factual
// claims (no nanopubs): it is editorial packaging, not a source of assertions.
export const StoryCastMember = z.object({
  entity: z.string(), // entity id
  role: z.string(),   // role IN THIS STORY, e.g. "Saul's daughter, David's first wife"
});
export type StoryCastMember = z.infer<typeof StoryCastMember>;

export const Story = z.object({
  type: z.literal("story"),
  id: z.string(),
  title: z.string(),                        // "David & Goliath"
  hook: z.string(),                         // one line: "A shepherd, a giant, one stone."
  cast: z.array(StoryCastMember).default([]),
  scenes: z.array(z.string()).default([]),  // ordered event ids
});
export type Story = z.infer<typeof Story>;

// A curated span on the historical spine. Like Story, it carries NO factual
// claims (no nanopubs): eras are editorial packaging over a total-ordered spine.
export const EraDating = z.enum(["traditional", "debated", "anchored"]);
export const Era = z
  .object({
    type: z.literal("era"),
    id: z.string(),
    title: z.string(),
    hook: z.string(), // one line
    from: Year, // negative = BCE
    to: Year,
    byFramework: z.record(z.string(), DateRange).optional(),
    dating: EraDating,
    order: z.number().int(), // spine position, ascending
  })
  .refine((e) => e.from <= e.to, { message: "from must be <= to (from is earlier)" });
export type Era = z.infer<typeof Era>;

export const Source = z.object({
  id: z.string(),
  type: z.enum([
    "biblical-text", "inscription", "archaeological-report",
    "scholarly-work", "tradition",
  ]),
  reference: z.string(),
  url: z.string().url().optional(),
  externalIds: ExternalIds.optional(),
  agent: z.string().optional(), // agent id for the author of a scholarly work
});
export type Source = z.infer<typeof Source>;
