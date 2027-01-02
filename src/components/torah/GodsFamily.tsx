import type { GodsFamily as Family } from "@/lib/torah/schema";
import { Cites, type SourceNames } from "./Cites";
import { Words } from "./Words";

const INK = { god: "var(--voice-neighbors)", lord: "var(--lapis)" };
/** Where each god stands in the picture: center x and top y, by id. */
const AT: Record<string, [number, number]> = { el: [118, 8], asherah: [282, 8], baal: [62, 112], anat: [154, 112], yam: [246, 112], mot: [338, 112] };
const W = 84, H = 42, LORD = 268;

function Box({ x, y, name, job }: { x: number; y: number; name: string; job: string }) {
  return (
    <g textAnchor="middle">
      <rect x={x - W / 2} y={y} width={W} height={H} rx={6} fill="var(--card)" stroke={INK.god} strokeWidth={1.5} />
      <text x={x} y={y + 18} fontSize={14} fontWeight={700} fill="currentColor">{name}</text>
      <text x={x} y={y + 33} fontSize={11} fill="currentColor">{job}</text>
    </g>
  );
}

const Note = ({ x, y, lines, anchor = "middle" }: { x: number; y: number; lines: string[]; anchor?: "start" | "middle" | "end" }) => (
  <text x={x} y={y} fontSize={11} fontWeight={600} textAnchor={anchor} fill="currentColor">
    {lines.map((l, i) => <tspan key={l} x={x} dy={i ? 13 : 0}>{l}</tspan>)}
  </text>
);

/** The gods of Ugarit as a family tree, with a line from each to what became of it in the Bible. */
export function GodsFamily({ family, sources }: { family: Family; sources: SourceNames }) {
  const { gods } = family;
  const mid = 178;
  return (
    <section aria-labelledby="gods" className="space-y-6">
      <div className="max-w-2xl space-y-2">
        <h2 id="gods" className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight">{family.title}</h2>
        <p className="font-prose text-lg leading-relaxed"><Words text={family.intro} /></p>
      </div>
      <svg viewBox="0 0 400 316" role="img" aria-label={family.alt} className="w-full max-w-2xl">
        <defs>
          <marker id="gods-tip" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={7} markerHeight={7} orient="auto-start-reverse"><path d="M0 0 8 4 0 8z" fill={INK.lord} /></marker>
        </defs>
        {/* The family: a double line for the marriage, and one branch to each child. */}
        <g stroke={INK.god} strokeWidth={1.5} fill="none">
          <path d="M160 27H240M160 31H240" />
          <path d="M200 31V84M62 84H338" />
          {["baal", "anat", "yam", "mot"].map((id) => <path key={id} d={`M${AT[id][0]} 84V112`} strokeDasharray={id === "baal" || id === "anat" ? "4 3" : undefined} />)}
        </g>
        {/* What the Bible does with each. */}
        <g stroke={INK.lord} fill="none">
          <path d={`M76 29H10V${LORD}`} strokeWidth={3} />
          <path d={`M324 29H390V${LORD}`} strokeWidth={1.5} strokeDasharray="5 4" />
          <path d={`M62 154V${mid - 10}M62 ${mid + 34}V${LORD - 3}`} strokeWidth={1.5} strokeDasharray="5 4" markerEnd="url(#gods-tip)" />
          <path d={`M246 ${LORD}V${mid + 36}`} strokeWidth={1.5} markerEnd="url(#gods-tip)" />
          <path d={`M338 ${LORD}V${mid + 36}`} strokeWidth={1.5} markerEnd="url(#gods-tip)" />
        </g>
        {gods.map((g) => <Box key={g.id} x={AT[g.id][0]} y={AT[g.id][1]} name={g.name} job={g.job} />)}
        {gods.filter((g) => AT[g.id][1] > 50).map((g) => <Note key={g.id} x={AT[g.id][0]} y={mid + 4} lines={g.mark} />)}
        <Note x={16} y={68} lines={gods[0].mark} anchor="start" />
        <Note x={384} y={68} lines={gods[1].mark} anchor="end" />
        <rect x={2} y={LORD} width={396} height={44} rx={6} fill={INK.lord} />
        <text x={200} y={LORD + 19} fontSize={15} fontWeight={700} textAnchor="middle" fill="var(--limestone)" className="dark:fill-[#17191c]">The LORD (YHWH)</text>
        <text x={200} y={LORD + 35} fontSize={11} textAnchor="middle" fill="var(--limestone)" className="dark:fill-[#17191c]">the God of Israel, perhaps from the lands to the south</text>
      </svg>
      <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {gods.map((g) => (
          <div key={g.id} className="space-y-1.5 border-t border-[var(--limestone-line)] pt-3">
            <dt className="font-display text-lg font-semibold leading-snug">{g.name}, <span className="font-normal">{g.role}</span></dt>
            <dd className="leading-relaxed"><Words text={g.text} /></dd>
            <dd className="leading-relaxed"><strong className="text-sm">In the Hebrew Bible: </strong><Words text={g.bible} /></dd>
            <dd><Cites cites={g.cites} sources={sources} /></dd>
          </div>
        ))}
      </dl>
      <div className="max-w-2xl space-y-1.5">
        <p className="text-sm leading-relaxed text-foreground/75">{family.note}</p>
        <Cites cites={family.cites} sources={sources} />
      </div>
    </section>
  );
}
