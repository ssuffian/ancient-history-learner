"use client";

import { useSyncExternalStore } from "react";
import { asFilter, type Filter } from "./voices";

const KEY = "voice";
const listeners = new Set<() => void>();
let current: Filter | undefined;

function remembered(): Filter | undefined {
  try { return asFilter(sessionStorage.getItem(KEY)); } catch { return undefined; }
}

function read(): Filter {
  if (current === undefined) {
    const linked = new URLSearchParams(window.location.search).get(KEY);
    current = (linked === null ? remembered() : asFilter(linked)) ?? "all";
  }
  return current;
}

export function setVoice(next: Filter) {
  current = next;
  try { sessionStorage.setItem(KEY, next); } catch { /* private mode: the choice lasts for this page */ }
  listeners.forEach((l) => l());
}

/**
 * Keep the address bar in step, so a copied link opens the same view. The state
 * must be null: Next.js skips calls that carry its own state, and its router
 * would then disagree with the address bar.
 */
export function writeVoiceToUrl(filter: Filter) {
  const url = new URL(window.location.href);
  if (filter === "all") url.searchParams.delete(KEY);
  else url.searchParams.set(KEY, filter);
  if (url.href !== window.location.href) window.history.replaceState(null, "", url);
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export const useVoice = (): Filter => useSyncExternalStore(subscribe, read, () => "all");
