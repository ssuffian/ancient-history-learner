import Link from "next/link";
import { YearChip } from "@/components/YearChip";
import {
  answeredCount,
  type ThresholdedAnswer,
  type ThresholdedMoment,
} from "@/lib/projections/timeline-window";

/**
 * The "Meanwhile" answer board. Given a moment cursor's year (as resolved by
 * `meanwhileAt` and filtered through the honesty threshold), it shows, per
 * lane, what was happening at that instant: an event in progress, the nearest
 * event WITHIN living memory of the cursor, or silence in the record.
 *
 * Rendered directly beneath the timeline so the cards read as an answer to the
 * cursor the reader just dropped, not as marginalia hundreds of pixels away.
 */
export function MeanwhilePanel({
  answer,
  highlight,
}: {
  answer: ThresholdedAnswer;
  /** Briefly ring the panel after the reader drops a new cursor. */
  highlight?: boolean;
}) {
  const answered = answeredCount(answer);
  const total = answer.lanes.length;
  return (
    <section
      id="meanwhile-panel"
      aria-label="Meanwhile"
      data-highlight={highlight ? "" : undefined}
      className={
        "scroll-mt-6 space-y-4 rounded-sm border border-limestone-line bg-background p-4 shadow-lg " +
        "transition-shadow duration-500 data-[highlight]:ring-2 data-[highlight]:ring-lapis"
      }
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-display text-xl font-medium">
          Meanwhile, in <YearChip year={answer.atYear} />…
        </h2>
        <p className="eyebrow text-foreground/60">
          {answered} of {total} {total === 1 ? "lane" : "lanes"} answered
        </p>
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {answer.lanes.map((lane) => (
          <li
            key={lane.laneId}
            className="rounded-sm border border-limestone-line bg-card p-3 text-sm"
          >
            <p className="eyebrow mb-1.5">{lane.laneName}</p>
            <Moment moment={lane.moment} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function EventName({ id, name }: { id: string; name: string }) {
  return (
    <Link
      href={`/events/${id}`}
      className="font-prose font-medium text-lapis underline-offset-2 hover:underline"
    >
      {name}
    </Link>
  );
}

function Range({ from, to }: { from: number; to: number }) {
  if (from === to) return <YearChip year={from} />;
  return (
    <span className="inline-flex items-center gap-1">
      <YearChip year={from} />
      <span aria-hidden>–</span>
      <YearChip year={to} />
    </span>
  );
}

function Moment({ moment }: { moment: ThresholdedMoment }) {
  if (moment.state === "quiet") {
    return <p className="font-prose italic text-muted-foreground">The sources go quiet.</p>;
  }

  if (moment.state === "silent") {
    // The lane HAS events, but none within living memory of the cursor. We say
    // so plainly rather than pointing centuries away.
    return (
      <p className="font-prose italic text-muted-foreground">The sources are quiet here.</p>
    );
  }

  if (moment.state === "during") {
    return (
      <div className="space-y-1.5">
        <p>
          <EventName id={moment.eventId} name={moment.name} />{" "}
          <span className="text-muted-foreground">— happening now</span>
        </p>
        <Range from={moment.from} to={moment.to} />
      </div>
    );
  }

  // nearest, within the honesty threshold.
  const when =
    moment.direction === "before"
      ? `${moment.gap} ${moment.gap === 1 ? "year" : "years"} earlier`
      : `${moment.gap} ${moment.gap === 1 ? "year" : "years"} later`;
  return (
    <div className="space-y-1.5">
      <p>
        <EventName id={moment.eventId} name={moment.name} />{" "}
        <span className="text-muted-foreground">— {when}</span>
      </p>
      <Range from={moment.from} to={moment.to} />
    </div>
  );
}
