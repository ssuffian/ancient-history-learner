import type { Podcast } from "@/lib/torah/schema";
import { Headphones } from "lucide-react";
import { shortDate } from "@/lib/torah/calendar";

/** Episodes of Data Over Dogma that cover the same verses. Shows nothing when there are none. */
export function Podcasts({ episodes }: { episodes: Podcast[] }) {
  if (episodes.length === 0) return null;
  return (
    <section aria-labelledby="podcasts" className="max-w-2xl space-y-3">
      <div className="space-y-1">
        <h2 id="podcasts" className="minor">Relevant podcasts</h2>
        <p className="text-sm text-foreground/70">From Data Over Dogma, with Bible scholar Dan McClellan and co-host Dan Beecher.</p>
      </div>
      <ul className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
        {episodes.map((e) => (
          <li key={e.url} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 py-3">
            <Headphones className="mt-0.5 size-5 text-foreground/60" aria-hidden />
            <div className="space-y-0.5">
              <h3><a href={e.url} target="_blank" rel="noreferrer" className="font-medium hover:underline">{e.title}</a> <span className="text-sm whitespace-nowrap text-foreground/65">{e.minutes} minutes</span></h3>
              <p className="text-sm leading-relaxed text-foreground/75">{e.about} {shortDate(e.date)}, {e.date.slice(0, 4)}.</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
