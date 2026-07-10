"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { TimelineEvent, TimelineProjection } from "@/lib/projections/types";
import { meanwhileAt } from "@/lib/projections/build";
import { formatYear } from "@/lib/format";
import { DATING_HATCH, datingIsUncertain } from "@/lib/dating";
import { cn } from "@/lib/utils";
import { FigureFrame } from "@/components/FigureFrame";
import { Drawer } from "@/components/Drawer";
import { YearChip } from "@/components/YearChip";
import { MeanwhilePanel } from "@/components/MeanwhilePanel";
import { ROUTE } from "@/components/EntityLink";

/**
 * Certainty → ink-density-on-basalt. A single LIGHT hue (the bar group's
 * currentColor = limestone) carries the tablet; certainty is conveyed by fill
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
const LANE_HEIGHT = 48;
const BAR_HEIGHT = 20;
const MIN_BAR_WIDTH = 8;
const PX_PER_YEAR = 4;
const MIN_PLOT_WIDTH = 640;
const TICK_STEP = 100;
const LABEL_COL = 148;
const ERA_BAND_HEIGHT = 26;

/** Active [from,to] for an era under the current framework (default otherwise). */
function eraRange(
  era: TimelineProjection["eras"][number],
  framework: string | null,
): { from: number; to: number } {
  if (framework && era.byFramework?.[framework]) return era.byFramework[framework];
  return { from: era.from, to: era.to };
}

