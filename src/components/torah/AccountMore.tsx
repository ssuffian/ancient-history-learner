"use client";

import { useState } from "react";
import type { Account, Work } from "@/lib/torah/schema";
import { Cites, type SourceNames } from "./Cites";
import { Modal } from "./Modal";
import { VoiceMark } from "./VoiceMark";
import { Words } from "./Words";
import { WorkCard } from "./WorkCard";

/** The whole explanation of one telling: what the Torah says, what this adds, and why it matters. */
export function AccountMore({ account, book, from, sources, works = [] }: { account: Account; book: string; from?: string; sources: SourceNames; works?: Work[] }) {
  const [open, setOpen] = useState(false);
  if (!account.more) return null;
  const origins = works.filter((w) => account.works.includes(w.id));
  const part = "font-display text-lg font-semibold";
  return (
    <>
      <button type="button" aria-label={`Read more about “${account.title}”`} aria-haspopup="dialog" onClick={() => setOpen(true)} className="min-h-9 rounded-full border border-foreground/40 px-3 text-sm font-medium hover:border-foreground">
        Read more
      </button>
      {open && (
        <Modal title={account.title} onClose={() => setOpen(false)}>
          <div className="space-y-6 font-prose text-lg leading-relaxed">
            <VoiceMark voice={account.voice} from={from} className="font-sans" />
            {account.theory && <p className="border-l-2 border-dashed border-foreground/40 pl-3 font-sans text-sm text-foreground/75">This is a theory: {account.theory.toLowerCase()}. Scholars work it out from clues. Nobody has found the text itself.</p>}
            <section className="space-y-1.5"><h3 className={part}>What {book} says</h3><p><Words text={account.more.genesis} /></p></section>
            <section className="space-y-3"><h3 className={part}>How it is told here</h3>{account.more.telling.map((p) => <p key={p}><Words text={p} /></p>)}</section>
            {account.matters && <section className="space-y-1.5"><h3 className={part}>Why it matters</h3><p><Words text={account.matters} /></p></section>}
            {origins.length > 0 && <section className="space-y-3 font-sans"><h3 className={part}>{account.theory ? "The old stories it is compared with" : "Where this comes from"}</h3>{origins.map((w) => <WorkCard key={w.id} work={w} sources={sources} />)}</section>}
            <section className="space-y-1.5 border-t border-[var(--limestone-line)] pt-4 font-sans">
              <h3 className="text-sm font-medium">Read the sources</h3>
              <Cites cites={[...account.cites, ...account.more.cites]} sources={sources} className="text-sm" />
            </section>
          </div>
        </Modal>
      )}
    </>
  );
}
