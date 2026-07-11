import type { Metadata } from "next";
import type { ReactNode } from "react";
import { loadKnowledgeBase } from "@/lib/content";
import { buildProvenance } from "@/lib/projections/build";
import type { EntityType } from "@/lib/schema";
import type { ProvenanceExample } from "@/lib/projections/types";
import { PageHeader } from "@/components/PageHeader";
import { CertaintyChip } from "@/components/ClaimBadge";
import { ROUTE } from "@/components/EntityLink";

export const metadata: Metadata = {
  title: "Sources & provenance",
  description:
    "How to trust what you read here: every statement is a cited, attributed claim with a stated certainty — and beneath the prose, a formally validated knowledge graph.",
};

// One-line, house-voice gloss for each certainty level, strong → weak.
const CERTAINTY_GLOSS: Record<string, string> = {
  attested: "Materially attested — an inscription, a dig, an object you can point to.",
  textual: "Stated by a primary text — the reading rests on a written source.",
  traditional: "Held within a religious tradition — carried by a community of faith, not independently verified.",
  debated: "Actively contested — scholars disagree, and we keep the disagreement in view rather than picking a winner.",
  unattested: "No supporting evidence — recorded for completeness, but resting on nothing we can cite.",
};

/** A section masthead: eyebrow + display heading, spaced from what follows. */
function Section({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

/** A real claim, statement-first, with its certainty chip and a link back to
 *  the entity it lives on. Used for the opening example and each scale row. */
function ExampleClaim({ ex }: { ex: ProvenanceExample }) {
  const href = `/${ROUTE[ex.entityType as EntityType]}/${ex.entityId}`;
  const holder = ex.assertedByName ?? ex.assertedBy;
  return (
    <figure className="border-l-2 border-[var(--limestone-line)] pl-4">
      <blockquote className="font-prose text-[1.0625rem] leading-relaxed text-foreground">
        “{ex.statement}”
      </blockquote>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-foreground/60">
        <CertaintyChip certainty={ex.certainty} />
        <span>·</span>
        <span>{ex.provenance}</span>
        {holder ? (
          <>
            <span>·</span>
            <span>held by {holder}</span>
          </>
        ) : null}
        <span>·</span>
        <a className="text-lapis underline underline-offset-2" href={href}>
          on {ex.entityName} →
        </a>
      </figcaption>
    </figure>
  );
}

function Lnk({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      className="text-lapis underline underline-offset-2"
      href={href}
      target="_blank"
      rel="noreferrer"
    >
      {children}
    </a>
  );
}

export default async function SourcesPage() {
  const kb = await loadKnowledgeBase(process.cwd());
  const p = buildProvenance(kb);

  // Opening example: the strongest-certainty claim that actually has one.
  const featured = p.certainty.find((c) => c.example)?.example;

  return (
    <main className="mx-auto max-w-3xl space-y-16 px-4 py-10 sm:py-14">
      <PageHeader
        eyebrow="How we know this"
        title="Sources & provenance"
        tagline="Nothing here asks to be taken on trust. Every statement is a claim with its receipts attached — who says so, what it rests on, and how sure anyone can be. This page is the key to reading them."
      />

      {/* 1 — the claim is the unit */}
      <Section eyebrow="The unit of knowledge" title="A claim, not a fact">
        <div className="space-y-4 font-prose text-lg leading-relaxed text-foreground/80">
          <p>
            The atom of this site is the <em>claim</em>: a single statement paired with
            its provenance. Each one records where it comes from, who holds the reading,
            which tradition it sits in, and how firmly it stands. We never flatten those
            into a bare “fact,” because most of what we can say about the Iron Age is a
            reading of evidence, not a settled certainty.
          </p>
          <p>
            Across the whole knowledge base there are{" "}
            <strong className="text-foreground">{p.totalClaims.toLocaleString()}</strong>{" "}
            such claims. Here is one, shown the way every claim is shown — statement
            first, receipts underneath:
          </p>
        </div>
        {featured ? <ExampleClaim ex={featured} /> : null}
      </Section>

      {/* 2 — certainty scale */}
      <Section eyebrow="How sure is sure" title="The certainty scale">
        <p className="font-prose text-lg leading-relaxed text-foreground/80">
          Every claim is pinned to one of five levels of certainty. They run strongest to
          weakest, and they are drawn as <em>ink density</em> — not a traffic-light of
          colours — so a stronger claim literally reads as heavier ink. Note that{" "}
          <em>debated</em> marks live scholarly contention, which is its own kind of
          honesty rather than a point on a strength axis.
        </p>
        <dl className="divide-y divide-[var(--limestone-line)]">
          {p.certainty.map((c) => (
            <div key={c.level} className="grid gap-2 py-5 sm:grid-cols-[10rem_1fr]">
              <dt className="flex items-start gap-2">
                <CertaintyChip certainty={c.level} />
                <span className="text-sm tabular-nums text-foreground/50">
                  {c.count.toLocaleString()}
                </span>
              </dt>
              <dd className="space-y-3">
                <p className="font-prose leading-relaxed text-foreground/80">
                  {CERTAINTY_GLOSS[c.level]}
                </p>
                {c.example ? <ExampleClaim ex={c.example} /> : null}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      {/* 3 — attribution */}
      <Section eyebrow="Who holds the reading" title="Attribution">
        <p className="font-prose text-lg leading-relaxed text-foreground/80">
          A claim doesn’t float free — where it names who holds it, that attribution is
          part of the record. A reading can rest on the biblical text directly, be credited
          to a named scholar, belong to a religious tradition, be the project’s own
          synthesis, or — where a statement can’t be sourced — be flagged as AI synthesis
          so you know to weigh it accordingly.
        </p>
        {p.attribution.length > 0 ? (
          <dl className="grid gap-3 sm:grid-cols-2">
            {p.attribution.map((a) => (
              <div
                key={a.key}
                className="flex items-baseline justify-between gap-4 border-b border-[var(--limestone-line)] pb-2"
              >
                <dt className="font-prose text-foreground/80">{a.label}</dt>
                <dd className="font-display text-lg tabular-nums text-foreground">
                  {a.count.toLocaleString()}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
      </Section>

      {/* 4 — traditions & disputes */}
      <Section eyebrow="Four readings, kept apart" title="Traditions & disputes">
        <div className="space-y-4 font-prose text-lg leading-relaxed text-foreground/80">
          <p>
            The same event is often read four ways — Jewish, Christian, Islamic, and
            academic — and those readings don’t always agree. Rather than dissolve the
            disagreement into a single answer, we keep the rival readings as separate
            claims and link them: one claim can{" "}
            <span className="text-bronze">contradict</span>,{" "}
            <span className="text-bronze">support</span>, or{" "}
            <span className="text-bronze">refine</span> another. The dispute stays on the
            page, legible, instead of being decided for you.
          </p>
        </div>
        {p.traditions.length > 0 ? (
          <div className="flex flex-wrap gap-3">
            {p.traditions.map((t) => (
              <span
                key={t.key}
                className="inline-flex items-baseline gap-2 rounded-sm border border-[var(--limestone-line)] px-3 py-1.5 text-sm"
              >
                <span className="text-foreground/80">{t.label}</span>
                <span className="tabular-nums text-foreground/50">{t.count}</span>
              </span>
            ))}
          </div>
        ) : null}
      </Section>

      {/* 5 — chronology frameworks */}
      {p.frameworks.length > 0 ? (
        <Section eyebrow="Whose dates" title="Chronology frameworks">
          <p className="font-prose text-lg leading-relaxed text-foreground/80">
            Iron Age dates are not fixed points but competing reconstructions. A claim — or
            an event’s dating — can be scoped to one of these frameworks, so a reading that
            only holds under a particular chronology says so out loud.
          </p>
          <dl className="space-y-4">
            {p.frameworks.map((f) => (
              <div key={f.id}>
                <dt className="font-display font-medium text-foreground">{f.label}</dt>
                <dd className="font-prose leading-relaxed text-foreground/70">
                  {f.description}
                </dd>
              </div>
            ))}
          </dl>
        </Section>
      ) : null}

      {/* 6 — the sources themselves */}
      <Section eyebrow="The bibliography" title="The sources themselves">
        <p className="font-prose text-lg leading-relaxed text-foreground/80">
          Behind those claims stand{" "}
          <strong className="text-foreground">{p.sources.total.toLocaleString()}</strong>{" "}
          registered sources — biblical books, inscriptions, excavation reports, modern
          scholarship, and the classical traditions. Every citation on the site resolves to
          one of these, and here they all are.
        </p>
        <div className="space-y-8">
          {p.sources.groups.map((group) => (
            <div key={group.type} className="space-y-3">
              <h3 className="eyebrow">
                {group.type.replace(/-/g, " ")} · {group.count}
              </h3>
              <ul className="space-y-3">
                {group.items.map((s) => (
                  <li key={s.id} className="font-prose text-sm leading-relaxed">
                    {s.url ? (
                      <Lnk href={s.url}>{s.reference}</Lnk>
                    ) : (
                      <span className="text-foreground/85">{s.reference}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {/* 7 — the formal core */}
      <Section eyebrow="Under the prose" title="The formal core">
        <div className="space-y-4 font-prose text-lg leading-relaxed text-foreground/80">
          <p>
            The readable page is only the surface. Underneath, the same content is a
            formally validated knowledge graph. Every claim compiles to a{" "}
            <Lnk href="https://nanopub.net/">nanopublication</Lnk> — a tiny, self-contained
            unit carrying three linked graphs: the assertion itself, its provenance (who
            derived it, from what), and its publication info. Nothing is asserted without
            that scaffolding.
          </p>
          <p>
            The vocabulary reuses established standards wherever one fits —{" "}
            <Lnk href="https://cidoc-crm.org/">CIDOC-CRM</Lnk> for people, places, and
            events; <Lnk href="https://www.w3.org/TR/prov-o/">PROV-O</Lnk> for attribution
            and derivation; <Lnk href="https://www.ics.forth.gr/isl/CRMinf/">CRMinf</Lnk>{" "}
            for the model of belief and certainty; Dublin Core and SKOS for description and
            labels. Only where nothing standard fits the domain do we mint stable
            project-local terms, and those are documented as such.
          </p>
          <p>
            Before any of it ships, it must pass a strict{" "}
            <Lnk href="https://www.w3.org/TR/shacl/">SHACL</Lnk> validation gate: the
            structural shape of every nanopublication is checked against a schema, and the
            build fails if anything is malformed. And entities carry{" "}
            <code className="text-[0.9em] text-foreground/70">owl:sameAs</code> links out to
            external authorities — <Lnk href="https://pleiades.stoa.org/">Pleiades</Lnk> for
            places, <Lnk href="https://www.wikidata.org/">Wikidata</Lnk>,{" "}
            <Lnk href="http://oracc.org/">Oracc</Lnk>,{" "}
            <Lnk href="https://cdli.mpiwg-berlin.mpg.de/">CDLI</Lnk>, and{" "}
            <Lnk href="https://snapdrgn.net/">SNAP:DRGN</Lnk> — so a reader can follow any
            entity back to the wider scholarly record.
          </p>
        </div>
      </Section>

      {/* 8 — guarantees */}
      <Section eyebrow="What we promise" title="The guarantees">
        <ul className="space-y-3 font-prose text-lg leading-relaxed text-foreground/80">
          <li className="border-l-2 border-bronze/40 pl-4">
            <strong className="text-foreground">No invented citations.</strong> A source is
            never fabricated to prop up a statement. If a claim can’t be sourced, it is
            marked as synthesis or <em>unattested</em>, or it isn’t made at all.
          </li>
          <li className="border-l-2 border-bronze/40 pl-4">
            <strong className="text-foreground">A stated scope.</strong> The history here
            runs to 70 CE, the boundary of the era model. We would rather draw that line
            clearly than let coverage blur past what the sources support.
          </li>
        </ul>
      </Section>
    </main>
  );
}
