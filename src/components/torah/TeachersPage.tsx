import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { TEACHER_TABS, type TeacherTab } from "@/lib/torah/teacher-tabs";
import { OpenFromHash } from "./OpenFromHash";
import { TorahPage } from "./TorahPage";

/** The frame of the three pages of teachers and followers: what they share, the tabs, then one religion’s people. */
export function TeachersPage({ on, title, intro, children }: { on: TeacherTab; title: string; intro: string; children: ReactNode }) {
  return (
    <TorahPage title="Teachers and followers" intro="How three religions passed on what they teach, from one person to the next: Judaism, Christianity and Islam. These are not family trees." filter={false}>
      <OpenFromHash />
      <nav aria-label="Which religion’s teachers" className="flex flex-wrap gap-2">
        {TEACHER_TABS.map(({ id, label, href }) => (
          <Link key={id} href={href} aria-current={on === id ? "page" : undefined} className={cn("inline-flex min-h-10 items-center rounded-full border px-4 font-medium", on === id ? "border-foreground bg-foreground text-background" : "border-foreground/40 hover:border-foreground")}>{label}</Link>
        ))}
      </nav>
      <div className="max-w-2xl space-y-3">
        <h2 className="font-display text-3xl font-semibold tracking-tight">{title}</h2>
        <p className="font-prose text-lg leading-relaxed text-foreground/85">{intro}</p>
      </div>
      {children}
    </TorahPage>
  );
}
