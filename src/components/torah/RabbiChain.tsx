import type { Follower } from "@/lib/torah/schema";
import { cn } from "@/lib/utils";
import { type FollowerLinks, Person } from "./FollowerTree";
import type { SourceNames } from "./Cites";

/** The parts of the chain, by the `group` that opens each one. */
const PARTS: Partial<Record<NonNullable<Follower["group"]>, { title: string; text: string }>> = {
  start: { title: "From Moses to the Temple", text: "This part cannot be checked. It covers about a thousand years, and it is the rabbis’ own account." },
  pairs: { title: "The pairs", text: "From here on the rabbis name every generation. They call the first five the pairs." },
  temple: { title: "After the Temple", text: "Rome burned the Temple in Jerusalem in 70 CE. Jews could no longer bring offerings, so study and prayer moved to the center." },
  books: { title: "The teaching becomes books", text: "First comes the Mishnah, a book of laws, and then the Talmud, which is the long debate about it." },
  now: { title: "Down to today", text: "The chain now goes in many directions. These are two points on it." },
};
const LINE = "border-[var(--voice-jewish)]";

/** One line straight down the page, with the few side branches set in. Nesting fifteen steps would not fit a phone. */
export function RabbiChain({ people, links, sources }: { people: Follower[]; links: Record<string, FollowerLinks[]>; sources: SourceNames }) {
  const card = (p: Follower) => <Person p={p} links={links[p.id] ?? []} sources={sources} color="var(--voice-jewish)" jump="a jump in the chain" />;
  const line = people.filter((p) => !p.side);
  return (
    <ol className="max-w-3xl">
      {line.map((p) => {
        const part = p.group && PARTS[p.group];
        const beside = people.filter((x) => x.side && x.from === p.id);
        return (
          <li key={p.id}>
            {part && (
              <div className={cn("space-y-1", p.from && "pt-8 pb-3", !p.from && "pb-4")}>
                <h2 id={`part-${p.group}`} className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">{part.title}</h2>
                <p className="leading-relaxed text-foreground/85">{part.text}</p>
              </div>
            )}
            {p.from && <span aria-hidden className={cn("ml-6 block h-6 w-0 border-l-2", LINE, p.basis === "later" && "border-dashed")} />}
            {card(p)}
            {beside.length > 0 && (
              <ul className="ml-6">
                {beside.map((x) => (
                  <li key={x.id} className="relative pt-3 pl-5 sm:pl-8">
                    <span aria-hidden className={cn("absolute top-0 left-0 h-full border-l-2", LINE)} />
                    <span aria-hidden className={cn("absolute top-9 left-0 w-5 border-t-2 sm:w-8", LINE)} />
                    {card(x)}
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
