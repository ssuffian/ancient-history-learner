import { ChevronDown } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { Follower } from "@/lib/torah/schema";
import { cn } from "@/lib/utils";
import { Cites, type SourceNames } from "./Cites";
import { Words } from "./Words";

export interface FollowerLinks { label: string; href: string }
interface Props { people: Follower[]; links: Record<string, FollowerLinks[]>; sources: SourceNames }

const LINE = "border-[var(--voice-christian)]";

/** `color` marks the religion. `jump` is said beside a tie whose basis is "later". */
export function Person({ p, links, sources, color = "var(--voice-christian)", jump = "not in the Bible" }: { p: Follower; links: FollowerLinks[]; sources: SourceNames; color?: string; jump?: string }) {
  return (
    <details id={p.id} style={{ "--ink": color } as CSSProperties} className="group scroll-mt-4 rounded-md border border-[var(--limestone-line)] bg-card open:border-[var(--ink)]">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 px-3.5 py-2.5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 space-y-0.5">
          {p.tie && <span className="block text-sm text-[var(--ink)]">{p.tie}{p.basis === "later" && <span className="text-foreground/70"> · {jump}</span>}</span>}
          <span className="block font-display text-xl leading-tight font-semibold">{p.title ?? p.name}</span>
          <span className="block leading-snug text-foreground/85">{p.line}</span>
        </span>
        <ChevronDown aria-hidden className="mt-1 size-5 shrink-0 text-foreground/60 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-3 border-t border-[var(--limestone-line)] px-3.5 py-3">
        <p className="text-sm font-semibold">{p.when}.</p>
        <p className="max-w-2xl leading-relaxed"><Words text={p.text} /></p>
        {links.length > 0 && <p className="text-sm">See also: {links.map((l, i) => <span key={l.href}>{i > 0 && ", "}<Link href={l.href} className="text-lapis underline underline-offset-2">{l.label}</Link></span>)}</p>}
        <Cites cites={p.cites} sources={sources} />
      </div>
    </details>
  );
}

/** The people below one person, each on a branch. A dashed branch is a tie that only later writers report. */
function Branch({ list, ...rest }: Props & { list: Follower[] }) {
  if (list.length === 0) return null;
  return (
    <ul className="ml-3 sm:ml-6">
      {list.map((p, i) => (
        <li key={p.id} className="relative pt-3 pl-4 sm:pl-7">
          <span aria-hidden className={cn("absolute top-0 left-0 border-l-2", LINE, i === list.length - 1 ? "h-9" : "h-full")} />
          <span aria-hidden className={cn("absolute top-9 left-0 w-4 border-t-2 sm:w-7", LINE, p.basis === "later" && "border-dashed")} />
          <Person p={p} links={rest.links[p.id] ?? []} sources={rest.sources} />
          <Branch {...rest} list={rest.people.filter((x) => x.from === p.id)} />
        </li>
      ))}
    </ul>
  );
}

export function FollowerTree(props: Props) {
  const { people, links, sources } = props;
  const john = people.find((p) => !p.from)!;
  const jesus = people.find((p) => p.id === "jesus")!;
  const card = (p: Follower) => <Person p={p} links={links[p.id] ?? []} sources={sources} />;
  return (
    <div className="max-w-3xl">
      {card(john)}
      <span aria-hidden className={cn("ml-6 block h-5 w-0 border-l-2", LINE)} />
      {card(jesus)}
      {([["knew", "People who knew him"], ["after", "Paul, who never met him in his lifetime"]] as const).map(([group, title]) => (
        <section key={group} aria-labelledby={group} className="pt-8">
          <h2 id={group} className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
          <Branch {...props} list={people.filter((p) => p.group === group)} />
        </section>
      ))}
    </div>
  );
}
