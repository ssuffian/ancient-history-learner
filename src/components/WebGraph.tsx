"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { WebEdge, WebNode, WebProjection } from "@/lib/projections/types";

// Deterministic layout constants (pixels).
const WIDTH = 700;
const HEIGHT = 700;
const CENTER_X = WIDTH / 2;
const CENTER_Y = HEIGHT / 2;
const RADIUS = 260;
const NODE_RADIUS_FOCUS = 12;
const NODE_RADIUS_NEIGHBOR = 8;

/** Profile route prefix per entity type. */
const PROFILE_PATH: Record<string, string> = {
  person: "/people",
  people: "/peoples",
  place: "/places",
  event: "/events",
};

function profileHref(node: WebNode): string {
  const prefix = PROFILE_PATH[node.type] ?? "/";
  return `${prefix}/${node.id}`;
}

/** Type → color (currentColor-friendly Tailwind text classes) + a legend label. */
const TYPE_STYLES: Record<string, { className: string; label: string; shape: "circle" | "square" }> = {
  person: { className: "text-sky-700 dark:text-sky-400", label: "Person", shape: "circle" },
  people: { className: "text-emerald-700 dark:text-emerald-400", label: "People", shape: "square" },
  place: { className: "text-amber-700 dark:text-amber-400", label: "Place", shape: "circle" },
  event: { className: "text-violet-700 dark:text-violet-400", label: "Event", shape: "square" },
};

function styleFor(type: string) {
  return TYPE_STYLES[type] ?? { className: "text-zinc-700 dark:text-zinc-400", label: type, shape: "circle" as const };
}

interface Neighbor {
  node: WebNode;
  edge: WebEdge;
  /** The "other" node's id relative to the focus, for direction display. */
  direction: "out" | "in";
}

