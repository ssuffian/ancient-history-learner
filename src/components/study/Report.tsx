import { byGroup, type Study } from "@/lib/study";

const LINE = "border-[var(--limestone-line)]";
const Note = ({ text }: { text: string }) => (
  <div className="break-inside-avoid border-l-[3px] border-bronze bg-bronze/10 px-3 py-2">
    <p className="font-sans text-[8.5pt] font-semibold">My note</p>
    <p className="whitespace-pre-wrap">{text}</p>
  </div>
);

/** The study as a printed report. It is on the page only when printing, which is how a browser makes a PDF. */
export function Report({ study }: { study: Study }) {
  const parts = byGroup(study).filter((p) => p.items.length > 0 || p.group?.note);
  const site = typeof window === "undefined" ? "" : window.location.origin;
  const named = parts.some((p) => p.group);
  const title = (p: (typeof parts)[number]) => (p.group ? p.group.name || "Group with no name" : "Other things I saved");
  return (
    <article id="report" aria-hidden className="hidden font-prose text-[11pt] leading-normal print:block">
      <header className={`space-y-1 border-b-2 border-foreground pb-4`}>
        <p className="font-sans text-[9pt]">Canaan Academy</p>
        <p className="font-display text-[26pt] leading-tight font-semibold">{study.title || "My study"}</p>
        <p className="font-sans text-[9pt]">{new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
      </header>
      {study.items.length > 3 && (
        <div className={`space-y-2 border-b py-5 ${LINE}`}>
          <p className="font-display text-[14pt] font-semibold">Contents</p>
          {parts.map((p, n) => (
            <div key={n} className="break-inside-avoid">
              {named && <p className="font-semibold">{title(p)}</p>}
              <ul className={named ? "pl-4" : undefined}>{p.items.map((i) => <li key={i.href}>{i.title}{i.from && <span className="text-foreground/70">, {i.from}</span>}</li>)}</ul>
            </div>
          ))}
        </div>
      )}
      {parts.map((p, n) => (
        <section key={n} className="space-y-5 pt-7">
          {named && <p className="break-after-avoid font-display text-[18pt] leading-tight font-semibold">{title(p)}</p>}
          {p.group?.note && <Note text={p.group.note} />}
          {p.items.map((i) => (
            <div key={i.href} className={`space-y-2 border-t pt-4 ${LINE}`}>
              <div className="break-inside-avoid break-after-avoid">
                <p className="font-sans text-[8.5pt] text-foreground/70">{[i.kind, i.from].filter(Boolean).join(" · ")}</p>
                <p className="font-display text-[14pt] leading-tight font-semibold"><a href={site + i.href}>{i.title}</a></p>
              </div>
              {i.text?.split("\n\n").map((t, k) => <p key={k} className="orphans-3 widows-3">{t}</p>)}
              {i.note && <Note text={i.note} />}
              {i.sources && i.sources.length > 0 && <p className="font-sans text-[8pt] text-foreground/70">Sources: {i.sources.join("; ")}</p>}
            </div>
          ))}
        </section>
      ))}
    </article>
  );
}
