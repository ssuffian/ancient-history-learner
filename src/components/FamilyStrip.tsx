import { Fragment } from "react";
import type { Graph } from "@/lib/graph";
import type { LoadedEntity } from "@/lib/content";
import { EntityLink } from "./EntityLink";

/**
 * A one-line family strip for a person: `parents → SELF → children`, with any
 * spouses named inline after self ("m. Michal"). Parent/child/spouse names are
 * peek links; SELF is plain emphasis. Any siblings trail in a quiet line below.
 *
 * Renders NOTHING unless `graph.kin(id)` returns immediate family — so on a
 * corpus without kinship edges the strip simply does not appear. (Spouses alone
 * never trigger it; the gate is kinship, per the brief.)
 */
export function FamilyStrip({ id, graph }: { id: string; graph: Graph }) {
  const self = graph.get(id);
  if (!self) return null;
  const { parents, children, siblings } = graph.kin(id);
  if (parents.length === 0 && children.length === 0 && siblings.length === 0) return null;

  // Spouses: distinct marriage neighbours in either direction.
  const spouseSeen = new Set<string>();
  const spouses: LoadedEntity[] = [];
  for (const n of graph.neighbors(id)) {
    if (n.rel.type !== "marriage") continue;
    const sid = n.entity.entity.id;
    if (spouseSeen.has(sid)) continue;
    spouseSeen.add(sid);
    spouses.push(n.entity);
  }

  const nameList = (people: LoadedEntity[]) =>
    people.map((p, i) => (
      <Fragment key={p.entity.id}>
        {i > 0 && <span className="text-foreground/40"> · </span>}
        <EntityLink id={p.entity.id} name={p.entity.name} graph={graph} />
      </Fragment>
    ));

  return (
    <section aria-label="Family" className="border-y border-[var(--limestone-line)] py-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-prose text-[0.95rem] text-foreground/80">
        {parents.length > 0 && (
          <>
            <span>{nameList(parents)}</span>
            <span className="text-foreground/40" aria-hidden>→</span>
          </>
        )}
        <span className="font-medium text-foreground">{self.entity.name}</span>
        {spouses.map((s) => (
          <span key={s.entity.id} className="whitespace-nowrap">
            <EntityLink id={s.entity.id} name={`m. ${s.entity.name}`} graph={graph} />
          </span>
        ))}
        {children.length > 0 && (
          <>
            <span className="text-foreground/40" aria-hidden>→</span>
            <span>{nameList(children)}</span>
          </>
        )}
      </div>
      {siblings.length > 0 && (
        <div className="mt-1 font-prose text-xs text-foreground/55">
          <span className="text-foreground/45">Siblings: </span>
          {nameList(siblings)}
        </div>
      )}
    </section>
  );
}
