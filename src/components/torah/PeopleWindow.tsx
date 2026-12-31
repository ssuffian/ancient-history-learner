"use client";

import Link from "next/link";
import type { PeopleAbout } from "@/lib/find/build";
import type { Territory } from "@/lib/torah/schema";
import { SaveButton } from "@/components/study/SaveButton";
import { citeNames } from "@/lib/torah/cite";
import { Cites, type SourceNames } from "./Cites";
import { Modal } from "./Modal";
import { Words } from "./Words";

const LINK = "text-lapis underline underline-offset-2";
const H3 = "font-display text-lg font-semibold";

/** Who a people or a state on the map was, with the cards and stories about them. */
export function PeopleWindow({ land, about, titles, sources, onClose, onShow }: {
  land: Territory; about: PeopleAbout; titles: Record<string, string>; sources: SourceNames; onClose: () => void;
  /** Closes the window and goes to the map. */
  onShow: () => void;
}) {
  return (
    <Modal title={land.name} onClose={onClose}>
      <div className="space-y-6">
        <p className="font-prose text-xl leading-relaxed"><Words text={land.text} /></p>
        <SaveButton wide item={{ href: `/places#about=${land.id}`, kind: "On the map", title: land.name, text: [land.text, ...about.parts.map((p) => `${p.title}. ${p.text}`)].join("\n\n"), sources: citeNames([...land.cites, ...about.parts.flatMap((p) => p.cites)], sources) }} />
        {about.parts.map((p) => (
          <section key={p.title} className="space-y-1.5">
            <h3 className={H3}>{p.title}</h3>
            <p className="font-prose text-lg leading-relaxed"><Words text={p.text} /></p>
            <Cites cites={p.cites} sources={sources} />
          </section>
        ))}
        {land.stories.length > 0 && (
          <section className="space-y-1.5">
            <h3 className={H3}>Stories they are in</h3>
            <ul className="space-y-1.5">{land.stories.map((s) => <li key={s}><Link href={`/stories/${s}`} className={LINK}>{titles[s]}</Link></li>)}</ul>
          </section>
        )}
        <section className="space-y-2">
          <h3 className={H3}>Names and stories to know</h3>
          <div className="divide-y divide-[var(--limestone-line)] border-y border-[var(--limestone-line)]">
            {about.cards.map((c) => (
              <details key={c.name} className="py-2.5">
                <summary className="cursor-pointer font-medium">{c.name}</summary>
                <div className="space-y-1.5 pt-1.5 pl-4 leading-relaxed text-foreground/85">
                  <p>{c.text}</p>
                  <p className="text-sm"><Link href={c.href} aria-label={`More about ${c.name}`} className={LINK}>More</Link></p>
                </div>
              </details>
            ))}
          </div>
        </section>
        <p className="flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--limestone-line)] pt-4 text-sm">
          <button type="button" onClick={onShow} className={LINK}>Show on the map</button>
          {about.neighbor && <Link href={`/neighbors#${about.neighbor}`} className={LINK}>How the Torah says they are related to Israel</Link>}
          {land.people && <Link href={`/peoples/${land.people}`} className={LINK}>Their full page</Link>}
        </p>
      </div>
    </Modal>
  );
}
