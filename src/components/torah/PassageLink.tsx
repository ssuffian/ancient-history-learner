"use client";

import { useEffect, useState, type MouseEvent } from "react";
import Image from "next/image";
import { passageFile } from "@/lib/torah/cite";
import type { PassageView } from "@/lib/torah/passages";
import { Modal } from "./Modal";
import { Words } from "./Words";

const seen = new Map<string, PassageView>();

function Passage({ cite, href }: { cite: string; href?: string }) {
  const [view, setView] = useState<PassageView | undefined>(() => seen.get(cite));
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (seen.has(cite)) return;
    const stop = new AbortController();
    fetch(`/passage/${passageFile(cite)}`, { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((v: PassageView) => { seen.set(cite, v); setView(v); })
      .catch(() => { if (!stop.signal.aborted) setFailed(true); });
    return () => stop.abort();
  }, [cite]);

  if (failed) return (
    <p>This passage could not be loaded. {href && <a href={href} target="_blank" rel="noreferrer" className="text-lapis underline underline-offset-2">Open the original instead</a>}</p>
  );
  if (!view) return <p role="status" className="text-foreground/70">Loading the passage…</p>;
  const lang = cite.startsWith("quran") ? "ar" : "he";
  const words = view.lines.length > 0;
  return (
    <div className="space-y-5">
      {view.about && <p className="leading-relaxed text-foreground/85"><Words text={view.about} /></p>}
      {words ? (
        <ol className="space-y-4 border-l-2 border-bronze pl-4">
          {view.lines.map((l, i) => (
            <li key={i} className="space-y-1.5">
              <p className="font-prose text-lg leading-relaxed">
                {l.n && <span className="mr-2 align-[0.1em] font-sans text-xs text-foreground/65">{l.n}</span>}<Words text={l.text} />
              </p>
              {l.original && <p lang={lang} dir="rtl" className="text-lg leading-loose text-foreground/80">{l.original}</p>}
            </li>
          ))}
        </ol>
      ) : (
        <p className="border-l-2 border-bronze pl-4 leading-relaxed text-foreground/85">
          {view.note ?? "The words of this source are not copied here."}
        </p>
      )}
      {view.photo && (
        <figure className="space-y-1.5">
          <Image src={view.photo.src} alt={view.photo.alt} width={800} height={600} unoptimized className="max-h-80 w-auto rounded-sm" />
          <figcaption className="text-xs text-foreground/65"><a href={view.photo.href} target="_blank" rel="noreferrer" className="underline underline-offset-2">{view.photo.credit}</a></figcaption>
        </figure>
      )}
      <div className="space-y-2 border-t border-[var(--limestone-line)] pt-3 text-sm text-foreground/70">
        {view.link && <p><a href={view.link} target="_blank" rel="noreferrer" className="text-base text-lapis underline underline-offset-2">{view.linkText}</a></p>}
        <p>{view.reference}</p>
        {view.edition && <p>{view.edition}</p>}
      </div>
    </div>
  );
}

/** A source. A plain click opens its words here; any other click follows the link to the original. */
export function PassageLink({ cite, label, href }: { cite: string; label: string; href?: string }) {
  const [open, setOpen] = useState(false);
  const look = "text-left text-lapis underline underline-offset-2";
  const show = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setOpen(true);
  };
  return (
    <>
      {href
        ? <a href={href} target="_blank" rel="noreferrer" aria-haspopup="dialog" onClick={show} className={look}>{label}</a>
        : <button type="button" aria-haspopup="dialog" onClick={show} className={look}>{label}</button>}
      {open && <Modal title={label} onClose={() => setOpen(false)}><Passage cite={cite} href={href} /></Modal>}
    </>
  );
}
