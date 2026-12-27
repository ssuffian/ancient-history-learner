"use client";

import { useState } from "react";
import type { Account } from "@/lib/torah/schema";
import { Cites, type SourceNames } from "./Cites";
import { Modal } from "./Modal";
import { VoiceMark } from "./VoiceMark";

/** The whole explanation of one telling: what Genesis says, what this adds, and why it matters. */
export function AccountMore({ account, sources }: { account: Account; sources: SourceNames }) {
  const [open, setOpen] = useState(false);
  if (!account.more) return null;
  const part = "font-display text-lg font-semibold";
  return (
    <>
      <button type="button" aria-label={`Read more about “${account.title}”`} aria-haspopup="dialog" onClick={() => setOpen(true)} className="min-h-9 rounded-full border border-foreground/40 px-3 text-sm font-medium hover:border-foreground">
        Read more
      </button>
      {open && (
        <Modal title={account.title} onClose={() => setOpen(false)}>
          <div className="space-y-6 font-prose text-lg leading-relaxed">
            <VoiceMark voice={account.voice} className="font-sans" />
            <section className="space-y-1.5"><h3 className={part}>What Genesis says</h3><p>{account.more.genesis}</p></section>
            <section className="space-y-3"><h3 className={part}>How it is told here</h3>{account.more.telling.map((p) => <p key={p}>{p}</p>)}</section>
            {account.matters && <section className="space-y-1.5"><h3 className={part}>Why it matters</h3><p>{account.matters}</p></section>}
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