export function WebGraph({ projection }: { projection: WebProjection }) {
  const { nodes, edges } = projection;

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const defaultFocusId = useMemo(() => {
    const firstPerson = nodes.find((n) => n.type === "person");
    return (firstPerson ?? nodes[0])?.id ?? "";
  }, [nodes]);

  const [focusId, setFocusId] = useState<string>(defaultFocusId);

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

  // Neighbors: edges touching the focus, filtered by hidden edge types.
  // Undirected adjacency — the "other" end of the edge is the neighbor.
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
      // A pair of nodes may be connected by multiple edges of different types;
      // keep the graph legible by rendering one line per edge, but dedupe the
      // key so React doesn't warn on collisions.
      const key = `${edge.from}->${edge.to}:${edge.type}:${edge.label ?? ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({ node: other, edge, direction });
    }
    // Deterministic order: sort by neighbor id, then edge type.
    result.sort((a, b) => a.node.id.localeCompare(b.node.id) || a.edge.type.localeCompare(b.edge.type));
    return result;
  }, [focus, edges, hiddenTypes, nodeById]);

  // Deterministic radial layout: even angles around the circle, starting at
  // the top (angle 0 = straight up) and going clockwise. No randomness.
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
    return <p className="text-sm text-zinc-500">No entities to display.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="web-focus-select" className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
          Focus:
        </label>
        <select
          id="web-focus-select"
          aria-label="Focus entity"
          value={focusId}
          onChange={(e) => setFocusId(e.target.value)}
          className="rounded border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        >
          {nodes.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name} ({styleFor(n.type).label})
            </option>
          ))}
        </select>
        <Link
          href={profileHref(focus)}
          className="text-sm underline underline-offset-2 text-zinc-600 dark:text-zinc-400"
        >
          Open profile →
        </Link>
      </div>

      <fieldset className="space-y-1">
        <legend className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
          Edge types
        </legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {edgeTypes.map((type) => (
            <label key={type} className="flex items-center gap-1.5 capitalize">
              <input
                type="checkbox"
                checked={!hiddenTypes.has(type)}
                onChange={() => toggleType(type)}
                aria-label={type}
                className="accent-sky-600 dark:accent-sky-400"
              />
              {type}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="overflow-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <svg
          width={WIDTH}
          height={HEIGHT}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`Ego graph centered on ${focus.name}`}
          className="block"
        >
          {/* Edges: line from center to each neighbor, labeled by type. */}
          <g>
            {neighbors.map((nb, i) => {
              const pos = positions.get(i);
              if (!pos) return null;
              const midX = (CENTER_X + pos.x) / 2;
              const midY = (CENTER_Y + pos.y) / 2;
              const label = nb.edge.label ? `${nb.edge.type} (${nb.edge.label})` : nb.edge.type;
              return (
                <g key={`${nb.edge.from}-${nb.edge.to}-${nb.edge.type}-${i}`} data-edge-type={nb.edge.type}>
                  <line
                    x1={CENTER_X}
                    y1={CENTER_Y}
                    x2={pos.x}
                    y2={pos.y}
                    stroke="currentColor"
                    strokeOpacity={0.4}
                    className="text-zinc-500 dark:text-zinc-400"
                  />
                  <text
                    x={midX}
                    y={midY}
                    textAnchor="middle"
                    fontSize={10}
                    className="fill-zinc-500 dark:fill-zinc-400"
                  >
                    {label}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Neighbor nodes */}
          <g>
            {neighbors.map((nb, i) => {
              const pos = positions.get(i);
              if (!pos) return null;
              const st = styleFor(nb.node.type);
              return (
                <g
                  key={`${nb.node.id}-${nb.edge.type}-${i}`}
                  data-node-id={nb.node.id}
                  data-node-type={nb.node.type}
                >
                  <g
                    className={`cursor-pointer ${st.className}`}
                    onClick={() => setFocusId(nb.node.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setFocusId(nb.node.id);
                    }}
                  >
                    <title>
                      {nb.node.name} — {st.label} — click to re-center
                    </title>
                    <NodeShape
                      x={pos.x}
                      y={pos.y}
                      r={NODE_RADIUS_NEIGHBOR}
                      shape={st.shape}
                    />
                    <text
                      x={pos.x}
                      y={pos.y + NODE_RADIUS_NEIGHBOR + 14}
                      textAnchor="middle"
                      fontSize={12}
                      className="fill-zinc-700 dark:fill-zinc-200"
                    >
                      {nb.node.name}
                    </text>
                  </g>
                  <foreignObject
                    x={pos.x + NODE_RADIUS_NEIGHBOR + 2}
                    y={pos.y - 9}
                    width={18}
                    height={18}
                  >
                    <Link
                      href={profileHref(nb.node)}
                      title={`Open ${nb.node.name}'s profile`}
                      aria-label={`Open ${nb.node.name}'s profile`}
                      className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white text-[11px] leading-none text-zinc-600 no-underline shadow-sm ring-1 ring-zinc-300 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700 dark:hover:bg-zinc-800"
                    >
                      ↗
                    </Link>
                  </foreignObject>
                </g>
              );
            })}
          </g>

          {/* Focus node, at center */}
          <g data-node-id={focus.id} data-node-type={focus.type} className={styleFor(focus.type).className}>
            <title>{focus.name} — focus</title>
            <NodeShape x={CENTER_X} y={CENTER_Y} r={NODE_RADIUS_FOCUS} shape={styleFor(focus.type).shape} filled />
            <text
              x={CENTER_X}
              y={CENTER_Y + NODE_RADIUS_FOCUS + 16}
              textAnchor="middle"
              fontSize={14}
              fontWeight={700}
              className="fill-zinc-900 dark:fill-zinc-50"
            >
              {focus.name}
            </text>
          </g>
        </svg>
      </div>

      <Legend />

      {neighbors.length === 0 && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No visible connections for {focus.name} with the current edge-type filters.
        </p>
      )}
    </div>
  );
}

function NodeShape({
  x,
  y,
  r,
  shape,
  filled = false,
}: {
  x: number;
  y: number;
  r: number;
  shape: "circle" | "square";
  filled?: boolean;
}) {
  if (shape === "square") {
    return (
      <rect
        x={x - r}
        y={y - r}
        width={r * 2}
        height={r * 2}
        rx={2}
        fill="currentColor"
        fillOpacity={filled ? 1 : 0.75}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    );
  }
  return (
    <circle
      cx={x}
      cy={y}
      r={r}
      fill="currentColor"
      fillOpacity={filled ? 1 : 0.75}
      stroke="currentColor"
      strokeWidth={1.5}
    />
  );
}

function Legend() {
  const entries = Object.entries(TYPE_STYLES);
  return (
    <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-600 dark:text-zinc-400">
      <span className="font-medium">Legend:</span>
      {entries.map(([type, st]) => (
        <span key={type} className={`flex items-center gap-1.5 ${st.className}`}>
          <svg width={16} height={16}>
            <NodeShape x={8} y={8} r={6} shape={st.shape} filled />
          </svg>
          <span className="text-zinc-600 dark:text-zinc-400">{st.label}</span>
        </span>
      ))}
    </div>
  );
}
