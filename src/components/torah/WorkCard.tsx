"use client";

import Link from "next/link";
import { useState } from "react";
import type { Work } from "@/lib/torah/schema";
import { Cites, type SourceNames } from "./Cites";
import { Modal } from "./Modal";
import { Words } from "./Words";

/** An ancient work: who told it and when. A tap opens what it is and how we have it. */
export function WorkCard({ work, sources }: { work: Work; sources: SourceNames }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="text-left font-medium text-lapis underline underline-offset-2">{work.name}</button>
      <p className="text-sm text-foreground/75">{work.who}. {work.when}.</p>
      {open && (
        <Modal title={work.name} onClose={() => setOpen(false)}>
          <div className="space-y-4 font-prose text-lg leading-relaxed text-foreground">
            <dl className="space-y-1 font-sans text-sm">
              <div><dt className="inline font-semibold">Who told it: </dt><dd className="inline">{work.who}</dd></div>
              <div><dt className="inline font-semibold">How old: </dt><dd className="inline">{work.when}</dd></div>
            </dl>
            {work.about.map((p) => <p key={p}><Words text={p} /></p>)}
            <div className="space-y-2 border-t border-[var(--limestone-line)] pt-4 font-sans">
              <h3 className="text-sm font-medium">Read the sources</h3>
              <Cites cites={work.cites} sources={sources} className="text-sm" />
              {work.neighbor && <Link href={`/neighbors#${work.neighbor}`} className="inline-block text-sm text-lapis underline underline-offset-2">More about these neighbors</Link>}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
