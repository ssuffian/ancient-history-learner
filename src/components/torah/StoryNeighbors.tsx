import Link from "next/link";
import type { LineStop } from "@/lib/torah/line";

function Stop({ stop, dir }: { stop?: LineStop; dir: "Before" | "Next" }) {
  if (!stop) return <span />;
  const body = (
    <>
      <span className="eyebrow block">{dir === "Before" ? "← Before" : "Next →"}</span>
      <span className="font-display text-lg font-semibold">{stop.title}</span>
    </>
  );
  return stop.ready
    ? <Link href={`/stories/${stop.id}`} className="block h-full rounded-sm border border-foreground/40 px-4 py-3 hover:border-foreground hover:bg-foreground/5">{body}</Link>
    : <span className="block text-foreground/70">{body}<span className="block text-sm">Not written yet</span></span>;
}

/** The stories on either side, on the one line from Creation to 70 CE. */
export function StoryNeighbors({ before, after }: { before?: LineStop; after?: LineStop }) {
  return (
    <div className="grid grid-cols-2 gap-6">
      <Stop stop={before} dir="Before" />
      <div className="text-right"><Stop stop={after} dir="Next" /></div>
    </div>
  );
}
