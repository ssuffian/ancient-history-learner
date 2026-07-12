"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { TimelineEvent, TimelineProjection } from "@/lib/projections/types";
import { meanwhileAt } from "@/lib/projections/build";
import {
  applyHonestyThreshold,
  assignRows,
  defaultWindow,
  partitionLanes,
} from "@/lib/projections/timeline-window";
import { formatYear } from "@/lib/format";
import { DATING_HATCH, datingIsUncertain } from "@/lib/dating";
import { cn } from "@/lib/utils";
import { FigureFrame } from "@/components/FigureFrame";
import { Drawer } from "@/components/Drawer";
import { YearChip } from "@/components/YearChip";
import { MeanwhilePanel } from "@/components/MeanwhilePanel";
import { BadgeInfo } from "@/components/ClaimBadge";
import { certaintyDefinition, provenanceDefinition } from "@/lib/provenance-copy";
import { ROUTE } from "@/components/EntityLink";

/** One chronology framework with the plain sentence that explains it. */
export interface FrameworkNote {
  id: string;
  label: string;
  description: string;
}

/**
 * Certainty → ink-density-on-basalt. A single LIGHT hue (the bar group's
 * currentColor = limestone) carries the board; certainty is conveyed by fill
 * opacity / stroke / dashing so it reads as marks incised into dark stone.
 * Ordered strongest → weakest for the legend.
 */
const CERTAINTY_STYLES: Record<
  string,
  { label: string; fillOpacity: number; outline: boolean; dashed: boolean }
> = {
  attested: { label: "Attested", fillOpacity: 0.92, outline: false, dashed: false },
  textual: { label: "Textual", fillOpacity: 0.6, outline: false, dashed: false },
  traditional: { label: "Traditional", fillOpacity: 0.32, outline: false, dashed: false },
  debated: { label: "Debated", fillOpacity: 0.28, outline: false, dashed: true },
  unattested: { label: "Unattested", fillOpacity: 0, outline: true, dashed: true },
};

function styleFor(certainty: string) {
  return (
    CERTAINTY_STYLES[certainty] ?? {
      label: certainty,
      fillOpacity: 0.5,
      outline: false,
      dashed: false,
    }
  );
}

