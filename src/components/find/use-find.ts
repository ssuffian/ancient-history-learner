"use client";

import { useEffect, useMemo, useState } from "react";
import { find, type Result } from "@/lib/find/match";
import { closest, isQuestion } from "@/lib/find/meaning";
import type { Entry, SceneText } from "@/lib/find/types";

const kept = new Map<string, Promise<unknown>>();
function load<T>(file: string): Promise<T> {
  let p = kept.get(file) as Promise<T> | undefined;
  if (!p) {
    p = fetch(`/find/${file}`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
    // A failed load is forgotten, so that the next try starts again.
    p.catch(() => kept.delete(file));
    kept.set(file, p);
  }
  return p;
}
function useFile<T>(file: string, wanted: boolean) {
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!wanted) return;
    let on = true;
    load<T>(file).then((d) => { if (on) { setData(d); setFailed(false); } }, () => { if (on) setFailed(true); });
    return () => { on = false; };
  }, [file, wanted]);
  return { data, failed };
}
/** What the site can explain, fetched the first time it is wanted. */
export const useEntries = (wanted: boolean) => useFile<Entry[]>("answers.json", wanted);
export const useScenes = (wanted: boolean) => useFile<SceneText[]>("scenes.json", wanted);

type Near = Record<string, number>;
const asked = new Map<string, Promise<Near | undefined>>();
/** Asks our server which pages are closest in meaning. Gives nothing when it cannot say, and the words alone decide. */
function ask(q: string) {
  let p = asked.get(q);
  if (!p) {
    p = fetch(`/api/nearest?q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(6000) })
      .then(async (r) => (r.ok ? (Object.fromEntries(((await r.json()) as { near: [string, number][] }).near) as Near) : undefined))
      .catch(() => undefined);
    void p.then((n) => { if (!n) asked.delete(q); });
    asked.set(q, p);
  }
  return p;
}
export interface Answers extends Result {
  /** The hits are not called this. They are the pages that come closest to a question. */
  close?: boolean;
  /** The closest pages are still being looked up. */
  waiting?: boolean;
}
/** The answers to what someone typed: by name when something has that name, and by meaning when it is a question. */
export function useAnswers(entries: Entry[] | undefined, q: string, limit: number): Answers | undefined {
  const named = useMemo(() => (entries && q ? find(entries, q, limit) : undefined), [entries, q, limit]);
  const question = named !== undefined && isQuestion(q, named);
  const [near, setNear] = useState<{ q: string; near?: Near }>();
  useEffect(() => {
    if (!question) return;
    let on = true;
    // Wait for a pause in the typing.
    const timer = setTimeout(() => void ask(q).then((n) => { if (on) setNear({ q, near: n }); }), 350);
    return () => { on = false; clearTimeout(timer); };
  }, [q, question]);
  return useMemo(() => {
    if (!question || !entries) return named;
    const done = near?.q === q;
    return { hits: closest(entries, q, done ? near.near : undefined, Math.min(limit, 10)), close: true, waiting: !done };
  }, [entries, q, limit, named, question, near]);
}
