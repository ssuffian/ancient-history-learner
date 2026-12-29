import type { ReactNode } from "react";
import { SectionTabs } from "./SectionTabs";
import { VoiceSwitch } from "./VoiceSwitch";

/** The frame shared by the Torah pages: title, one-line purpose, the tabs of its menu item (`tab` is its own address), and the filter. */
export function TorahPage({ title, intro, tab, filter = true, children }: {
  title: string; intro: string; tab?: string; filter?: boolean; children: ReactNode;
}) {
  return (
    <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:py-14">
      <header className="space-y-6">
        <div className="space-y-3">
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">{title}</h1>
          <p className="max-w-2xl font-prose text-xl leading-relaxed text-foreground/85">{intro}</p>
        </div>
        {tab && <SectionTabs on={tab} />}
        {filter && <VoiceSwitch />}
      </header>
      {children}
    </main>
  );
}
