import Link from "next/link";
import type { MeanwhileAnswer, LaneMoment } from "@/lib/projections/types";
import { YearChip } from "@/components/YearChip";

/**
 * The "Meanwhile" answer board. Given a moment cursor's year (as resolved by
 * `meanwhileAt`), it shows, per lane, what was happening at that instant:
 * an event in progress, the nearest event, or silence in the record.
 *
 * Rendered on the limestone page beneath the basalt tablet so the cards read as
 * marginalia to the inscription rather than more of the tablet itself.
 */
export function MeanwhilePanel({ answer }: { answer: MeanwhileAnswer }) {
  return (
    <section
      id="meanwhile-panel"
      aria-label="Meanwhile"
      className="scroll-mt-6 space-y-4 rounded-sm border border-limestone-line bg-background/40 p-4"
    >
      <h2 className="font-display text-xl font-medium">
        Meanwhile, in <YearChip year={answer.atYear} />…
      </h2>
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

function Moment({ moment }: { moment: LaneMoment }) {
  if (moment.state === "quiet") {
    return (
      <p className="font-prose italic text-muted-foreground">The sources go quiet.</p>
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

  // nearest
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
