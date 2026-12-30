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
  title: "Sources and how sure we are",
  description:
    "How to judge what you read on this site. Each statement says where it comes from, who holds that view, and how sure anyone can be.",
};

// A one-line explanation of each level of certainty, from strongest to weakest.
const CERTAINTY_GLOSS: Record<string, string> = {
  attested: "There is physical evidence: an inscription, an object or an excavated site that people can examine.",
  textual: "An ancient text says so. The statement rests on that written source.",
  traditional: "A religious tradition teaches this. Its community hands it down, and nobody has confirmed it from outside.",
  debated: "Scholars disagree. We show the different views and do not pick a winner.",
  unattested: "No evidence supports this. We record it only so that the picture is complete.",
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
        title="Sources and how sure we are"
        tagline="You do not have to take anything on this site on trust. Each statement says where it comes from, who holds that view, and how sure anyone can be. This page explains how to read those labels."
      />

      {/* 1 — the claim is the unit */}
      <Section eyebrow="The basic unit" title="Statements with their sources">
        <div className="space-y-4 font-prose text-lg leading-relaxed text-foreground/80">
          <p>
            Our pages about people, places, nations and events are built from single statements. We call
            each one a <em>claim</em>. Each claim records where it comes from, who holds that view,
            which tradition it belongs to, and how sure anyone can be. We do not present
            these statements as plain facts. Most of what can be said about ancient Israel
            is a judgment made from limited evidence.
          </p>
          <p>
            The site holds{" "}
            <strong className="text-foreground">{p.totalClaims.toLocaleString()}</strong>{" "}
            claims. Here is one of them. Every claim is shown this way, with the statement
            first and the details about its source below it. When a claim cites a passage from
            the Bible, the Talmud or the Qur’an, you can tap it to read that passage:
          </p>
        </div>
        {featured ? <ExampleClaim ex={featured} /> : null}
      </Section>

      {/* 2 — certainty scale */}
      <Section eyebrow="How sure anyone can be" title="The five levels of certainty">
        <p className="font-prose text-lg leading-relaxed text-foreground/80">
          Every claim has one of five labels that say how sure anyone can be. The list
          below runs from the strongest to the weakest. The labels do not use different
          colors. A stronger label is drawn darker and more solid, and a weaker one is
          drawn lighter. The label <em>debated</em> is different from the others. It does
          not measure strength. It means that scholars disagree. The number beside each
          label is how many claims carry it.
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
      <Section eyebrow="Who holds this view" title="Who says so">
        <p className="font-prose text-lg leading-relaxed text-foreground/80">
          Many claims name who holds the view. A claim may come straight from the text of
          the Bible. It may be the view of a named scholar, or the teaching of a religious
          tradition. It may be a summary written for this site, which is listed as “The project.” Where
          we could find no source for a statement, we mark it as “AI synthesis,” so that you
          know to treat it with more caution. The numbers below show how many claims are of each kind.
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
      <Section eyebrow="Four points of view" title="Traditions and disagreements">
        <div className="space-y-4 font-prose text-lg leading-relaxed text-foreground/80">
          <p>
            People often understand the same event in four ways: the Jewish, the
            Christian, the Islamic, and that of modern historians, which is listed as
            “Academic.” These views do not
            always agree. We do not blend them into one answer. We keep each view as its
            own claim and link the claims to each other. One claim can{" "}
            <span className="text-bronze">disagree</span> with another,{" "}
            <span className="text-bronze">support</span> it, or{" "}
            <span className="text-bronze">add</span> detail or a limit to it. You can see the disagreement and judge it yourself. The numbers
            below show how many claims belong to each tradition.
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
        <Section eyebrow="Whose dates" title="Different ways of dating">
          <p className="font-prose text-lg leading-relaxed text-foreground/80">
            Many early dates in this history are not certain. Scholars have worked out
            different systems of dates, and the systems disagree. When a claim or the date
            of an event is true only in one of these systems, we say which one.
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
      <Section eyebrow="The full list" title="The sources">
        <p className="font-prose text-lg leading-relaxed text-foreground/80">
          The claims rest on{" "}
          <strong className="text-foreground">{p.sources.total.toLocaleString()}</strong>{" "}
          sources. They include books of the Bible, ancient inscriptions, reports from
          archaeological digs, the work of modern scholars, and ancient Jewish, Christian,
          Islamic, Greek and Roman writings. Every source that the site cites is in the
          list below.
        </p>
        <p className="font-prose text-lg leading-relaxed text-foreground/80">
          English Bibles differ in wording, because each is a different translation of the
          Hebrew, Aramaic or Greek. The pages about people, places, nations, events and gods quote the{" "}
          <Lnk href="https://ebible.org/engwebu/">World English Bible Updated</Lnk>, a modern
          translation that anyone may copy. When you tap a verse in a story or on a holiday page,
          the words come from two other free translations. The Hebrew Bible, which Christians
          call the Old Testament, is in the Jewish Publication Society’s translation of 1917.
          The New Testament is in the World English Bible.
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
      <Section eyebrow="For technical readers" title="How the information is stored">
        <div className="space-y-4 font-prose text-lg leading-relaxed text-foreground/80">
          <p>
            This section is for readers who work with data. You can skip it. The pages you
            read are made from a structured set of data. Each claim is also stored as a{" "}
            <Lnk href="https://nanopub.net/">nanopublication</Lnk>. That is a small record
            with three parts: the statement, where the statement comes from, and when and
            how the record was made. No claim is stored without all three.
          </p>
          <p>
            Where a public standard exists, the data uses it. People, places and events
            follow <Lnk href="https://cidoc-crm.org/">CIDOC-CRM</Lnk>. Details about who
            says what follow <Lnk href="https://www.w3.org/TR/prov-o/">PROV-O</Lnk>. Levels
            of belief and certainty follow{" "}
            <Lnk href="https://www.ics.forth.gr/isl/CRMinf/">CRMinf</Lnk>. Descriptions and
            labels follow Dublin Core and SKOS. Where no standard fits, the site defines its
            own terms and documents them.
          </p>
          <p>
            Before the site is published, a program checks every record against a set of
            rules written in <Lnk href="https://www.w3.org/TR/shacl/">SHACL</Lnk>. If any
            record breaks a rule, the site is not published. Each person, place and other
            entry also carries{" "}
            <code className="text-[0.9em] text-foreground/70">owl:sameAs</code> links to the
            same subject in outside reference collections:{" "}
            <Lnk href="https://pleiades.stoa.org/">Pleiades</Lnk> for ancient places,{" "}
            <Lnk href="https://www.wikidata.org/">Wikidata</Lnk>,{" "}
            <Lnk href="http://oracc.org/">Oracc</Lnk>,{" "}
            <Lnk href="https://cdli.mpiwg-berlin.mpg.de/">CDLI</Lnk>, and{" "}
            <Lnk href="https://web.archive.org/web/20261206125629/https://snapdrgn.net/">SNAP:DRGN</Lnk>. You can follow these links to
            see what other scholars have recorded.
          </p>
        </div>
      </Section>

      {/* 8 — guarantees */}
      <Section eyebrow="What we promise" title="Our promises">
        <ul className="space-y-3 font-prose text-lg leading-relaxed text-foreground/80">
          <li className="border-l-2 border-bronze/40 pl-4">
            <strong className="text-foreground">No invented sources.</strong> We never make
            up a source to support a statement. If we cannot find a source for a claim, we
            mark it as written by AI or as <em>unattested</em>, or we leave it out.
          </li>
          <li className="border-l-2 border-bronze/40 pl-4">
            <strong className="text-foreground">A clear end point.</strong> Our history of
            ancient Israel ends in 70 CE, the year when the Romans destroyed the Temple in
            Jerusalem. After that we follow only how people passed on the stories and kept
            the holidays.
          </li>
        </ul>
      </Section>
    </main>
  );
}
