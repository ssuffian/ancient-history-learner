import { z } from "zod";

export const EntityType = z.enum(["person", "people", "place", "event"]);
export type EntityType = z.infer<typeof EntityType>;

export const Provenance = z.enum([
  "biblical", "extra-biblical", "archaeology", "scholarly", "ai-synthesis",
]);
export const Certainty = z.enum([
  "attested", "textual", "traditional", "debated", "unattested",
]);
export const Tradition = z.enum(["jewish", "christian", "islamic", "academic"]);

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
  citations: z.array(SourceRef).default([]),
  relatedClaims: z.array(RelatedClaim).default([]),
});
export type Claim = z.infer<typeof Claim>;

export const RelType = z.enum([
  "descent", "marriage", "tribal-membership",
  "conflict", "alliance", "covenant", "succession",
]);
export const Relationship = z.object({
  to: z.string(),
  type: RelType,
  label: z.string().optional(),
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
  claims: z.array(Claim).default([]),
  relationships: z.array(Relationship).default([]),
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
  modernIdentification: z.string().optional(),
});
export const EventEntity = z.object({
  type: z.literal("event"),
  ...base,
  date: EventDate,
  lane: z.string(),
  participants: z.array(z.string()).default([]),
  place: z.string().optional(),
});

export const Entity = z.discriminatedUnion("type", [Person, People, Place, EventEntity]);
export type Entity = z.infer<typeof Entity>;

export const Source = z.object({
  id: z.string(),
  type: z.enum([
    "biblical-text", "inscription", "archaeological-report",
    "scholarly-work", "tradition",
  ]),
  reference: z.string(),
  url: z.string().url().optional(),
});
export type Source = z.infer<typeof Source>;
