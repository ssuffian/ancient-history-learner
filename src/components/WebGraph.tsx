"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { StoryRef, WebEdge, WebNode, WebProjection } from "@/lib/projections/types";
import type { EntityType, RelType } from "@/lib/schema";
import { derivedGloss } from "@/lib/projections/build";
import type { DerivedVia } from "@/lib/graph";
import { ROUTE } from "@/components/EntityLink";
import { FigureFrame } from "@/components/FigureFrame";
import { StoryChip } from "@/components/StoryChip";
import { cn } from "@/lib/utils";

// Deterministic radial layout (pixels). No randomness anywhere.
const WIDTH = 720;
const HEIGHT = 560;
const CENTER_X = WIDTH / 2;
const CENTER_Y = HEIGHT / 2;
const RADIUS = 205;
const NODE_R_FOCUS = 15;
const NODE_R_NEIGHBOR = 10;
/** Above this neighbor count the spoke labels are hover-only, never drawn at
 *  rest — a hub with many spokes would otherwise overprint itself. */
const LABEL_CROWD_LIMIT = 5;

/**
 * Humanized relationship phrases. Edges are authored from the `from` node's
 * perspective, so `PHRASE` reads correctly when the focus IS the `from` node
 * (an "out" spoke). When the focus is instead the `to` node (an "in" spoke),
 * the authored phrasing would misrepresent the relationship ("son of" pointing
 * the wrong way), so we substitute the reversed phrase from `PHRASE_REVERSED`
 * and deliberately ignore any authored `edge.label` — that label, too, was
 * written from the other end. Symmetric relations (marriage, conflict,
 * alliance, covenant) reverse to themselves. This keeps every spoke's phrasing
 * accurate and consistent regardless of which end is in focus.
 */
const PHRASE: Record<RelType, string> = {
  descent: "descends from",
  marriage: "married",
  "tribal-membership": "belongs to",
  conflict: "fought",
  alliance: "allied with",
  covenant: "covenant with",
  succession: "succeeded",
};
const PHRASE_REVERSED: Record<RelType, string> = {
  descent: "ancestor of",
  marriage: "married",
  "tribal-membership": "includes",
  conflict: "fought",
  alliance: "allied with",
  covenant: "covenant with",
  succession: "succeeded by",
};

/** The phrase to show for a spoke, given the focus's role on the edge.
 *  DERIVED edges are symmetric co-occurrences and always read as "appears
 *  together in …" — never worded like an authored relationship. */
function phraseFor(edge: WebEdge, direction: "out" | "in"): string {
  if (edge.derived && edge.via) {
    return `appears together ${derivedGloss(edge.via as DerivedVia)}`;
  }
  const type = edge.type as RelType;
  if (direction === "out") return edge.label ?? PHRASE[type] ?? edge.type;
  return PHRASE_REVERSED[type] ?? PHRASE[type] ?? edge.type;
}

type Shape = "circle" | "double" | "square" | "diamond";

/** Type → mark shape + legend label. Type is conveyed by SHAPE, not color:
 *  all marks are light limestone incised into the basalt tablet. */
const TYPE_META: Record<string, { label: string; shape: Shape }> = {
  person: { label: "Person", shape: "circle" },
  people: { label: "People", shape: "double" },
  place: { label: "Place", shape: "square" },
  event: { label: "Event", shape: "diamond" },
};
function metaFor(type: string) {
  return TYPE_META[type] ?? { label: type, shape: "circle" as Shape };
}

function profileHref(node: WebNode): string {
  const seg = ROUTE[node.type as EntityType];
  return seg ? `/${seg}/${node.id}` : `/${node.id}`;
}

/** One authored edge touching the focus, with its focus-relative phrasing. */
interface EdgeRef {
  edge: WebEdge;
  direction: "out" | "in";
  phrase: string;
}

/**
 * A merged neighbor: exactly one entity, however many edges connect it to the
 * focus. `phrases` holds every distinct gloss (shortest first, so `phrases[0]`
 * is the highest-signal primary); `extraCount` drives the "+N more" affordance.
 */
interface Neighbor {
  node: WebNode;
  phrases: string[];
  primaryPhrase: string;
  primaryType: string;
  extraCount: number;
  stories: StoryRef[];
  /** True when EVERY edge to this neighbor is derived (authored suppresses
   *  derived at build time, so a pair is one or the other, never both). */
  derived: boolean;
}

