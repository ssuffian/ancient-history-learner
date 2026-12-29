import { project } from "../geo/ancient-world";

/** From, to, and the outlines: longitude and latitude in hundredths of a degree, in one flat list each. */
export type Span = [from: number, to: number, rings: number[][]];
export type Shapes = Record<string, Span[]>;

export const FIRST = -2000;
export const LAST = 650;

export const spanAt = (spans: Span[] | undefined, year: number) => spans?.find(([from, to]) => from <= year && year <= to);

/** Is this spot inside the outlines? Holes count as outside. */
export function holds(rings: number[][], lat: number, lng: number): boolean {
  const [x, y] = [lng * 100, lat * 100];
  let inside = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside;
    }
  }
  return inside;
}

/** Everyone who ever held a spot, in order. Years that follow each other are joined. */
export function history(shapes: Shapes, lat: number, lng: number): { id: string; from: number; to: number }[] {
  return Object.entries(shapes).flatMap(([id, spans]) => {
    const runs: { id: string; from: number; to: number }[] = [];
    for (const [from, to, rings] of spans) {
      if (!holds(rings, lat, lng)) continue;
      const last = runs.at(-1);
      if (last && from - last.to <= 1) last.to = to;
      else runs.push({ id, from, to });
    }
    return runs;
  }).sort((a, b) => a.from - b.from || a.to - b.to);
}

export const outline = (rings: number[][]) => rings.map((r) => {
  let d = "";
  for (let i = 0; i < r.length; i += 2) {
    const p = project(r[i + 1] / 100, r[i] / 100);
    d += `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }
  return d + "Z";
}).join("");

export interface Window { x: number; y: number; w: number; h: number }
export interface Room { x: number; y: number; r: number }

/** The roomiest spots for a name: inside the outline and the window, best first. `r` is the space around it. */
export function rooms(rings: number[][], view: Window): Room[] {
  const lines = rings.map((r) => {
    const pts: number[] = [];
    for (let i = 0; i < r.length; i += 2) { const p = project(r[i + 1] / 100, r[i] / 100); pts.push(p.x, p.y); }
    return pts;
  });
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const l of lines) for (let i = 0; i < l.length; i += 2) { x0 = Math.min(x0, l[i]); x1 = Math.max(x1, l[i]); y0 = Math.min(y0, l[i + 1]); y1 = Math.max(y1, l[i + 1]); }
  x0 = Math.max(x0, view.x); x1 = Math.min(x1, view.x + view.w); y0 = Math.max(y0, view.y); y1 = Math.min(y1, view.y + view.h);
  if (x0 >= x1 || y0 >= y1) return [];
  const n = 14;
  const found: Room[] = [];
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    const [x, y] = [x0 + ((a + 0.5) / n) * (x1 - x0), y0 + ((b + 0.5) / n) * (y1 - y0)];
    let inside = false;
    let near = Infinity;
    for (const l of lines) for (let i = 0, j = l.length - 2; i < l.length; j = i, i += 2) {
      const [ax, ay, bx, by] = [l[i], l[i + 1], l[j], l[j + 1]];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      const [dx, dy] = [bx - ax, by - ay];
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      near = Math.min(near, (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2);
    }
    if (inside) found.push({ x, y, r: Math.min(Math.sqrt(near), x - view.x, view.x + view.w - x, (y - view.y) * 1.5, (view.y + view.h - y) * 1.5) });
  }
  return found.sort((p, q) => q.r - p.r);
}
