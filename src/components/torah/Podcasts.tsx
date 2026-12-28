import type { Podcast } from "@/lib/torah/schema";
import { shortDate } from "@/lib/torah/calendar";

/** Episodes of Data Over Dogma that cover the same verses. Shows nothing when there are none. */
export function Podcasts({ episodes }: { episodes: Podcast[] }) {
  if (episodes.length === 0) return null;
  return (
    <section aria-labelledby="podcasts" className="max-w-2xl space-y-4">
      <div className="space-y-1">
        <h2 id="podcasts" className="font-display text-2xl font-semibold tracking-tight">Relevant podcasts</h2>
        <p className="text-sm text-foreground/70">From Data Over Dogma, with Bible scholar Dan McClellan and co-host Dan Beecher.</p>
      </div>
      <ul className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
        {episodes.map((e) => (
          <li key={e.url} className="space-y-1 py-4">
            <h3><a href={e.url} className="font-display text-xl font-semibold text-lapis underline underline-offset-2">{e.title}</a></h3>
            <p className="font-prose text-lg leading-snug">{e.about}</p>
            <p className="text-sm text-foreground/70">{shortDate(e.date)}, {e.date.slice(0, 4)} · {e.minutes} minutes</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
