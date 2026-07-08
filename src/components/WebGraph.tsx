"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { WebEdge, WebNode, WebProjection } from "@/lib/projections/types";
import type { EntityType, RelType } from "@/lib/schema";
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

/** The phrase to show for a spoke, given the focus's role on the edge. */
function phraseFor(edge: WebEdge, direction: "out" | "in"): string {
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

interface Neighbor {
  node: WebNode;
  edge: WebEdge;
  /** "out" → focus is the edge's `from`; "in" → focus is the `to`. */
  direction: "out" | "in";
  phrase: string;
}

export function WebGraph({ projection }: { projection: WebProjection }) {
  const { nodes, edges } = projection;
  const searchParams = useSearchParams();

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const defaultFocusId = useMemo(() => {
    const firstPerson = nodes.find((n) => n.type === "person");
    return (firstPerson ?? nodes[0])?.id ?? "";
  }, [nodes]);

  // Initialize from ?focus=<id> when it names a real node; otherwise fall back
  // to the default (first person). Mirrors the timeline's ?at= pattern.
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

  const edgeTypes = useMemo(() => [...new Set(edges.map((e) => e.type))].sort(), [edges]);
  const [hiddenTypes, setHiddenTypes] = useState<Set<string>>(new Set());

  const toggleType = (type: string) => {
    setHiddenTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const focus = nodeById.get(focusId) ?? null;

  // Neighbors: edges touching the focus, minus hidden types. Undirected
  // adjacency — the "other" end of each edge is a neighbor. Deterministic order.
  const neighbors: Neighbor[] = useMemo(() => {
    if (!focus) return [];
    const result: Neighbor[] = [];
    const seen = new Set<string>();
    for (const edge of edges) {
      if (hiddenTypes.has(edge.type)) continue;
      let otherId: string | null = null;
      let direction: "out" | "in" = "out";
      if (edge.from === focus.id) {
        otherId = edge.to;
        direction = "out";
      } else if (edge.to === focus.id) {
        otherId = edge.from;
        direction = "in";
      }
      if (!otherId) continue;
      const other = nodeById.get(otherId);
      if (!other) continue;
      // One line per edge; dedupe identical spokes so keys never collide.
      const key = `${edge.from}->${edge.to}:${edge.type}:${edge.label ?? ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({ node: other, edge, direction, phrase: phraseFor(edge, direction) });
    }
    result.sort(
      (a, b) => a.node.id.localeCompare(b.node.id) || a.edge.type.localeCompare(b.edge.type),
    );
    return result;
  }, [focus, edges, hiddenTypes, nodeById]);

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

  return (
    <div className="space-y-6">
      {/* Controls: quiet focus select + edge-type filter chips. */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="web-focus-select"
            className="eyebrow mr-1"
          >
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
        <div className="flex flex-wrap items-center gap-2">
          <span className="eyebrow mr-1">Threads</span>
          {edgeTypes.map((type) => (
            <ChipButton
              key={type}
              active={!hiddenTypes.has(type)}
              onClick={() => toggleType(type)}
            >
              {type}
            </ChipButton>
          ))}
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
        caption="Click a neighbor to re-center; use the arrow to open a profile."
      >
        <svg
          width={WIDTH}
          height={HEIGHT}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`Connections centered on ${focus.name}`}
          className="mx-auto block max-w-full text-limestone"
        >
          {/* Spokes: line + humanized phrase at the midpoint. */}
          <g>
            {neighbors.map((nb, i) => {
              const pos = positions.get(i);
              if (!pos) return null;
              const midX = CENTER_X + (pos.x - CENTER_X) * 0.55;
              const midY = CENTER_Y + (pos.y - CENTER_Y) * 0.55;
              return (
                <g key={`spoke-${keyOf(nb)}-${i}`} data-edge-type={nb.edge.type}>
                  <line
                    x1={CENTER_X}
                    y1={CENTER_Y}
                    x2={pos.x}
                    y2={pos.y}
                    stroke="currentColor"
                    strokeOpacity={0.35}
                    strokeWidth={1.25}
                  />
                  <text
                    x={midX}
                    y={midY}
                    textAnchor="middle"
                    className="fill-limestone/70 font-prose"
                    fontSize={11}
                  >
                    {nb.phrase}
                  </text>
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
              return (
                <g key={`node-${keyOf(nb)}-${i}`} data-node-id={nb.node.id} data-node-type={nb.node.type}>
                  <g
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`Re-center on ${nb.node.name}`}
                    onClick={() => setFocusId(nb.node.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setFocusId(nb.node.id);
                      }
                    }}
                  >
                    <title>
                      {nb.node.name} — {meta.label} — click to re-center
                    </title>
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
            <title>{focus.name} — focus</title>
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
        <ul data-web-ledger className="divide-y divide-limestone-line rounded-sm border border-limestone-line">
          {neighbors.map((nb, i) => (
            <li
              key={`row-${keyOf(nb)}-${i}`}
              data-ledger-row
              data-edge-type={nb.edge.type}
              className="flex flex-wrap items-baseline gap-x-2 gap-y-1 px-4 py-3 text-sm"
            >
              <span className="text-foreground/55">{focus.name}</span>
              <span className="italic text-foreground/75">{nb.phrase}</span>
              <Link
                href={profileHref(nb.node)}
                className="font-medium text-lapis underline-offset-2 hover:underline"
              >
                {nb.node.name}
              </Link>
              {nb.edge.stories.length > 0 && (
                <span className="ml-1 flex flex-wrap items-center gap-1.5">
                  {nb.edge.stories.map((s) => (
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

function keyOf(nb: Neighbor): string {
  return `${nb.edge.from}->${nb.edge.to}:${nb.edge.type}:${nb.edge.label ?? ""}`;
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

/** Legend for the tablet's legend slot: shape = entity type. */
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
    </>
  );
}
