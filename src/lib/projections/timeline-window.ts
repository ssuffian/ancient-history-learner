/**
 * Timeline VIEW helpers — pure functions the client board leans on to open on
 * something useful, collapse dead space, avoid overprinting labels, and answer
 * a moment honestly. These are deliberately kept OUT of `build.ts`: they are
 * view-layout concerns, not part of the RDF→projection boundary, and the
 * projection builder (and its `meanwhileAt` engine) are owned elsewhere. Given
 * the same inputs they always return the same output (no I/O, no randomness).
 */
import type {
  LaneMoment,
  MeanwhileAnswer,
  TimelineLane,
  TimelineProjection,
} from "./types";

export interface Window {
  from: number;
  to: number;
}

/** Resolve an event's active [from,to] under an optional framework. */
function eventRange(
  ev: { from: number; to: number; byFramework?: Record<string, { from: number; to: number }> },
  framework?: string | null,
): { from: number; to: number } {
  if (framework && ev.byFramework?.[framework]) return ev.byFramework[framework];
  return { from: ev.from, to: ev.to };
}

/**
 * The DEFAULT viewport: the whole corpus extent — earliest event start to
 * latest event end under the active framework. This is what makes the board
 * "never open empty": the initial window is guaranteed to contain every event.
 * Returns `null` when the corpus has no events (the caller falls back to a
 * placeholder domain rather than dividing by zero).
 */
export function defaultWindow(
  timeline: TimelineProjection,
  framework?: string | null,
): Window | null {
  if (timeline.events.length === 0) return null;
  let from = Infinity;
  let to = -Infinity;
  for (const ev of timeline.events) {
    const r = eventRange(ev, framework);
    if (r.from < from) from = r.from;
    if (r.to > to) to = r.to;
  }
  return { from, to };
}

/**
 * Greedy interval-partitioning. Given a list of `[from,to]` intervals (in ANY
 * unit — years for the honest model, pixels for label-collision layout), assign
 * each to the LOWEST row index on which it does not overlap an interval already
 * placed there. Returns row indices parallel to the input (input order is
 * preserved; the greedy pass runs over a `from`-sorted copy). Two intervals
 * share a row only when one strictly ends before the other begins.
 */
export function assignRows(intervals: { from: number; to: number }[]): number[] {
  const order = intervals
    .map((iv, i) => ({ iv, i }))
    .sort((a, b) => a.iv.from - b.iv.from || a.i - b.i);

  const rowEnds: number[] = []; // rowEnds[r] = the `to` of the last interval on row r
  const out = new Array<number>(intervals.length);

  for (const { iv, i } of order) {
    let placed = -1;
    for (let r = 0; r < rowEnds.length; r++) {
      if (iv.from > rowEnds[r]) {
        placed = r;
        break;
      }
    }
    if (placed === -1) {
      placed = rowEnds.length;
      rowEnds.push(iv.to);
    } else {
      rowEnds[placed] = iv.to;
    }
    out[i] = placed;
  }
  return out;
}

export interface ActiveLane extends TimelineLane {
  /** How many of the passed events fall in the window for this lane. */
  count: number;
}

/**
 * Split lanes into those that have ≥1 event intersecting the visible window
 * (ACTIVE, sorted by event count desc then name) and those that do not (QUIET,
 * left in their given order). `events` carry a `laneId` and an already-resolved
 * `[from,to]`; an event intersects the window when `from <= window.to &&
 * to >= window.from` (inclusive on both edges).
 */
export function partitionLanes(
  lanes: TimelineLane[],
  events: { laneId: string; from: number; to: number }[],
  window: Window,
): { active: ActiveLane[]; quiet: TimelineLane[] } {
  const counts = new Map<string, number>();
  for (const e of events) {
    if (e.from <= window.to && e.to >= window.from) {
      counts.set(e.laneId, (counts.get(e.laneId) ?? 0) + 1);
    }
  }

  const active: ActiveLane[] = [];
  const quiet: TimelineLane[] = [];
  for (const lane of lanes) {
    const count = counts.get(lane.id) ?? 0;
    if (count > 0) active.push({ ...lane, count });
    else quiet.push(lane);
  }
  active.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return { active, quiet };
}

/** Distance beyond which a lane's nearest event is too far to honestly report
 *  as an answer to a moment: within it we say "X, N years later"; past it we
 *  fall silent. */
export const HONESTY_THRESHOLD = 75;

/** A moment that may also be `silent` — a lane that HAS events but none within
 *  the honesty threshold of the cursor (distinct from `quiet`: no events at
 *  all). Produced only by `applyHonestyThreshold`, never by `meanwhileAt`. */
export type ThresholdedMoment = LaneMoment | { state: "silent" };

export interface ThresholdedAnswer {
  atYear: number;
  lanes: { laneId: string; laneName: string; moment: ThresholdedMoment }[];
}

/**
 * Enforce the honesty threshold on a `meanwhileAt` answer: any `nearest` lane
 * whose gap EXCEEDS `threshold` is rewritten to `silent` ("the sources are
 * quiet here") so the panel never claims "Alexander — 648 years later". A gap
 * exactly equal to the threshold is still shown. `during` and event-less
 * `quiet` lanes pass through unchanged.
 */
export function applyHonestyThreshold(
  answer: MeanwhileAnswer,
  threshold: number = HONESTY_THRESHOLD,
): ThresholdedAnswer {
  return {
    atYear: answer.atYear,
    lanes: answer.lanes.map((l) => {
      if (l.moment.state === "nearest" && l.moment.gap > threshold) {
        return { laneId: l.laneId, laneName: l.laneName, moment: { state: "silent" as const } };
      }
      return l;
    }),
  };
}

/** How many lanes actually SPEAK at the cursor: those `during` an event or with
 *  a `nearest` event still within the threshold. Silent / quiet lanes do not
 *  count. */
export function answeredCount(answer: ThresholdedAnswer): number {
  return answer.lanes.filter(
    (l) => l.moment.state === "during" || l.moment.state === "nearest",
  ).length;
}
