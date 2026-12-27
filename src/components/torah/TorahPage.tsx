import type { ReactNode } from "react";
import { VoiceSwitch } from "./VoiceSwitch";

/** The frame shared by the Torah pages: title, one-line purpose, and the filter. */
export function TorahPage({ title, intro, filter = true, children }: {
  title: string; intro: string; filter?: boolean; children: ReactNode;
}) {
  return (
    <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:py-14">
      <header className="space-y-6">
        <div className="space-y-3">
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">{title}</h1>
          <p className="max-w-2xl font-prose text-xl leading-relaxed text-foreground/85">{intro}</p>
        </div>
        {filter && <VoiceSwitch />}
      </header>
      {children}
    </main>
  );
}
