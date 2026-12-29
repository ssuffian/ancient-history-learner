"use client";

import { useEffect, useState } from "react";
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
