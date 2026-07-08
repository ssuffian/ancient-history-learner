import Link from "next/link";
import type { Graph } from "@/lib/graph";
import type { Profile } from "@/lib/projections/types";
import { ClaimList } from "./ClaimList";
import { SourceList } from "./SourceList";
import { MiniTimeline } from "./MiniTimeline";

/**
 * The right-rail Claims/Sources/Timeline stack shared by all four profile
 * page types (person, people, place, event). Claims and Sources are gated on
 * non-empty content; Timeline is gated the same way EXCEPT on the event page
 * (pass `eventsTimelineCta`), where the section always renders — with its
 * "Meanwhile, elsewhere →" portal link — even when there is no mini-timeline
 * content, so the CTA stays reachable.
 */
export function ProfileRail({
  profile,
  graph,
  timelineHeading = "Timeline",
  timelineSubtitle,
  eventsTimelineCta,
}: {
  profile: Profile;
  graph: Graph;
  timelineHeading?: string;
  timelineSubtitle?: string;
  /** Event page only: renders the Timeline section unconditionally, with a
   *  "Meanwhile, elsewhere →" link to this midpoint year. */
  eventsTimelineCta?: { midpoint: number };
}) {
  const showTimeline = Boolean(eventsTimelineCta) || profile.miniTimeline.length > 0;

  return (
    <aside className="space-y-8 lg:sticky lg:top-8 lg:self-start">
      {profile.claims.length > 0 && (
        <section className="rounded-sm border border-[var(--limestone-line)] bg-background/40 p-5">
          <h2 className="eyebrow mb-4">Claims</h2>
          <ClaimList claims={profile.claims} />
        </section>
      )}
      {profile.sources.length > 0 && (
        <section className="rounded-sm border border-[var(--limestone-line)] bg-background/40 p-5">
          <h2 className="eyebrow mb-4">Sources</h2>
          <SourceList sources={profile.sources} />
        </section>
      )}
      {showTimeline && (
        <section className="rounded-sm border border-[var(--limestone-line)] bg-background/40 p-5">
          {timelineSubtitle ? (
            <>
              <h2 className="eyebrow mb-1">{timelineHeading}</h2>
              <p className="mb-4 font-prose text-xs italic text-foreground/55">
                {timelineSubtitle}
              </p>
            </>
          ) : (
            <h2 className="eyebrow mb-4">{timelineHeading}</h2>
          )}
          {profile.miniTimeline.length > 0 && (
            <MiniTimeline items={profile.miniTimeline} graph={graph} />
          )}
          {/* Events-only: this CTA (and, above, the section wrapper itself) renders even when miniTimeline is empty — the other three profile types gate the whole section on non-empty content instead. */}
          {eventsTimelineCta && (
            <Link
              href={`/timeline?at=${eventsTimelineCta.midpoint}`}
              className="mt-4 inline-flex items-center gap-1 font-prose text-sm text-lapis underline underline-offset-2"
            >
              Meanwhile, elsewhere →
            </Link>
          )}
        </section>
      )}
    </aside>
  );
}
