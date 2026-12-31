"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Word } from "@/lib/torah/schema";
import { splitWords } from "@/lib/torah/glossary";
import { SaveButton } from "@/components/study/SaveButton";
import { Modal } from "./Modal";

const Glossary = createContext<Word[]>([]);

export function GlossaryProvider({ words, children }: { words: Word[]; children: ReactNode }) {
  return <Glossary value={words}>{children}</Glossary>;
}

const HEBREW = /([\u0590-\u05FF]+(?:\s[\u0590-\u05FF]+)*)/;
/** Text with any Hebrew in it marked, so it is shown and read aloud correctly. */
export function Hebrew({ text }: { text: string }) {
  return <>{text.split(HEBREW).map((s, i) => (i % 2 ? <span key={i} lang="he" dir="rtl" className="whitespace-nowrap font-serif">{s}</span> : s))}</>;
}

function Tap({ word, children }: { word: Word; children: string }) {
  const [open, setOpen] = useState(false);
  // No link to the page the reader is already on.
  const here = usePathname()?.replace(/\.html$/, "");
  const more = word.more && word.more.href !== here ? word.more : undefined;
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="inline text-left underline decoration-foreground/50 decoration-dotted decoration-1 underline-offset-4 hover:decoration-solid">
        {children}
      </button>
      {open && <Modal title={word.term} onClose={() => setOpen(false)}><div className="space-y-2 text-foreground">{word.hebrew && <p lang="he" dir="rtl" className="text-left font-serif text-3xl">{word.hebrew}</p>}<p className="font-prose text-lg leading-relaxed"><Hebrew text={word.text} /></p>{more && <p><Link href={more.href} onClick={() => setOpen(false)} className="text-lapis underline underline-offset-2">Read more: {more.label}</Link></p>}<SaveButton wide item={{ href: `/search?q=${encodeURIComponent(word.term)}`, kind: "Word", title: word.term, text: word.text }} /></div></Modal>}
    </>
  );
}

/** Text in which glossary words can be tapped, each the first time it appears. */
export function Words({ text }: { text: string }) {
  const words = useContext(Glossary);
  const parts = useMemo(() => splitWords(text, words), [text, words]);
  return <>{parts.map((p, i) => (p.word ? <Tap key={i} word={p.word}>{p.text}</Tap> : <Hebrew key={i} text={p.text} />))}</>;
}