export function WebGraph({ projection }: { projection: WebProjection }) {
  const { nodes, edges } = projection;
  const searchParams = useSearchParams();

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  // Default focus = the most important PERSON (see Graph.importanceOf) — David
  // today — falling back to the most important node of any type when there are
  // no persons. Persons are preferred because collective hubs (Israelites)
  // out-score every protagonist on raw degree, and a tribe is a poor first
  // answer to "who stands around whom". Not an alphabetical accident either
  // way. Ties break on the incoming node order.
  const defaultFocusId = useMemo(() => {
    let bestPerson: WebNode | undefined;
    let bestAny: WebNode | undefined;
    for (const n of nodes) {
      if (!bestAny || (n.importance ?? 0) > (bestAny.importance ?? 0)) bestAny = n;
      if (n.type === "person" && (!bestPerson || (n.importance ?? 0) > (bestPerson.importance ?? 0)))
        bestPerson = n;
    }
    return (bestPerson ?? bestAny)?.id ?? "";
  }, [nodes]);

  // Initialize from ?focus=<id> when it names a real node; otherwise fall back
  // to the default. Mirrors the timeline's ?at= pattern.
  const [focusId, setFocusId] = useState<string>(() => {
    const requested = searchParams.get("focus");
    return requested && nodeById.has(requested) ? requested : defaultFocusId;
  });

  // Sync the focus to the URL without a navigation (pure replaceState, no
  // router.push) so deep-links like /web?focus=saul work while the page stays
  // statically prerendered.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (focusId) params.set("focus", focusId);
    else params.delete("focus");
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [focusId]);

  // Thread chips are AUTHORED types only; derived edges live behind their own
  // "Shared history" toggle instead.
  const edgeTypes = useMemo(
    () => [...new Set(edges.filter((e) => !e.derived).map((e) => e.type))].sort(),
    [edges],
  );
  const hasDerived = useMemo(() => edges.some((e) => e.derived), [edges]);

  // Threads are click-to-ISOLATE, not click-to-exclude. `isolated === null`
  // means all threads are on (the default); otherwise only that one thread is
  // shown. Clicking the active thread again clears back to all.
  const [isolated, setIsolated] = useState<string | null>(null);
  const toggleThread = (type: string) =>
    setIsolated((prev) => (prev === type ? null : type));
  const threadVisible = (type: string) => isolated === null || type === isolated;

  // "Shared history" (derived co-occurrence) edges: ON by default, toggled by
  // their own chip. Isolating an authored thread hides them too — isolation
  // means "only those ties".
  const [showDerived, setShowDerived] = useState(true);
  const derivedVisible = showDerived && isolated === null;

  const focus = nodeById.get(focusId) ?? null;

  // Hovered/focused neighbor id — reveals that spoke's label and re-center
  // control, and (on a crowded hub) is the only way labels appear at all.
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Neighbors: every edge touching the focus (minus hidden threads), grouped by
  // the OTHER entity so a pair joined by several relationships renders as ONE
  // node and ONE spoke. Deterministic order throughout.
  const neighbors: Neighbor[] = useMemo(() => {
    if (!focus) return [];
    const groups = new Map<string, EdgeRef[]>();
    for (const edge of edges) {
      if (edge.derived ? !derivedVisible : !threadVisible(edge.type)) continue;
      let otherId: string | null = null;
      let direction: "out" | "in" = "out";
      if (edge.from === focus.id) {
        otherId = edge.to;
        direction = "out";
      } else if (edge.to === focus.id) {
        otherId = edge.from;
        direction = "in";
      }
      if (!otherId || !nodeById.has(otherId)) continue;
      const list = groups.get(otherId) ?? [];
      list.push({ edge, direction, phrase: phraseFor(edge, direction) });
      groups.set(otherId, list);
    }

    const result: Neighbor[] = [];
    for (const [otherId, refs] of groups) {
      const node = nodeById.get(otherId)!;
      // Primary = highest-signal gloss = shortest phrase (ties broken
      // alphabetically, then by edge type, for determinism).
      const sorted = [...refs].sort(
        (a, b) =>
          a.phrase.length - b.phrase.length ||
          a.phrase.localeCompare(b.phrase) ||
          a.edge.type.localeCompare(b.edge.type),
      );
      const phrases: string[] = [];
      for (const r of sorted) if (!phrases.includes(r.phrase)) phrases.push(r.phrase);
      // Merge stories across the folded edges, unique by id, sorted by title.
      const storyById = new Map<string, StoryRef>();
      for (const r of refs) for (const s of r.edge.stories) storyById.set(s.id, s);
      const stories = [...storyById.values()].sort((a, b) => a.title.localeCompare(b.title));
      result.push({
        node,
        phrases,
        primaryPhrase: phrases[0],
        primaryType: sorted[0].edge.type,
        extraCount: phrases.length - 1,
        stories,
        derived: refs.every((r) => Boolean(r.edge.derived)),
      });
    }
    result.sort((a, b) => a.node.id.localeCompare(b.node.id));
    return result;
  }, [focus, edges, isolated, derivedVisible, nodeById]);

  // Even angles around the circle, starting at the top, clockwise. Pure.
  const positions = useMemo(() => {
    const n = neighbors.length;
    const map = new Map<number, { x: number; y: number }>();
    neighbors.forEach((_, i) => {
      const angle = n > 0 ? (2 * Math.PI * i) / n - Math.PI / 2 : 0;
      map.set(i, {
        x: CENTER_X + RADIUS * Math.cos(angle),
        y: CENTER_Y + RADIUS * Math.sin(angle),
      });
    });
    return map;
  }, [neighbors]);

  if (!focus) {
    return <p className="text-sm text-foreground/60">No entities to display.</p>;
  }

  const focusMeta = metaFor(focus.type);
  // On a crowded hub, rest-state labels overprint — show them on hover only.
  const labelsAtRest = neighbors.length <= LABEL_CROWD_LIMIT;

  return (
    <div className="space-y-6">
      {/* Controls: quiet focus select + isolate-on-tap thread chips. */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="web-focus-select" className="eyebrow mr-1">
            Focus
          </label>
          <select
            id="web-focus-select"
            aria-label="Focus entity"
            value={focusId}
            onChange={(e) => setFocusId(e.target.value)}
            className="rounded-sm border border-limestone-line bg-background px-2.5 py-1 text-sm text-foreground"
          >
            {nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name} · {metaFor(n.type).label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow mr-1">Threads</span>
            {edgeTypes.map((type) => (
              <ChipButton
                key={type}
                active={threadVisible(type)}
                onClick={() => toggleThread(type)}
              >
                {type}
              </ChipButton>
            ))}
            {hasDerived && (
              <ChipButton
                active={derivedVisible}
                onClick={() => setShowDerived((prev) => !prev)}
                data-derived-toggle
              >
                Shared history
              </ChipButton>
            )}
          </div>
          <p className="font-prose text-sm text-foreground/55">
            Tap a thread to see only those ties — descent draws the family tree. Shared
            history shows who appears together in the same events and stories.
          </p>
        </div>
      </div>

      {/* Focus header — the answer's subject, in the display face. */}
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-display text-3xl font-semibold tracking-tight">{focus.name}</h2>
        <Link
          href={profileHref(focus)}
          className="text-sm text-lapis underline-offset-2 hover:underline"
        >
          Open profile →
        </Link>
      </div>

      {/* The tablet: the picture. */}
      <FigureFrame
        title={`Around ${focus.name}`}
        legend={<Legend />}
        caption="Hover a tie to read it; tap a neighbor's Focus button to re-center, or the arrow to open a profile."
      >
        <svg
          width={WIDTH}
          height={HEIGHT}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`Connections centered on ${focus.name}`}
          className="mx-auto block max-w-full text-limestone"
        >
          {/* Spokes: line + humanized phrase, placed away from the focus mark. */}
          <g>
            {neighbors.map((nb, i) => {
              const pos = positions.get(i);
              if (!pos) return null;
              const showLabel = labelsAtRest || hoveredId === nb.node.id;
              // Sit the label 62% of the way out — clear of the focus mark at
              // the centre, never drawn across it.
              const labelX = CENTER_X + (pos.x - CENTER_X) * 0.62;
              const labelY = CENTER_Y + (pos.y - CENTER_Y) * 0.62;
              const label =
                nb.extraCount > 0 ? `${nb.primaryPhrase}  ·  +${nb.extraCount} more` : nb.primaryPhrase;
              return (
                <g
                  key={`spoke-${nb.node.id}`}
                  data-spoke
                  data-edge-type={nb.primaryType}
                  data-derived={nb.derived || undefined}
                >
                  <line
                    x1={CENTER_X}
                    y1={CENTER_Y}
                    x2={pos.x}
                    y2={pos.y}
                    stroke="currentColor"
                    // Derived ties are second-class: dashed and fainter.
                    strokeDasharray={nb.derived ? "4 4" : undefined}
                    strokeOpacity={
                      hoveredId === nb.node.id ? (nb.derived ? 0.5 : 0.7) : nb.derived ? 0.2 : 0.35
                    }
                    strokeWidth={hoveredId === nb.node.id ? 1.75 : 1.25}
                  />
                  {showLabel && (
                    <text
                      x={labelX}
                      y={labelY}
                      textAnchor="middle"
                      className="fill-limestone font-prose"
                      fontSize={11}
                      // Basalt halo so a label never smears into a crossing
                      // line or mark — the stroke is painted UNDER the glyphs.
                      style={{
                        paintOrder: "stroke",
                        stroke: "var(--basalt)",
                        strokeWidth: 3,
                        strokeLinejoin: "round",
                      }}
                    >
                      {label}
                    </text>
                  )}
                  <title>{nb.phrases.join(" · ")}</title>
                </g>
              );
            })}
          </g>

          {/* Neighbor marks. */}
          <g>
            {neighbors.map((nb, i) => {
              const pos = positions.get(i);
              if (!pos) return null;
              const meta = metaFor(nb.node.type);
              const hovered = hoveredId === nb.node.id;
              return (
                <g
                  key={`node-${nb.node.id}`}
                  data-node-id={nb.node.id}
                  data-node-type={nb.node.type}
                  onMouseEnter={() => setHoveredId(nb.node.id)}
                  onMouseLeave={() => setHoveredId((cur) => (cur === nb.node.id ? null : cur))}
                >
                  <g
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`Re-center on ${nb.node.name}`}
                    onClick={() => setFocusId(nb.node.id)}
                    onFocus={() => setHoveredId(nb.node.id)}
                    onBlur={() => setHoveredId((cur) => (cur === nb.node.id ? null : cur))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setFocusId(nb.node.id);
                      }
                    }}
                  >
                    {/* Single text child — React hoists multi-child <title>s
                        and the server/client trees then disagree (hydration). */}
                    <title>{`${nb.node.name} — ${meta.label} — click to re-center`}</title>
                    <NodeShape x={pos.x} y={pos.y} r={NODE_R_NEIGHBOR} shape={meta.shape} />
                    <text
                      x={pos.x}
                      y={pos.y + NODE_R_NEIGHBOR + 16}
                      textAnchor="middle"
                      className="fill-limestone font-prose"
                      fontSize={13}
                    >
                      {nb.node.name}
                    </text>
                  </g>
                  {/* Labeled re-center control — a real button, not a bare
                      icon. Appears on hover/focus so the tablet stays calm. */}
                  <foreignObject
                    x={pos.x - 26}
                    y={pos.y + NODE_R_NEIGHBOR + 22}
                    width={52}
                    height={24}
                    className={cn(
                      "transition-opacity",
                      hovered ? "opacity-100" : "pointer-events-none opacity-0",
                    )}
                    aria-hidden={!hovered}
                  >
                    <button
                      type="button"
                      aria-label={`Focus on ${nb.node.name}`}
                      tabIndex={hovered ? 0 : -1}
                      onClick={() => setFocusId(nb.node.id)}
                      className="mx-auto block rounded-full bg-lapis px-2.5 py-0.5 text-[11px] font-medium leading-none text-white shadow-sm"
                    >
                      Focus
                    </button>
                  </foreignObject>
                  <foreignObject x={pos.x + NODE_R_NEIGHBOR + 3} y={pos.y - 10} width={20} height={20}>
                    <Link
                      href={profileHref(nb.node)}
                      aria-label={`Open ${nb.node.name}'s profile`}
                      className="flex h-5 w-5 items-center justify-center rounded-full bg-limestone/10 text-[11px] leading-none text-limestone no-underline ring-1 ring-limestone/30 hover:bg-limestone/20"
                    >
                      ↗
                    </Link>
                  </foreignObject>
                </g>
              );
            })}
          </g>

          {/* Focus mark — the active center, in lapis. */}
          <g data-node-id={focus.id} data-node-type={focus.type}>
            <title>{`${focus.name} — focus`}</title>
            <NodeShape x={CENTER_X} y={CENTER_Y} r={NODE_R_FOCUS} shape={focusMeta.shape} active />
            <text
              x={CENTER_X}
              y={CENTER_Y + NODE_R_FOCUS + 20}
              textAnchor="middle"
              className="fill-limestone font-display"
              fontSize={16}
              fontWeight={600}
            >
              {focus.name}
            </text>
          </g>
        </svg>
      </FigureFrame>

      {/* The ledger: the answer in words. Filters in lock-step with the tablet. */}
      {neighbors.length === 0 ? (
        <p className="text-sm text-foreground/60">
          No visible connections for {focus.name} with the current thread filters.
        </p>
      ) : (
        <ul
          data-web-ledger
          className="divide-y divide-limestone-line rounded-sm border border-limestone-line"
        >
          {neighbors.map((nb) => (
            <li
              key={`row-${nb.node.id}`}
              data-ledger-row
              data-edge-type={nb.primaryType}
              data-derived={nb.derived || undefined}
              className={cn(
                "flex flex-wrap items-baseline gap-x-2 gap-y-1 px-4 py-3 text-sm",
                // Derived rows sit quieter — computed, not claimed.
                nb.derived && "text-foreground/60",
              )}
            >
              <span className="text-foreground/55">{focus.name}</span>
              <span className={cn("italic", nb.derived ? "text-foreground/55" : "text-foreground/75")}>
                {nb.primaryPhrase}
              </span>
              <Link
                href={profileHref(nb.node)}
                className="font-medium text-lapis underline-offset-2 hover:underline"
              >
                {nb.node.name}
              </Link>
              {nb.extraCount > 0 && (
                // Every folded gloss stays visible here — the merged edge's
                // full detail ("+N more" lives on the spoke label; the ledger
                // simply names them all).
                <span className="text-foreground/50">
                  (also {nb.phrases.slice(1).join(", ")})
                </span>
              )}
              {nb.stories.length > 0 && (
                <span className="ml-1 flex flex-wrap items-center gap-1.5">
                  {nb.stories.map((s) => (
                    <StoryChip key={s.id} id={s.id} title={s.title} />
                  ))}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NodeShape({
  x,
  y,
  r,
  shape,
  active = false,
}: {
  x: number;
  y: number;
  r: number;
  shape: Shape;
  active?: boolean;
}) {
  const common = {
    fill: active ? "var(--lapis)" : "currentColor",
    fillOpacity: active ? 1 : 0.18,
    stroke: active ? "var(--lapis)" : "currentColor",
    strokeWidth: active ? 2 : 1.5,
  } as const;

  if (shape === "square") {
    return <rect x={x - r} y={y - r} width={r * 2} height={r * 2} rx={2} {...common} />;
  }
  if (shape === "diamond") {
    const pts = `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`;
    return <polygon points={pts} {...common} />;
  }
  if (shape === "double") {
    return (
      <g>
        <circle cx={x} cy={y} r={r} {...common} />
        <circle
          cx={x}
          cy={y}
          r={r - 3.5}
          fill="none"
          stroke={active ? "var(--basalt)" : "currentColor"}
          strokeOpacity={active ? 0.6 : 0.9}
          strokeWidth={1.25}
        />
      </g>
    );
  }
  return <circle cx={x} cy={y} r={r} {...common} />;
}

function ChipButton({
  active,
  onClick,
  children,
  ...rest
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      {...rest}
      className={cn(
        "rounded-full border px-3 py-1 text-sm capitalize transition-colors",
        active
          ? "border-lapis bg-lapis/10 text-lapis"
          : "border-limestone-line text-foreground/50 hover:bg-foreground/5",
      )}
    >
      {children}
    </button>
  );
}

/** Legend for the tablet's legend slot: shape = entity type, plus the dashed
 *  line that marks computed "shared history" ties apart from authored ones. */
function Legend() {
  return (
    <>
      {Object.entries(TYPE_META).map(([type, meta]) => (
        <span key={type} className="flex items-center gap-1.5 text-limestone/70">
          <svg width={16} height={16} className="text-limestone" aria-hidden>
            <NodeShape x={8} y={8} r={5} shape={meta.shape} />
          </svg>
          {meta.label}
        </span>
      ))}
      <span className="flex items-center gap-1.5 text-limestone/70">
        <svg width={20} height={16} className="text-limestone" aria-hidden>
          <line
            x1={1}
            y1={8}
            x2={19}
            y2={8}
            stroke="currentColor"
            strokeOpacity={0.5}
            strokeDasharray="4 4"
            strokeWidth={1.25}
          />
        </svg>
        Shared history (computed)
      </span>
    </>
  );
}
