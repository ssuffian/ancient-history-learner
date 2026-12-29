import type { ReactNode } from "react";
import { OpenFromHash } from "./OpenFromHash";
import { TorahPage } from "./TorahPage";

/** The frame of the three pages of teachers and followers: what they share, the tabs, then one religion’s people. */
export function TeachersPage({ on, title, intro, children }: { on: string; title: string; intro: string; children: ReactNode }) {
  return (
    <TorahPage title="Teachers and followers" intro="How three religions passed on what they teach, from one person to the next: Judaism, Christianity and Islam. These are not family trees." tab={on} filter={false}>
      <OpenFromHash />
      <div className="max-w-2xl space-y-3">
        <h2 className="font-display text-3xl font-semibold tracking-tight">{title}</h2>
        <p className="font-prose text-lg leading-relaxed text-foreground/85">{intro}</p>
      </div>
      {children}
    </TorahPage>
  );
}
