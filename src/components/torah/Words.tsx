"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Word } from "@/lib/torah/schema";
import { splitWords } from "@/lib/torah/glossary";
import { Modal } from "./Modal";

const Glossary = createContext<Word[]>([]);

export function GlossaryProvider({ words, children }: { words: Word[]; children: ReactNode }) {
  return <Glossary value={words}>{children}</Glossary>;
}

function Tap({ word, children }: { word: Word; children: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="inline text-left underline decoration-foreground/50 decoration-dotted decoration-1 underline-offset-4 hover:decoration-solid">
        {children}
      </button>
      {open && <Modal title={word.term} onClose={() => setOpen(false)}><p className="font-prose text-lg leading-relaxed text-foreground">{word.text}</p></Modal>}
    </>
  );
}

/** Text in which glossary words can be tapped, each the first time it appears. */
export function Words({ text }: { text: string }) {
  const words = useContext(Glossary);
  const parts = useMemo(() => splitWords(text, words), [text, words]);
  return <>{parts.map((p, i) => (p.word ? <Tap key={i} word={p.word}>{p.text}</Tap> : p.text))}</>;
}
