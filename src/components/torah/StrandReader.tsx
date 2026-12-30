"use client";

import { useState } from "react";
import type { StrandRun } from "@/lib/torah/strands";
import { cn } from "@/lib/utils";
import { Modal } from "./Modal";

const EDGE = ["border-lapis", "border-bronze"];

/** Reads one account straight through, or both as they stand in the Torah. `about` names the text and whose division it is. */
export function StrandReader({ runs, accounts, about }: {
  runs: StrandRun[]; accounts: { id: string; name: string; known: string }[]; about: { title: string; words: string; follows: string };
}) {
  const [view, setView] = useState<string>();
  const views = [...accounts.map((a) => ({ id: a.id, label: a.name })), { id: "both", label: "Woven together" }];
  const button = "min-h-9 rounded-full border px-3 text-sm";
  return (
    <div className="space-y-2">
      <p className="font-medium">Read the text itself</p>
      <div className="flex flex-wrap gap-2">
        {views.map((v) => (
          <button key={v.id} type="button" aria-haspopup="dialog" onClick={() => setView(v.id)} className={cn(button, "border-foreground/40 hover:border-foreground")}>{v.label}</button>
        ))}
      </div>
      {view && (
        <Modal title={about.title} onClose={() => setView(undefined)}>
          <div className="space-y-5">
            <div role="group" aria-label="Which account" className="flex flex-wrap gap-2">
              {views.map((v) => (
                <button
                  key={v.id} type="button" aria-pressed={view === v.id} onClick={() => setView(v.id)}
                  className={cn(button, view === v.id ? "border-foreground bg-foreground text-background" : "border-[var(--limestone-line)]")}
                >{v.label}</button>
              ))}
            </div>
            <div className="space-y-5">
              {runs.filter((r) => view === "both" || r.in === view).map((r) => {
                const i = accounts.findIndex((a) => a.id === r.in);
                return (
                  <div key={`${r.in}-${r.lines[0].n}-${r.lines[0].text.slice(0, 12)}`} className={cn("border-l-4 pl-4", EDGE[i])}>
                    {view === "both" && <p className="pb-1 text-xs font-medium text-foreground/70">{accounts[i].name}</p>}
                    <p className="font-prose text-lg leading-relaxed">
                      {r.lines.map((l) => <span key={`${l.n}${l.text.slice(0, 8)}`}><span className="mr-1.5 font-sans text-xs text-foreground/65">{l.n}</span>{l.text}{" "}</span>)}
                    </p>
                  </div>
                );
              })}
            </div>
            <p className="border-t border-[var(--limestone-line)] pt-3 text-sm text-foreground/70">
              The words are {about.words} in the 1917 Jewish Publication Society translation. Nothing is left out. {about.follows}
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}
