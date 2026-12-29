// Draws the shapes for the places page: public/geo/territories.json, from content/torah/territories.yaml.
// Borders of states come from Cliopatria (Bennett and others, 2025, CC BY 4.0). The rest are our own rough shapes.
// Usage: node scripts/build-territories.mjs <cliopatria.geojson>
import fs from "node:fs";
import * as yaml from "js-yaml";

const [W, E, S, N] = [11, 63, 19, 44.5]; // the same window as src/lib/geo/ancient-world.ts
const [FIRST, LAST] = [-2000, 650];
const K = Math.cos((31 * Math.PI) / 180);

function clip(ring) {
  const sides = [[0, W, 1], [0, E, -1], [1, S, 1], [1, N, -1]];
  return sides.reduce((pts, [axis, v, way]) => pts.flatMap((p, i) => {
    const q = pts[(i + pts.length - 1) % pts.length];
    const inside = (a) => (a[axis] - v) * way >= 0;
    const t = (v - q[axis]) / (p[axis] - q[axis]);
    const meet = [q[0] + t * (p[0] - q[0]), q[1] + t * (p[1] - q[1])];
    return inside(p) ? (inside(q) ? [p] : [meet, p]) : inside(q) ? [meet] : [];
  }), ring);
}
const area = (r) => Math.abs(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + (p[0] * q[1] - q[0] * p[1]); }, 0) / 2);
/** Douglas-Peucker: drops corners closer than `tol` degrees to the line. */
function thin(pts, tol) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts.at(-1)];
  const d = Math.hypot((b[0] - a[0]) * K, b[1] - a[1]);
  let [far, at] = [0, 0];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const h = d === 0 ? Math.hypot((p[0] - a[0]) * K, p[1] - a[1]) : Math.abs((b[0] - a[0]) * K * (a[1] - p[1]) - (a[0] - p[0]) * K * (b[1] - a[1])) / d;
    if (h > far) [far, at] = [h, i];
  }
  return far <= tol ? [a, b] : [...thin(pts.slice(0, at + 1), tol).slice(0, -1), ...thin(pts.slice(at), tol)];
}
/** Longitude and latitude in hundredths of a degree, as one flat list. */
const flat = (ring) => ring.flatMap(([x, y]) => [Math.round(x * 100), Math.round(y * 100)]);

function shapes(rows) {
  const rings = rows.flatMap((f) => (f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates]))
    .flat().map((r) => clip(r.slice(0, -1))).filter((r) => r.length > 2);
  const most = Math.max(0, ...rings.map(area));
  const tol = Math.min(0.06, Math.sqrt(most) * 0.02);
  // Specks left over from drawing are dropped.
  return rings.filter((r) => area(r) > most * 0.004).map((r) => flat(thin([...r, r[0]], tol).slice(0, -1))).filter((r) => r.length >= 6);
}

const { territories } = yaml.load(fs.readFileSync("content/torah/territories.yaml", "utf8"));
const data = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).features.filter((f) => f.geometry);
const out = {};
for (const t of territories) {
  if (t.drawn) { out[t.id] = t.drawn.map((d) => [d.from, d.to, d.rings.map(flat)]); continue; }
  const picks = t.borders.map((b) => ({ from: -Infinity, to: Infinity, ...(typeof b === "string" ? { name: b } : b) }));
  const fits = (b, { Name, FromYear, ToYear }) => b.name === Name && FromYear >= b.from && ToYear <= b.to;
  const rows = data.filter((f) => picks.some((b) => fits(b, f.properties)));
  const missing = picks.filter((b) => !rows.some((f) => fits(b, f.properties))).map((b) => b.name);
  if (missing.length > 0) throw new Error(`${t.id}: not in the dataset: ${missing}`);
  const cuts = [...new Set(rows.flatMap((f) => [f.properties.FromYear, f.properties.ToYear + 1]))].sort((a, b) => a - b);
  const spans = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const [from, to] = [cuts[i], cuts[i + 1] - 1];
    if (to < FIRST || from > LAST) continue;
    const now = rows.filter((f) => f.properties.FromYear <= from && f.properties.ToYear >= to);
    const rings = shapes(now);
    if (rings.length === 0) continue;
    const size = rings.reduce((a, r) => a + r.reduce((s, _, j) => (j % 2 ? s : s + r[j] * r[(j + 3) % r.length] - r[(j + 2) % r.length] * r[j + 1]), 0), 0);
    const last = spans.at(-1);
    // Changes too small to see on this map are left out.
    if (last && last.to === from - 1 && last.rings.length === rings.length && Math.abs(size / last.size - 1) < 0.015) last.to = to;
    else spans.push({ from, to, rings, size });
  }
  if (t.from !== undefined) spans[0].from = t.from;
  if (t.until !== undefined) { while (spans.at(-1).from > t.until) spans.pop(); spans.at(-1).to = t.until; }
  out[t.id] = spans.map((s) => [Math.max(s.from, FIRST), Math.min(s.to, LAST), s.rings]);
}
fs.mkdirSync("public/geo", { recursive: true });
fs.writeFileSync("public/geo/territories.json", JSON.stringify(out));
for (const [id, s] of Object.entries(out)) console.log(id, s.length, "shapes", s[0][0], "to", s.at(-1)[1], JSON.stringify(s).length);
