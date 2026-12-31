"use client";

import { useSyncExternalStore } from "react";
import { EMPTY, parseStudy, writeStudy, type Study } from "./study";

export const KEY = "canaan-study";
/** `full`: the browser would not keep it. `unreadable`: what was stored could not be read, and a copy was set aside. */
interface State { study: Study; trouble?: "full" | "unreadable" }

const START: State = { study: EMPTY };
const listeners = new Set<() => void>();
let raw: string | null | undefined;
let state = START;
/** Holds the study when the browser refuses to store it, until the page is closed. */
let unkept = false;

function read(): State {
  if (unkept) return state;
  let now: string | null;
  try { now = localStorage.getItem(KEY); } catch { return state; }
  if (now === raw) return state;
  raw = now;
  const study = now === null ? EMPTY : parseStudy(now);
  if (!study) try { localStorage.setItem(`${KEY}-unreadable`, now!); } catch { /* the first copy is still there until the next save */ }
  return (state = study ? { study } : { study: EMPTY, trouble: "unreadable" });
}

/** Works from what is stored now, so that a second tab does not undo the first. */
export function update(change: (s: Study) => Study) {
  const { study, trouble } = read();
  const next = change(study);
  if (next === study) return;
  const text = writeStudy(next);
  try {
    localStorage.setItem(KEY, text);
    raw = text;
    unkept = false;
    state = { study: next, trouble: trouble === "full" ? undefined : trouble };
  } catch {
    unkept = true;
    state = { study: next, trouble: "full" };
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => { listeners.delete(l); window.removeEventListener("storage", l); };
}

export const useStudy = (): State => useSyncExternalStore(subscribe, read, () => START);