/** Resolve an event's [from,to] under the active framework (null = default). */
function rangeFor(ev: TimelineEvent, framework: string | null): { from: number; to: number } {
  if (framework && ev.byFramework?.[framework]) return ev.byFramework[framework];
  return { from: ev.from, to: ev.to };
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

// Deterministic layout constants (pixels). Lane labels live in a separate HTML
// column, so the SVG's x-origin is the domain min (no label offset in xFor).
const AXIS_HEIGHT = 36;
const BAR_HEIGHT = 20;
const SUBROW_HEIGHT = 28; // one stacked sub-row within a lane
const LANE_PAD = 12; // vertical breathing room per lane (top + bottom)
const MIN_BAR_WIDTH = 8;
const PX_PER_YEAR = 4;
const MIN_PLOT_WIDTH = 640;
const TICK_STEP = 100;
const LABEL_COL = 148;
const ERA_BAND_HEIGHT = 26;
// Rough px an event's trailing label consumes, so overlapping bars stack rather
// than overprint their names. Coarse but deterministic (no text measurement).
const LABEL_CHAR_PX = 6.5;
const LABEL_PAD_PX = 12;

/** Active [from,to] for an era under the current framework (default otherwise). */
function eraRange(
  era: TimelineProjection["eras"][number],
  framework: string | null,
): { from: number; to: number } {
  if (framework && era.byFramework?.[framework]) return era.byFramework[framework];
  return { from: era.from, to: era.to };
}

export function TimelineBoard({
  projection,
  frameworkNotes,
}: {
  projection: TimelineProjection;
  /** Plain one-sentence descriptions for the chronology frameworks, surfaced
   *  inside the "Dating debates & filters" disclosure. */
  frameworkNotes?: FrameworkNote[];
}) {
  const { lanes, events, frameworks, eras } = projection;
  const searchParams = useSearchParams();

  const frameworkIds = useMemo(() => new Set(frameworks.map((f) => f.id)), [frameworks]);
  const eraIds = useMemo(() => new Set(eras.map((e) => e.id)), [eras]);

  const fwList: FrameworkNote[] = useMemo(
    () => frameworkNotes ?? frameworks.map((f) => ({ ...f, description: "" })),
    [frameworkNotes, frameworks],
  );

  const [framework, setFramework] = useState<string | null>(() => {
    const fw = searchParams.get("fw");
    return fw && frameworkIds.has(fw) ? fw : null;
  });

  // The era the axis is zoomed to (null = the full events-extent default).
  const [activeEra, setActiveEra] = useState<string | null>(() => {
    const e = searchParams.get("era");
    return e && eraIds.has(e) ? e : null;
  });

  // The era spine in reading order — shared by the desktop band and the mobile
  // era picker.
  const sortedEras = useMemo(() => [...eras].sort((a, b) => a.order - b.order), [eras]);

  // The mobile variant PAGES by era rather than zooming: this is the era whose
  // vertical list is showing. Kept independent of `activeEra` so the desktop
  // board still opens on the full corpus extent (never zoomed by default).
  const [mobileEra, setMobileEra] = useState<string | null>(() => {
    const e = searchParams.get("era");
    if (e && eraIds.has(e)) return e;
    return [...eras].sort((a, b) => a.order - b.order)[0]?.id ?? null;
  });

  // Raw cursor year from the URL; clamped to the live domain below.
  const [rawCursor, setRawCursor] = useState<number | null>(() => {
    const raw = searchParams.get("at");
    if (raw == null) return null;
    const n = Number.parseInt(raw, 10);
    return Number.isNaN(n) ? null : n;
  });

  const provenances = useMemo(
    () => [...new Set(events.map((e) => e.provenance))].sort(),
    [events],
  );
  const certainties = useMemo(
    () => [...new Set(events.map((e) => e.certainty))].sort(),
    [events],
  );
  const [hiddenProv, setHiddenProv] = useState<Set<string>>(new Set());
  const [hiddenCert, setHiddenCert] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pulse, setPulse] = useState(false);
  const [quietOpen, setQuietOpen] = useState(false);

  const trackRef = useRef<SVGRectElement>(null);
  const trackWrapRef = useRef<HTMLDivElement>(null);

  // Measure the scrolling track so the DEFAULT view can fit the whole corpus to
  // the available width (no runaway horizontal scroll). When zoomed to an era we
  // switch to a fixed px-per-year scale so the detail is legible and scrolls.
  const [trackW, setTrackW] = useState(0);
  useEffect(() => {
    const el = trackWrapRef.current;
    if (!el) return;
    const update = () => setTrackW(el.clientWidth);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Below `md` we swap the horizontal-scroll board for an era-paged vertical
  // list. SSR-safe by construction: the initial (server + first-hydration)
  // render is the desktop board — the mobile variant is only mounted once a
  // client-side matchMedia confirms a narrow viewport, so there is no markup to
  // mismatch on the server and no environment without matchMedia (jsdom) ever
  // renders it.
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  // Axis domain. Default: min/max across ALL events under the active framework;
  // when zoomed to an era, that era's active-framework range. Padded either way.
  const { domainMin, domainMax } = useMemo(() => {
    const era = activeEra ? eras.find((e) => e.id === activeEra) : undefined;
    let lo: number;
    let hi: number;
    if (era) {
      const r = eraRange(era, framework);
      lo = r.from;
      hi = r.to;
    } else {
      const win = defaultWindow(projection, framework);
      if (!win) return { domainMin: -1000, domainMax: -900 };
      lo = win.from;
      hi = win.to;
    }
    const span = Math.max(hi - lo, 1);
    const pad = Math.max(10, Math.round(span * 0.05));
    return { domainMin: lo - pad, domainMax: hi + pad };
  }, [projection, framework, activeEra, eras]);

  const cursor = rawCursor == null ? null : clamp(rawCursor, domainMin, domainMax);

  // Sync cursor + framework + era to the URL without a navigation.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (cursor == null) params.delete("at");
    else params.set("at", String(cursor));
    if (framework == null) params.delete("fw");
    else params.set("fw", framework);
    if (activeEra == null) params.delete("era");
    else params.set("era", activeEra);
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [cursor, framework, activeEra]);

  // Fade the panel highlight after a beat.
  useEffect(() => {
    if (!pulse) return;
    const t = setTimeout(() => setPulse(false), 900);
    return () => clearTimeout(t);
  }, [pulse]);

  const fitWidth = trackW > 0 ? trackW : MIN_PLOT_WIDTH;
  const plotWidth = activeEra
    ? Math.max(MIN_PLOT_WIDTH, Math.round((domainMax - domainMin) * PX_PER_YEAR))
    : Math.max(MIN_PLOT_WIDTH, fitWidth);

  const xFor = (year: number) =>
    ((year - domainMin) / (domainMax - domainMin)) * plotWidth;

  // Adaptive tick step: the smallest "round" century multiple that keeps
  // neighboring labels ≥ ~70px apart, so a fitted 2,000-year axis doesn't
  // overprint its year labels.
  const pxPerYear = plotWidth / (domainMax - domainMin);
  const tickStep =
    [TICK_STEP, 200, 250, 500, 1000].find((s) => s * pxPerYear >= 70) ?? 1000;
  const ticks: number[] = [];
  for (let y = Math.ceil(domainMin / tickStep) * tickStep; y <= domainMax; y += tickStep) {
    ticks.push(y);
  }

  const activeEraObj = activeEra ? (eras.find((e) => e.id === activeEra) ?? null) : null;

  // Era band segments intersecting the current domain, clipped at the edges.
  const bandSegments = eras.flatMap((era) => {
    const r = eraRange(era, framework);
    if (r.to <= domainMin || r.from >= domainMax) return [];
    const left = xFor(Math.max(r.from, domainMin));
    const width = Math.max(2, xFor(Math.min(r.to, domainMax)) - left);
    return [{ id: era.id, title: era.title, dating: era.dating, left, width }];
  });

  // Resolve every visible (unfiltered-out) event's range once, under the
  // active framework.
  const resolved = useMemo(
    () =>
      events
        .filter((e) => !hiddenProv.has(e.provenance) && !hiddenCert.has(e.certainty))
        .map((ev) => ({ ev, ...rangeFor(ev, framework) })),
    [events, hiddenProv, hiddenCert, framework],
  );

  // Mobile paging: the selected era's active range (null = show everything,
  // when the projection carries no era spine at all).
  const mobileEraObj = mobileEra ? (eras.find((e) => e.id === mobileEra) ?? null) : null;
  const mobileWindow = mobileEraObj ? eraRange(mobileEraObj, framework) : null;
  // Primitive bounds (null = no era spine → show everything) so the memo below
  // depends on stable numbers rather than a per-render window object.
  const mobileFrom = mobileWindow ? mobileWindow.from : null;
  const mobileTo = mobileWindow ? mobileWindow.to : null;

  // The vertical list, grouped by lane in spine/lane order: each lane with ≥1
  // visible event intersecting the selected era, its events ascending by start.
  const mobileGroups = useMemo(() => {
    return lanes
      .map((lane) => ({
        lane,
        events: resolved
          .filter(
            (r) =>
              r.ev.laneId === lane.id &&
              (mobileFrom == null ||
                mobileTo == null ||
                (r.from <= mobileTo && r.to >= mobileFrom)),
          )
          .sort((a, b) => a.from - b.from),
      }))
      .filter((g) => g.events.length > 0);
  }, [lanes, resolved, mobileFrom, mobileTo]);

  // Split lanes: those with events in the visible window (ACTIVE, count-sorted)
  // vs. those with none (QUIET, collapsed into one row). This is what keeps the
  // board from opening 11 empty lanes deep.
  const { active, quiet } = useMemo(
    () =>
      partitionLanes(
        lanes,
        resolved.map((r) => ({ laneId: r.ev.laneId, from: r.from, to: r.to })),
        { from: domainMin, to: domainMax },
      ),
    [lanes, resolved, domainMin, domainMax],
  );

  // Lay out the active lanes top-to-bottom, stacking in-lane time-overlaps into
  // sub-rows (greedy interval-partitioning on pixel extents incl. label width)
  // so labels never overprint. Lane height grows with its sub-row count.
  const bandH = eras.length > 0 ? ERA_BAND_HEIGHT : 0;
  const layout = useMemo(() => {
    let top = AXIS_HEIGHT;
    const rows = active.map((lane) => {
      const laneEvents = resolved.filter((r) => r.ev.laneId === lane.id);
      // A label normally trails its bar; when that would run past the right
      // edge of the plot it flips to the LEFT side instead of clipping. The
      // collision interval covers bar + label on whichever side it sits.
      const sided = laneEvents.map(({ ev, from, to }) => {
        const x = xFor(from);
        const barRight = Math.max(xFor(to), x + MIN_BAR_WIDTH);
        const labelPx = ev.name.length * LABEL_CHAR_PX + LABEL_PAD_PX;
        const labelLeft = barRight + labelPx > plotWidth && x - labelPx >= 0;
        return {
          ev,
          from,
          to,
          labelLeft,
          interval: labelLeft
            ? { from: x - labelPx, to: barRight }
            : { from: x, to: barRight + labelPx },
        };
      });
      const rowIndex = assignRows(sided.map((s) => s.interval));
      const rowCount = rowIndex.length ? Math.max(...rowIndex) + 1 : 1;
      const height = rowCount * SUBROW_HEIGHT + LANE_PAD;
      const placed = sided.map(({ ev, from, to, labelLeft }, i) => ({
        ev,
        from,
        to,
        labelLeft,
        row: rowIndex[i],
      }));
      const entry = { lane, top, height, placed };
      top += height;
      return entry;
    });
    return { rows, bottom: top };
    // xFor depends on domain + plotWidth, captured via the deps below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, resolved, domainMin, domainMax, plotWidth]);

  const svgHeight = bandH + Math.max(layout.bottom, AXIS_HEIGHT + SUBROW_HEIGHT) + 8;

  const selected = selectedId ? (events.find((e) => e.id === selectedId) ?? null) : null;

  const answer = useMemo(
    () =>
      cursor == null
        ? null
        : applyHonestyThreshold(meanwhileAt(projection, cursor, framework ?? undefined)),
    [projection, cursor, framework],
  );

  const toggle = (set: Set<string>, value: string): Set<string> => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  };

  const yearAtClientX = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return domainMin;
    const frac = clamp((clientX - rect.left) / rect.width, 0, 1);
    return Math.round(domainMin + frac * (domainMax - domainMin));
  };

  const scrollToPanel = () => {
    if (typeof window === "undefined") return;
    window.requestAnimationFrame(() => {
      document.getElementById("meanwhile-panel")?.scrollIntoView({ block: "nearest" });
    });
  };

  // Drop a moment cursor: set it, flash the panel, and bring it into view so a
  // click on the board never feels like it did nothing.
  const dropCursor = (year: number) => {
    setRawCursor(year);
    setPulse(true);
    scrollToPanel();
  };

  const toggleEra = (id: string) => setActiveEra((cur) => (cur === id ? null : id));
  const filtersActive =
    framework !== null || hiddenProv.size > 0 || hiddenCert.size > 0;

  return (
    <div className="space-y-6">
      {/* Dating debates & filters — collapsed by default; scholar controls tucked
          out of the reader's way until they want them. */}
      <details className="group rounded-sm border border-limestone-line bg-card/40">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3">
          <span className="font-medium">Dating debates &amp; filters</span>
          {filtersActive && (
            <span className="inline-flex items-center rounded-full border border-lapis/50 px-2 py-0.5 text-xs text-lapis">
              Filters active
            </span>
          )}
          <span className="ml-auto text-sm text-foreground/50 group-open:hidden">Show</span>
          <span className="ml-auto hidden text-sm text-foreground/50 group-open:inline">
            Hide
          </span>
        </summary>
        <div className="space-y-5 border-t border-limestone-line px-4 py-4">
          <div className="space-y-2">
            <span className="eyebrow">Chronology</span>
            <div className="flex flex-wrap items-center gap-2">
              <ChipButton active={framework === null} onClick={() => setFramework(null)}>
                Default
              </ChipButton>
              {fwList.map((f) => (
                <ChipButton
                  key={f.id}
                  active={framework === f.id}
                  onClick={() => setFramework(f.id)}
                >
                  {f.label}
                </ChipButton>
              ))}
            </div>
            {fwList.some((f) => f.description) && (
              <dl className="space-y-1.5 text-sm text-foreground/70">
                {fwList
                  .filter((f) => f.description)
                  .map((f) => (
                    <div key={f.id}>
                      <dt className="inline font-medium text-foreground">{f.label}. </dt>
                      <dd className="inline">{f.description}</dd>
                    </div>
                  ))}
              </dl>
            )}
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <FilterGroup
              title="Provenance"
              values={provenances}
              hidden={hiddenProv}
              onToggle={(v) => setHiddenProv((s) => toggle(s, v))}
            />
            <FilterGroup
              title="Certainty"
              values={certainties}
              hidden={hiddenCert}
              onToggle={(v) => setHiddenCert((s) => toggle(s, v))}
            />
          </div>
        </div>
      </details>

      {/* MOBILE (below md): the horizontal board is hostile on a phone, so we
          page by era and stack a tappable, per-lane vertical list instead.
          Mounted only once matchMedia confirms a narrow viewport, so the
          desktop board is what SSR/hydration and jsdom render. */}
      {isMobile && (
        <div className="space-y-4 md:hidden" data-timeline-mobile="">
          {sortedEras.length > 0 && (
            <div className="space-y-2">
              <span className="eyebrow" id="mobile-era-label">
                Eras
              </span>
              <div
                role="group"
                aria-labelledby="mobile-era-label"
                className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
              >
                {sortedEras.map((era) => (
                  <div key={era.id} className="shrink-0">
                    <ChipButton
                      active={mobileEra === era.id}
                      onClick={() => setMobileEra(era.id)}
                    >
                      {era.title}
                    </ChipButton>
                  </div>
                ))}
              </div>
            </div>
          )}

          {mobileGroups.length === 0 ? (
            <p className="font-prose italic text-muted-foreground">
              The sources are quiet in this era.
            </p>
          ) : (
            <div className="space-y-5">
              {mobileGroups.map(({ lane, events: laneEvents }) => (
                <section key={lane.id} className="space-y-2">
                  <h3 className="eyebrow border-b border-limestone-line pb-1">{lane.name}</h3>
                  <ul className="space-y-2">
                    {laneEvents.map(({ ev, from, to }) => {
                      const midpoint = Math.round((from + to) / 2);
                      const st = styleFor(ev.certainty);
                      return (
                        <li
                          key={ev.id}
                          className="rounded-sm border border-limestone-line bg-card p-3"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedId(ev.id)}
                            aria-label={`${ev.name}: ${formatYear(from)}–${formatYear(to)}`}
                            className="flex w-full items-start gap-2.5 text-left"
                          >
                            <span className="mt-0.5 shrink-0 text-foreground/70">
                              <YearChip year={from} />
                            </span>
                            <span className="min-w-0 flex-1 space-y-1">
                              <span className="block font-prose text-foreground">{ev.name}</span>
                              <span className="eyebrow capitalize text-foreground/50">
                                {st.label}
                              </span>
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => dropCursor(midpoint)}
                            className="mt-2 inline-flex items-center text-sm text-lapis underline-offset-2 hover:underline"
                          >
                            what else, then? →
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {/* DESKTOP (md and up): the horizontal, fit-to-width board. */}
      <div className="hidden space-y-6 md:block">
      {activeEraObj && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow mr-1">Zoomed to era</span>
          <span
            data-era-zoom={activeEraObj.id}
            className={cn(
              "inline-flex items-center rounded-sm border px-2 py-0.5 text-sm",
              datingIsUncertain(activeEraObj.dating)
                ? "border-bronze/40 text-bronze"
                : "border-lapis/50 text-lapis",
            )}
            style={datingIsUncertain(activeEraObj.dating) ? DATING_HATCH : undefined}
          >
            {activeEraObj.title}
          </span>
          <button
            type="button"
            onClick={() => setActiveEra(null)}
            className="inline-flex items-center rounded-full border border-[var(--limestone-line)] px-3 py-1 text-sm text-foreground/70 transition-colors hover:bg-foreground/5"
          >
            Clear era ✕
          </button>
        </div>
      )}

      {/* The board. */}
      <FigureFrame
        legend={<CertaintyLegend certainties={certainties} />}
        caption="Click the timeline to drop a moment cursor; click an event for its record."
        bodyClassName="overflow-visible"
      >
        <div
          className="flex"
          onKeyDown={(e) => {
            if (cursor == null) return;
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              setRawCursor(clamp(cursor - 10, domainMin, domainMax));
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              setRawCursor(clamp(cursor + 10, domainMin, domainMax));
            }
          }}
        >
          {/* Sticky lane-label column — OUTSIDE the horizontal scroll container. */}
          <div className="shrink-0 border-r border-white/10" style={{ width: LABEL_COL }}>
            {eras.length > 0 && (
              <div className="flex items-center px-3" style={{ height: ERA_BAND_HEIGHT }}>
                <span className="eyebrow text-[0.5625rem] text-limestone/55">Eras</span>
              </div>
            )}
            <div style={{ height: AXIS_HEIGHT }} />
            {layout.rows.map(({ lane, height }) => (
              <div
                key={lane.id}
                className="flex items-center px-3 font-prose text-sm text-limestone/90"
                style={{ height }}
              >
                <span className="truncate" title={lane.name}>
                  {lane.name}
                </span>
              </div>
            ))}
          </div>

          {/* Scrolling track. */}
          <div ref={trackWrapRef} className="min-w-0 flex-1 overflow-x-auto">
            <svg
              width={plotWidth}
              height={svgHeight}
              viewBox={`0 0 ${plotWidth} ${svgHeight}`}
              role="img"
              aria-label="Chronology timeline"
              className="block"
            >
              {/* Clickable track background → drops the moment cursor. */}
              <rect
                ref={trackRef}
                data-timeline-track=""
                x={0}
                y={0}
                width={plotWidth}
                height={svgHeight}
                fill="transparent"
                className="cursor-crosshair"
                onClick={(e) => dropCursor(yearAtClientX(e.clientX))}
              />

              {/* Era band. */}
              {bandH > 0 && (
                <g data-era-band="" className="text-limestone">
                  {bandSegments.map((seg) => {
                    const uncertain = datingIsUncertain(seg.dating);
                    const isActive = seg.id === activeEra;
                    return (
                      <g
                        key={seg.id}
                        className="cursor-pointer"
                        role="button"
                        tabIndex={0}
                        aria-label={`Zoom to era: ${seg.title}`}
                        data-era-segment={seg.id}
                        data-dating={seg.dating}
                        onClick={() => toggleEra(seg.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggleEra(seg.id);
                          }
                        }}
                      >
                        <title>{seg.title}</title>
                        <rect
                          x={seg.left}
                          y={3}
                          width={seg.width}
                          height={ERA_BAND_HEIGHT - 6}
                          rx={3}
                          fill="currentColor"
                          fillOpacity={isActive ? 0.28 : uncertain ? 0.08 : 0.16}
                          stroke={isActive ? "var(--lapis)" : "currentColor"}
                          strokeOpacity={isActive ? 1 : 0.4}
                          strokeWidth={isActive ? 2 : 1}
                          strokeDasharray={uncertain ? "4 3" : undefined}
                        />
                        {/* Only letter a segment wide enough to hold its title
                            — narrow eras keep the <title> tooltip instead of
                            overprinting their neighbors. */}
                        {seg.width > seg.title.length * 5.5 + 8 && (
                          <text
                            x={seg.left + seg.width / 2}
                            y={ERA_BAND_HEIGHT / 2}
                            textAnchor="middle"
                            dominantBaseline="central"
                            className="pointer-events-none fill-limestone/80 font-prose"
                            fontSize={10}
                          >
                            {seg.title}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Axis + lanes + bars + cursor, shifted below the era band. */}
              <g transform={`translate(0, ${bandH})`}>
                {/* Axis ticks + lane separators. */}
                <g className="text-limestone/45">
                  {layout.rows.map(({ lane, top }) => (
                    <line
                      key={lane.id}
                      x1={0}
                      y1={top}
                      x2={plotWidth}
                      y2={top}
                      stroke="currentColor"
                      strokeOpacity={0.18}
                    />
                  ))}
                  {ticks.map((year) => {
                    const x = xFor(year);
                    return (
                      <g key={year}>
                        <line
                          x1={x}
                          y1={AXIS_HEIGHT - 6}
                          x2={x}
                          y2={svgHeight - bandH}
                          stroke="currentColor"
                          strokeOpacity={0.12}
                        />
                        <text
                          x={x}
                          y={16}
                          textAnchor="middle"
                          className="fill-limestone/60 font-mono"
                          fontSize={11}
                        >
                          {formatYear(year)}
                        </text>
                      </g>
                    );
                  })}
                </g>

                {/* Event bars — ink density on basalt, stacked into sub-rows. */}
                <g className="text-limestone">
                  {layout.rows.flatMap(({ lane, top, placed }) =>
                    placed.map(({ ev, from, to, row, labelLeft }) => {
                      const x = xFor(from);
                      const w = Math.max(MIN_BAR_WIDTH, xFor(to) - x);
                      const y =
                        top + LANE_PAD / 2 + row * SUBROW_HEIGHT + (SUBROW_HEIGHT - BAR_HEIGHT) / 2;
                      const st = styleFor(ev.certainty);
                      const label = `${ev.name}: ${formatYear(from)}–${formatYear(to)}`;
                      const isSel = ev.id === selectedId;
                      return (
                        <g
                          key={`${lane.id}:${ev.id}`}
                          className="cursor-pointer"
                          onClick={() => setSelectedId(ev.id)}
                          role="button"
                          tabIndex={0}
                          aria-label={label}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedId(ev.id);
                            }
                          }}
                        >
                          <title>{label}</title>
                          <rect
                            x={x}
                            y={y}
                            width={w}
                            height={BAR_HEIGHT}
                            rx={3}
                            fill={st.outline ? "none" : "currentColor"}
                            fillOpacity={st.fillOpacity}
                            stroke={isSel ? "var(--lapis)" : "currentColor"}
                            strokeOpacity={isSel ? 1 : st.outline ? 0.8 : 0.5}
                            strokeWidth={isSel ? 2.5 : 1.25}
                            strokeDasharray={st.dashed ? "4 3" : undefined}
                          />
                          <text
                            x={labelLeft ? x - 6 : x + w + 6}
                            y={y + BAR_HEIGHT / 2}
                            textAnchor={labelLeft ? "end" : "start"}
                            dominantBaseline="middle"
                            className="fill-limestone/85 font-prose"
                            fontSize={12}
                          >
                            {ev.name}
                          </text>
                        </g>
                      );
                    }),
                  )}
                </g>

                {/* Moment cursor: lapis datum line + mono year tag pinned at top. */}
                {cursor != null && (
                  <g style={{ pointerEvents: "none" }}>
                    <line
                      x1={xFor(cursor)}
                      y1={AXIS_HEIGHT - 10}
                      x2={xFor(cursor)}
                      y2={svgHeight - bandH}
                      stroke="var(--lapis)"
                      strokeWidth={1.5}
                    />
                    <g transform={`translate(${xFor(cursor)}, 0)`}>
                      <rect
                        x={-30}
                        y={0}
                        width={60}
                        height={18}
                        rx={3}
                        fill="var(--lapis)"
                        fillOpacity={0.15}
                        stroke="var(--lapis)"
                        strokeWidth={1}
                      />
                      <text
                        x={0}
                        y={9}
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="font-mono"
                        fontSize={10}
                        fill="var(--lapis)"
                      >
                        {formatYear(cursor)}
                      </text>
                    </g>
                  </g>
                )}
              </g>
            </svg>
          </div>
        </div>

        {/* Collapsed quiet lanes — one stacked row, expandable, never 11 empties. */}
        {quiet.length > 0 && (
          <div className="border-t border-white/10 px-4 py-2.5 text-sm text-limestone/70">
            <span className="text-limestone/85">
              {quiet.length} quiet {quiet.length === 1 ? "lane" : "lanes"}
            </span>
            {" — "}
            {(quietOpen ? quiet : quiet.slice(0, 6)).map((q, i) => (
              <span key={q.id}>
                {i > 0 ? ", " : ""}
                <span className="text-limestone/70">{q.name}</span>
              </span>
            ))}
            {!quietOpen && quiet.length > 6 ? ", …" : ""}{" "}
            {quiet.length > 6 && (
              <button
                type="button"
                onClick={() => setQuietOpen((o) => !o)}
                aria-expanded={quietOpen}
                className="text-lapis underline-offset-2 hover:underline"
              >
                {quietOpen ? "(collapse)" : "(expand)"}
              </button>
            )}
          </div>
        )}
      </FigureFrame>
      </div>

      {/* Meanwhile answer board — directly beneath the timeline, sticky so it
          stays in view, and briefly highlighted when a new cursor lands. */}
      {answer && (
        <div className="sticky bottom-4 z-10">
          <MeanwhilePanel answer={answer} highlight={pulse} />
        </div>
      )}

      {/* Event record drawer. */}
      <Drawer
        open={selected != null}
        onClose={() => setSelectedId(null)}
        title={selected?.name}
        ariaLabel={selected ? `Record: ${selected.name}` : undefined}
      >
        {selected && (
          <EventRecord
            event={selected}
            framework={framework}
            laneName={lanes.find((l) => l.id === selected.laneId)?.name}
            onSetCursor={(year) => {
              setRawCursor(year);
              setSelectedId(null);
            }}
            onMeanwhile={(year) => {
              setSelectedId(null);
              dropCursor(year);
            }}
          />
        )}
      </Drawer>
    </div>
  );
}

function ChipButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-3 py-1 text-sm transition-colors",
        active
          ? "border-lapis bg-lapis/10 text-lapis"
          : "border-[var(--limestone-line)] text-foreground/70 hover:bg-foreground/5",
      )}
    >
      {children}
    </button>
  );
}

function FilterGroup({
  title,
  values,
  hidden,
  onToggle,
}: {
  title: string;
  values: string[];
  hidden: Set<string>;
  onToggle: (value: string) => void;
}) {
  return (
    <fieldset className="space-y-1">
      <legend className="eyebrow">{title}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {values.map((v) => (
          <label key={v} className="flex items-center gap-1.5 capitalize">
            <input
              type="checkbox"
              checked={!hidden.has(v)}
              onChange={() => onToggle(v)}
              className="accent-lapis"
            />
            {v}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function CertaintyLegend({ certainties }: { certainties: string[] }) {
  const order = Object.keys(CERTAINTY_STYLES);
  const present = order.filter((c) => certainties.includes(c));
  const extras = certainties.filter((c) => !order.includes(c));
  const rows = [...present, ...extras];
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {rows.map((c) => {
        const st = styleFor(c);
        return (
          <li key={c} className="flex items-center gap-1.5 capitalize text-limestone/70">
            <svg width={22} height={12} className="text-limestone" aria-hidden>
              <rect
                x={1}
                y={1}
                width={20}
                height={10}
                rx={2}
                fill={st.outline ? "none" : "currentColor"}
                fillOpacity={st.fillOpacity}
                stroke="currentColor"
                strokeOpacity={0.7}
                strokeWidth={1.25}
                strokeDasharray={st.dashed ? "3 2" : undefined}
              />
            </svg>
            {st.label}
          </li>
        );
      })}
    </ul>
  );
}

function EventRecord({
  event,
  framework,
  laneName,
  onSetCursor,
  onMeanwhile,
}: {
  event: TimelineEvent;
  framework: string | null;
  laneName?: string;
  onSetCursor: (year: number) => void;
  onMeanwhile: (year: number) => void;
}) {
  const r = rangeFor(event, framework);
  const midpoint = Math.round((r.from + r.to) / 2);
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <YearChip year={r.from} />
        {r.to !== r.from && (
          <>
            <span aria-hidden className="text-limestone/60">
              –
            </span>
            <YearChip year={r.to} />
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {laneName && <Chip>{laneName}</Chip>}
        <BadgeInfo
          term="certainty"
          label={event.certainty}
          definition={certaintyDefinition(event.certainty)}
          className={CHIP_CLASS}
          style={event.certainty === "debated" ? DATING_HATCH : undefined}
        />
        <BadgeInfo
          term="provenance"
          label={event.provenance}
          definition={provenanceDefinition(event.provenance)}
          className={CHIP_CLASS}
        />
      </div>

      {event.placeId && (
        <p>
          <span className="eyebrow">Place</span>{" "}
          <Link
            href={`/places/${event.placeId}`}
            className="text-lapis underline-offset-2 hover:underline"
          >
            {event.placeName ?? event.placeId}
          </Link>
        </p>
      )}

      {event.participants.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="eyebrow">Participants</span>
          {event.participants.map((p) => (
            <Link
              key={p.id}
              href={`/${ROUTE[p.type as keyof typeof ROUTE] ?? p.type}/${p.id}`}
              className="text-lapis underline-offset-2 hover:underline"
            >
              {p.name}
            </Link>
          ))}
        </p>
      )}

      <div className="flex flex-col gap-2 border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={() => onSetCursor(midpoint)}
          className="rounded-sm border border-lapis px-3 py-1.5 text-left text-lapis transition-colors hover:bg-lapis/10"
        >
          Set cursor here
        </button>
        <button
          type="button"
          onClick={() => onMeanwhile(midpoint)}
          className="rounded-sm border border-lapis px-3 py-1.5 text-left text-lapis transition-colors hover:bg-lapis/10"
        >
          Meanwhile, elsewhere →
        </button>
        <Link
          href={`/events/${event.id}`}
          className="mt-1 inline-block text-limestone/80 underline underline-offset-2 hover:text-limestone"
        >
          Open profile →
        </Link>
      </div>
    </div>
  );
}

/** The dark-drawer chip look, shared with the self-explaining {@link BadgeInfo}
 *  provenance/certainty badges in the moment detail. */
const CHIP_CLASS =
  "rounded-full border border-white/20 px-2 py-0.5 text-xs capitalize text-limestone/85";

function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-white/20 px-2 py-0.5 text-xs text-limestone/85",
        className,
      )}
    >
      {children}
    </span>
  );
}
