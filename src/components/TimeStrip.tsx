import { Fragment } from "react";
import Link from "next/link";
import type { Graph } from "@/lib/graph";
import type { TimeContext } from "@/lib/projections/time-context";
import { EraChip } from "./EraChip";
import { EntityLink } from "./EntityLink";

/**
 * One quiet line under the profile header that places an entity in time:
 *
 *   [era chip] · ~160 years before Jesus · contemporary with X, Y · see this
 *   moment on the timeline →
 *
 * It answers the questions a bare profile never does ("how long before Jesus
 * was this?"). Renders NOTHING when `context` is null — an entity with no
 * resolvable dates gets no strip, so we never invent precision. The anchor
 * deltas are computed (not authored) and read as plain prose, carrying no claim
 * badges — they are orientation, not assertions about the record.
 */
export function TimeStrip({
  context,
  graph,
}: {
  context: TimeContext | null;
  graph: Graph;
}) {
  if (!context) return null;
  const { era, anchors, contemporaries, midpoint } = context;

  const segments: React.ReactNode[] = [];

  if (era) {
    segments.push(<EraChip key="era" era={era} />);
  }

  for (const a of anchors) {
    segments.push(
      <span key={`anchor-${a.id}`} className="whitespace-nowrap">
        {a.deltaText}
      </span>,
    );
  }

  if (contemporaries.length > 0) {
    segments.push(
      <span key="contemporaries">
        contemporary with{" "}
        {contemporaries.map((c, i) => (
          <Fragment key={c.id}>
            {i > 0 && ", "}
            <EntityLink id={c.id} name={c.name} graph={graph} />
          </Fragment>
        ))}
      </span>,
    );
  }

  segments.push(
    <Link
      key="timeline"
      href={`/timeline?at=${midpoint}`}
      className="whitespace-nowrap text-lapis underline underline-offset-2"
    >
      see this moment on the timeline →
    </Link>,
  );

  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 font-prose text-sm text-foreground/60">
      {segments.map((seg, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <span aria-hidden className="text-foreground/30">
              ·
            </span>
          )}
          {seg}
        </Fragment>
      ))}
    </p>
  );
}