export function TimelineBoard({ projection }: { projection: TimelineProjection }) {
  const { lanes, events, frameworks, eras } = projection;
  const searchParams = useSearchParams();

  const frameworkIds = useMemo(() => new Set(frameworks.map((f) => f.id)), [frameworks]);
  const eraIds = useMemo(() => new Set(eras.map((e) => e.id)), [eras]);

  const [framework, setFramework] = useState<string | null>(() => {
    const fw = searchParams.get("fw");
    return fw && frameworkIds.has(fw) ? fw : null;
  });

  // The era the axis is zoomed to (null = the full events-extent default).
  // Seeded from `?era=` so home / era pages can deep-link a zoomed timeline.
  const [activeEra, setActiveEra] = useState<string | null>(() => {
    const e = searchParams.get("era");
    return e && eraIds.has(e) ? e : null;
  });

  // Raw cursor year from the URL; clamped to the live domain below. `null` =
  // no cursor until the reader sets one.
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

  const trackRef = useRef<SVGRectElement>(null);

  // Axis domain. Default: min/max across ALL events under the active framework,
  // so the scale stays stable when filters hide events. When zoomed to an era,
  // the domain is that era's active-framework range instead. Padded either way
  // so end bars aren't flush.
  const { domainMin, domainMax } = useMemo(() => {
    const era = activeEra ? eras.find((e) => e.id === activeEra) : undefined;
    let lo: number;
    let hi: number;
    if (era) {
      const r = eraRange(era, framework);
      lo = r.from;
      hi = r.to;
    } else {
      if (events.length === 0) return { domainMin: -1000, domainMax: -900 };
      lo = Infinity;
      hi = -Infinity;
      for (const e of events) {
        const r = rangeFor(e, framework);
        lo = Math.min(lo, r.from);
        hi = Math.max(hi, r.to);
      }
    }
    const span = Math.max(hi - lo, 1);
    const pad = Math.max(10, Math.round(span * 0.05));
    return { domainMin: lo - pad, domainMax: hi + pad };
  }, [events, framework, activeEra, eras]);

  const cursor = rawCursor == null ? null : clamp(rawCursor, domainMin, domainMax);

  // Sync cursor + framework to the URL without a navigation (no scroll/History
  // push): pure replaceState so home / profiles / story pages can deep-link a
  // moment while the page stays statically prerendered.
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

  const plotWidth = Math.max(
    MIN_PLOT_WIDTH,
    Math.round((domainMax - domainMin) * PX_PER_YEAR),
  );
  const xFor = (year: number) =>
    ((year - domainMin) / (domainMax - domainMin)) * plotWidth;

  const ticks: number[] = [];
  for (let y = Math.ceil(domainMin / TICK_STEP) * TICK_STEP; y <= domainMax; y += TICK_STEP) {
    ticks.push(y);
  }

  const activeEraObj = activeEra ? (eras.find((e) => e.id === activeEra) ?? null) : null;

  // Era band segments: eras intersecting the CURRENT domain, clipped at the
  // edges and positioned with the same xFor as the bars beneath them.
  const bandSegments = eras.flatMap((era) => {
    const r = eraRange(era, framework);
    if (r.to <= domainMin || r.from >= domainMax) return [];
    const left = xFor(Math.max(r.from, domainMin));
    const width = Math.max(2, xFor(Math.min(r.to, domainMax)) - left);
    return [{ id: era.id, title: era.title, dating: era.dating, left, width }];
  });

  const laneIndex = useMemo(() => new Map(lanes.map((l, i) => [l.id, i])), [lanes]);
  const visibleEvents = events.filter(
    (e) => !hiddenProv.has(e.provenance) && !hiddenCert.has(e.certainty),
  );

  // The era band occupies a strip above the axis; the axis + lanes are shifted
  // down by it. Zero when the projection carries no eras (band + label header
  // both vanish and the tablet renders exactly as before).
  const bandH = eras.length > 0 ? ERA_BAND_HEIGHT : 0;
  const toggleEra = (id: string) => setActiveEra((cur) => (cur === id ? null : id));
  const svgHeight = bandH + AXIS_HEIGHT + lanes.length * LANE_HEIGHT + 8;

  const selected = selectedId ? (events.find((e) => e.id === selectedId) ?? null) : null;

  const answer = useMemo(
    () => (cursor == null ? null : meanwhileAt(projection, cursor, framework ?? undefined)),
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
      document.getElementById("meanwhile-panel")?.scrollIntoView({ block: "start" });
    });
  };

  return (
    <div className="space-y-6">
      {/* Controls: framework toggle + filters, quiet chip buttons above the tablet. */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow mr-1">Chronology</span>
          <ChipButton active={framework === null} onClick={() => setFramework(null)}>
            Default
          </ChipButton>
          {frameworks.map((f) => (
            <ChipButton
              key={f.id}
              active={framework === f.id}
              onClick={() => setFramework(f.id)}
            >
              {f.label}
            </ChipButton>
          ))}
        </div>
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

      {/* The tablet. */}
      <FigureFrame
        title="Every lane at once"
        legend={<CertaintyLegend certainties={certainties} />}
        caption="Click the tablet to drop a moment cursor; click an event for its record."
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
          <div
            className="shrink-0 border-r border-white/10"
            style={{ width: LABEL_COL }}
            aria-hidden={false}
          >
            {eras.length > 0 && (
              <div
                className="flex items-center px-3"
                style={{ height: ERA_BAND_HEIGHT }}
              >
                <span className="eyebrow text-[0.5625rem] text-limestone/55">Eras</span>
              </div>
            )}
            <div style={{ height: AXIS_HEIGHT }} />
            {lanes.map((lane) => (
              <div
                key={lane.id}
                className="flex items-center px-3 font-prose text-sm text-limestone/90"
                style={{ height: LANE_HEIGHT }}
              >
                <span className="truncate" title={lane.name}>
                  {lane.name}
                </span>
              </div>
            ))}
          </div>

          {/* Scrolling track. */}
          <div className="min-w-0 flex-1 overflow-x-auto">
            <svg
              width={plotWidth}
              height={svgHeight}
              viewBox={`0 0 ${plotWidth} ${svgHeight}`}
              role="img"
              aria-label="Chronology tablet"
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
                onClick={(e) => setRawCursor(yearAtClientX(e.clientX))}
              />

              {/* Era band — named spans across the current domain, clipped at
                  the edges, clickable to zoom the axis to that era (toggles). */}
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
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Axis + lanes + bars + cursor, shifted below the era band. */}
              <g transform={`translate(0, ${bandH})`}>
              {/* Axis ticks (mono labels) + lane separators. */}
              <g className="text-limestone/45">
                {lanes.map((lane, i) => {
                  const y = AXIS_HEIGHT + i * LANE_HEIGHT;
                  return (
                    <line
                      key={lane.id}
                      x1={0}
                      y1={y}
                      x2={plotWidth}
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity={0.18}
                    />
                  );
                })}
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

              {/* Event bars — ink density on basalt. */}
              <g className="text-limestone">
                {visibleEvents.map((ev) => {
                  const laneI = laneIndex.get(ev.laneId);
                  if (laneI === undefined) return null;
                  const r = rangeFor(ev, framework);
                  const x = xFor(r.from);
                  const w = Math.max(MIN_BAR_WIDTH, xFor(r.to) - x);
                  const y = AXIS_HEIGHT + laneI * LANE_HEIGHT + (LANE_HEIGHT - BAR_HEIGHT) / 2;
                  const st = styleFor(ev.certainty);
                  const label = `${ev.name}: ${formatYear(r.from)}–${formatYear(r.to)}`;
                  const isSel = ev.id === selectedId;
                  return (
                    <g
                      key={ev.id}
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
                        x={x + w + 6}
                        y={y + BAR_HEIGHT / 2}
                        dominantBaseline="middle"
                        className="fill-limestone/85 font-prose"
                        fontSize={12}
                      >
                        {ev.name}
                      </text>
                    </g>
                  );
                })}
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
      </FigureFrame>

      {/* Meanwhile answer board. */}
      {answer && <MeanwhilePanel answer={answer} />}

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
              setRawCursor(year);
              setSelectedId(null);
              scrollToPanel();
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
        <Chip className="capitalize">{event.certainty}</Chip>
        <Chip className="capitalize">{event.provenance}</Chip>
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
