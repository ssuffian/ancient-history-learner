import { describe, expect, it } from "vitest";
import {
  applyHonestyThreshold,
  answeredCount,
  assignRows,
  defaultWindow,
  HONESTY_THRESHOLD,
  partitionLanes,
} from "@/lib/projections/timeline-window";
import type { MeanwhileAnswer, TimelineProjection } from "@/lib/projections/types";

const fixture: TimelineProjection = {
  lanes: [
    { id: "israelites", name: "Israelites" },
    { id: "philistines", name: "Philistines" },
    { id: "egypt", name: "Egypt" },
  ],
  events: [
    {
      id: "david-anointed",
      name: "David anointed",
      laneId: "israelites",
      from: -1025,
      to: -1005,
      byFramework: { "low-chronology": { from: -1015, to: -995 } },
      certainty: "textual",
      provenance: "biblical",
      participants: [],
    },
    {
      id: "battle-aphek",
      name: "Battle at Aphek",
      laneId: "philistines",
      from: -1050,
      to: -1050,
      certainty: "attested",
      provenance: "archaeological",
      participants: [],
    },
    {
      id: "legendary-event",
      name: "Legendary event",
      laneId: "israelites",
      from: -1100,
      to: -1080,
      certainty: "unattested",
      provenance: "traditional",
      participants: [],
    },
  ],
  frameworks: [{ id: "low-chronology", label: "Low Chronology" }],
  eras: [],
};

describe("defaultWindow", () => {
  it("equals the corpus extent: earliest start → latest end", () => {
    // events span from -1100 (legendary start) to -1005 (david end).
    expect(defaultWindow(fixture)).toEqual({ from: -1100, to: -1005 });
  });

  it("honors a framework's dating when computing the extent", () => {
    // Under low-chronology David runs to -995, extending the latest end.
    expect(defaultWindow(fixture, "low-chronology")).toEqual({ from: -1100, to: -995 });
  });

  it("returns null when there are no events (never crashes on an empty corpus)", () => {
    expect(defaultWindow({ ...fixture, events: [] })).toBeNull();
  });
});

describe("assignRows (greedy interval-partitioning)", () => {
  it("gives time-overlapping intervals distinct rows and reuses a row when clear", () => {
    // A[0,10] and B[5,15] overlap → different rows; C[11,20] clears A → shares A's row.
    const rows = assignRows([
      { from: 0, to: 10 },
      { from: 5, to: 15 },
      { from: 11, to: 20 },
    ]);
    expect(rows[0]).not.toBe(rows[1]); // A vs B overlap
    expect(rows[2]).toBe(rows[0]); // C sits back on A's row
    // No two intervals sharing a row may overlap in time.
    const byRow = new Map<number, { from: number; to: number }[]>();
    const intervals = [
      { from: 0, to: 10 },
      { from: 5, to: 15 },
      { from: 11, to: 20 },
    ];
    intervals.forEach((iv, i) => {
      const arr = byRow.get(rows[i]) ?? [];
      arr.push(iv);
      byRow.set(rows[i], arr);
    });
    for (const arr of byRow.values()) {
      arr.sort((a, b) => a.from - b.from);
      for (let i = 1; i < arr.length; i++) {
        expect(arr[i].from).toBeGreaterThan(arr[i - 1].to);
      }
    }
  });

  it("keeps a single row for a set of non-overlapping intervals", () => {
    expect(
      assignRows([
        { from: 0, to: 5 },
        { from: 6, to: 10 },
        { from: 11, to: 15 },
      ]),
    ).toEqual([0, 0, 0]);
  });

  it("returns an empty array for no intervals", () => {
    expect(assignRows([])).toEqual([]);
  });
});

describe("partitionLanes", () => {
  it("splits lanes with in-window events (sorted by count desc) from quiet lanes", () => {
    const win = defaultWindow(fixture)!;
    const { active, quiet } = partitionLanes(
      fixture.lanes,
      fixture.events.map((e) => ({ laneId: e.laneId, from: e.from, to: e.to })),
      win,
    );
    // Israelites (2 events) then Philistines (1) — sorted by count desc.
    expect(active.map((a) => a.id)).toEqual(["israelites", "philistines"]);
    expect(active[0].count).toBe(2);
    expect(active[1].count).toBe(1);
    // Egypt has no events at all → quiet.
    expect(quiet.map((q) => q.id)).toEqual(["egypt"]);
  });

  it("moves a lane to quiet when the window excludes all its events", () => {
    // A narrow window around -900 catches nothing in the fixture.
    const { active, quiet } = partitionLanes(
      fixture.lanes,
      fixture.events.map((e) => ({ laneId: e.laneId, from: e.from, to: e.to })),
      { from: -910, to: -890 },
    );
    expect(active).toHaveLength(0);
    expect(quiet.map((q) => q.id)).toEqual(["israelites", "philistines", "egypt"]);
  });
});

describe("applyHonestyThreshold", () => {
  const answerWith = (gap: number): MeanwhileAnswer => ({
    atYear: -1000,
    lanes: [
      {
        laneId: "israelites",
        laneName: "Israelites",
        moment: {
          state: "nearest",
          direction: "after",
          eventId: "e",
          name: "Some event",
          from: -1000 + gap,
          to: -1000 + gap,
          gap,
        },
      },
    ],
  });

  it("keeps a nearest event within the ±75y threshold (60y → shown)", () => {
    const out = applyHonestyThreshold(answerWith(60));
    expect(out.lanes[0].moment.state).toBe("nearest");
  });

  it("silences a nearest event beyond the threshold (80y → quiet here)", () => {
    const out = applyHonestyThreshold(answerWith(80));
    expect(out.lanes[0].moment.state).toBe("silent");
  });

  it("treats exactly the threshold distance as still shown", () => {
    expect(HONESTY_THRESHOLD).toBe(75);
    expect(applyHonestyThreshold(answerWith(75)).lanes[0].moment.state).toBe("nearest");
    expect(applyHonestyThreshold(answerWith(76)).lanes[0].moment.state).toBe("silent");
  });

  it("leaves 'during' and event-less 'quiet' lanes untouched", () => {
    const answer: MeanwhileAnswer = {
      atYear: -1000,
      lanes: [
        {
          laneId: "a",
          laneName: "A",
          moment: { state: "during", eventId: "x", name: "X", from: -1010, to: -990 },
        },
        { laneId: "b", laneName: "B", moment: { state: "quiet" } },
      ],
    };
    const out = applyHonestyThreshold(answer);
    expect(out.lanes[0].moment.state).toBe("during");
    expect(out.lanes[1].moment.state).toBe("quiet");
  });
});

describe("answeredCount", () => {
  it("counts only lanes that speak (during or in-threshold nearest)", () => {
    const answer = applyHonestyThreshold({
      atYear: -1000,
      lanes: [
        {
          laneId: "a",
          laneName: "A",
          moment: { state: "during", eventId: "x", name: "X", from: -1010, to: -990 },
        },
        {
          laneId: "b",
          laneName: "B",
          moment: {
            state: "nearest",
            direction: "after",
            eventId: "y",
            name: "Y",
            from: -940,
            to: -940,
            gap: 60,
          },
        },
        {
          laneId: "c",
          laneName: "C",
          moment: {
            state: "nearest",
            direction: "after",
            eventId: "z",
            name: "Z",
            from: -900,
            to: -900,
            gap: 100,
          },
        },
        { laneId: "d", laneName: "D", moment: { state: "quiet" } },
      ],
    });
    // A (during) + B (nearest 60) answer; C is silenced (100 > 75), D is quiet.
    expect(answeredCount(answer)).toBe(2);
  });
});
