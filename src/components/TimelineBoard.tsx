"use client";

import { useMemo, useState } from "react";
import type { TimelineEvent, TimelineProjection } from "@/lib/projections/types";
import { formatYear } from "@/lib/format";

/**
 * Certainty → visual encoding. A single hue (currentColor of the bar group)
 * carries the timeline; certainty is conveyed by opacity / stroke / fill so it
 * reads the same in light and dark. Ordered strongest → weakest for the legend.
 */
const CERTAINTY_STYLES: Record<
  string,
  { label: string; fillOpacity: number; outline: boolean; dashed: boolean }
> = {
  attested: { label: "Attested", fillOpacity: 0.9, outline: false, dashed: false },
  textual: { label: "Textual", fillOpacity: 0.65, outline: false, dashed: false },
  traditional: { label: "Traditional", fillOpacity: 0.4, outline: false, dashed: false },
  debated: { label: "Debated", fillOpacity: 0.3, outline: false, dashed: true },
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

// Deterministic layout constants (pixels).
const LABEL_WIDTH = 150;
const AXIS_HEIGHT = 34;
const LANE_HEIGHT = 46;
const BAR_HEIGHT = 18;
const MIN_BAR_WIDTH = 6;
const PX_PER_YEAR = 4;
const MIN_PLOT_WIDTH = 640;
const TICK_STEP = 100;

export function TimelineBoard({ projection }: { projection: TimelineProjection }) {
  const { lanes, events, frameworks } = projection;

  const [framework, setFramework] = useState<string | null>(null);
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

  // Axis domain: min/max across ALL events under the active framework, so the
  // scale is stable when filters hide events. Padded so end bars aren't flush.
  const { domainMin, domainMax } = useMemo(() => {
    if (events.length === 0) return { domainMin: -1000, domainMax: -900 };
    let lo = Infinity;
    let hi = -Infinity;
    for (const e of events) {
      const r = rangeFor(e, framework);
      lo = Math.min(lo, r.from);
      hi = Math.max(hi, r.to);
    }
    const span = Math.max(hi - lo, 1);
    const pad = Math.max(10, Math.round(span * 0.05));
    return { domainMin: lo - pad, domainMax: hi + pad };
  }, [events, framework]);

  const plotWidth = Math.max(
    MIN_PLOT_WIDTH,
    Math.round((domainMax - domainMin) * PX_PER_YEAR),
  );

  const xFor = (year: number) =>
    LABEL_WIDTH + ((year - domainMin) / (domainMax - domainMin)) * plotWidth;

  const ticks: number[] = [];
  for (let y = Math.ceil(domainMin / TICK_STEP) * TICK_STEP; y <= domainMax; y += TICK_STEP) {
    ticks.push(y);
  }

  const laneIndex = new Map(lanes.map((l, i) => [l.id, i]));
  const visibleEvents = events.filter(
    (e) => !hiddenProv.has(e.provenance) && !hiddenCert.has(e.certainty),
  );

  const svgWidth = LABEL_WIDTH + plotWidth + 20;
  const svgHeight = AXIS_HEIGHT + lanes.length * LANE_HEIGHT + 10;

  const selected = selectedId ? events.find((e) => e.id === selectedId) ?? null : null;

  const toggle = (set: Set<string>, value: string): Set<string> => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  };

  return (
    <div className="space-y-4">
      {/* Controls: framework toggle */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">Chronology:</span>
        <FrameworkButton active={framework === null} onClick={() => setFramework(null)}>
          Default
        </FrameworkButton>
        {frameworks.map((f) => (
          <FrameworkButton
            key={f.id}
            active={framework === f.id}
            onClick={() => setFramework(f.id)}
          >
            {f.label}
          </FrameworkButton>
        ))}
      </div>

      {/* Filters + legend */}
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
        <CertaintyLegend certainties={certainties} />
      </div>

      {/* Timeline plot */}
      <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label="Chronology timeline"
          className="block"
        >
          {/* Axis + lane scaffold (muted) */}
          <g className="text-zinc-400 dark:text-zinc-600">
            {/* lane separators + labels */}
            {lanes.map((lane, i) => {
              const y = AXIS_HEIGHT + i * LANE_HEIGHT;
              return (
                <g key={lane.id}>
                  <line
                    x1={LABEL_WIDTH}
                    y1={y}
                    x2={svgWidth}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity={0.25}
                  />
                  <text
                    x={10}
                    y={y + LANE_HEIGHT / 2}
                    dominantBaseline="middle"
                    className="fill-zinc-700 dark:fill-zinc-200"
                    fontSize={13}
                    fontWeight={600}
                  >
                    {lane.name}
                  </text>
                </g>
              );
            })}
            {/* ticks */}
            {ticks.map((year) => {
              const x = xFor(year);
              return (
                <g key={year}>
                  <line
                    x1={x}
                    y1={AXIS_HEIGHT - 6}
                    x2={x}
                    y2={svgHeight}
                    stroke="currentColor"
                    strokeOpacity={0.15}
                  />
                  <text
                    x={x}
                    y={14}
                    textAnchor="middle"
                    className="fill-zinc-500 dark:fill-zinc-400"
                    fontSize={11}
                  >
                    {formatYear(year)}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Event bars (accent hue via currentColor) */}
          <g className="text-sky-600 dark:text-sky-400">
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
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setSelectedId(ev.id);
                  }}
                >
                  <title>{label}</title>
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={BAR_HEIGHT}
                    rx={4}
                    fill={st.outline ? "none" : "currentColor"}
                    fillOpacity={st.fillOpacity}
                    stroke="currentColor"
                    strokeOpacity={isSel ? 1 : 0.85}
                    strokeWidth={isSel ? 2.5 : 1.5}
                    strokeDasharray={st.dashed ? "4 3" : undefined}
                  />
                  <text
                    x={x + w + 6}
                    y={y + BAR_HEIGHT / 2}
                    dominantBaseline="middle"
                    className="fill-zinc-700 dark:fill-zinc-200"
                    fontSize={12}
                  >
                    {ev.name}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Selection side panel */}
      {selected && (
        <SidePanel event={selected} framework={framework} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}

function FrameworkButton({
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
      className={
        "rounded-full border px-3 py-1 text-sm transition-colors " +
        (active
          ? "border-sky-600 bg-sky-600 text-white dark:border-sky-400 dark:bg-sky-400 dark:text-zinc-900"
          : "border-zinc-300 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800")
      }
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
      <legend className="font-medium text-zinc-600 dark:text-zinc-400">{title}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {values.map((v) => (
          <label key={v} className="flex items-center gap-1.5 capitalize">
            <input
              type="checkbox"
              checked={!hidden.has(v)}
              onChange={() => onToggle(v)}
              className="accent-sky-600 dark:accent-sky-400"
            />
            {v}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function CertaintyLegend({ certainties }: { certainties: string[] }) {
  // Show legend rows only for certainty values present in the data, in the
  // canonical strongest→weakest order.
  const order = Object.keys(CERTAINTY_STYLES);
  const present = order.filter((c) => certainties.includes(c));
  const extras = certainties.filter((c) => !order.includes(c));
  const rows = [...present, ...extras];
  return (
    <fieldset className="space-y-1">
      <legend className="font-medium text-zinc-600 dark:text-zinc-400">Certainty legend</legend>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {rows.map((c) => {
          const st = styleFor(c);
          return (
            <li key={c} className="flex items-center gap-1.5 capitalize">
              <svg width={22} height={12} className="text-sky-600 dark:text-sky-400">
                <rect
                  x={1}
                  y={1}
                  width={20}
                  height={10}
                  rx={2}
                  fill={st.outline ? "none" : "currentColor"}
                  fillOpacity={st.fillOpacity}
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeDasharray={st.dashed ? "3 2" : undefined}
                />
              </svg>
              {st.label}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

function SidePanel({
  event,
  framework,
  onClose,
}: {
  event: TimelineEvent;
  framework: string | null;
  onClose: () => void;
}) {
  const r = rangeFor(event, framework);
  return (
    <aside
      aria-label={`Details for ${event.name}`}
      className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-serif text-lg">{event.name}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          ✕
        </button>
      </div>
      <dl className="mt-2 space-y-1">
        <div className="flex gap-2">
          <dt className="text-zinc-500">Dates</dt>
          <dd>
            {formatYear(r.from)} – {formatYear(r.to)}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-zinc-500">Certainty</dt>
          <dd className="capitalize">{event.certainty}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-zinc-500">Provenance</dt>
          <dd className="capitalize">{event.provenance}</dd>
        </div>
        {event.placeId && (
          <div className="flex gap-2">
            <dt className="text-zinc-500">Place</dt>
            <dd>
              <a
                className="underline underline-offset-2"
                href={`/places/${event.placeId}`}
              >
                {event.placeId}
              </a>
            </dd>
          </div>
        )}
        {event.participants.length > 0 && (
          <div className="flex gap-2">
            <dt className="text-zinc-500">Participants</dt>
            <dd className="flex flex-wrap gap-x-2">
              {event.participants.map((p) => (
                <span key={p}>{p}</span>
              ))}
            </dd>
          </div>
        )}
      </dl>
      <a
        className="mt-3 inline-block underline underline-offset-2"
        href={`/events/${event.id}`}
      >
        Open full profile →
      </a>
    </aside>
  );
}
