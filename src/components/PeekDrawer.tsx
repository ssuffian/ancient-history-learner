"use client";

import { useEffect, useRef, useState } from "react";
import { Drawer } from "./Drawer";
import type { Peek } from "@/lib/projections/peek";

/**
 * A mini-profile inside the basalt {@link Drawer}, fetched from `/peek/[id]`
 * the first time it opens. Statement-first: tagline, summary, era chips, the
 * top connections and stories, then a footer link out to the full profile.
 * All content sits on the drawer's dark surface, so text runs in limestone.
 */
export function PeekDrawer({
  id,
  href,
  open,
  onClose,
}: {
  id: string;
  href: string;
  open: boolean;
  onClose: () => void;
}) {
  const [peek, setPeek] = useState<Peek | null>(null);
  const [failed, setFailed] = useState(false);
  // The fetch fires once, on first open; the result (or failure) is kept for
  // subsequent opens. A ref (not state) so the effect never sets state
  // synchronously — loading is DERIVED: open, requested, and no result yet.
  const requested = useRef(false);

  useEffect(() => {
    if (!open || requested.current) return;
    requested.current = true;
    // No abort-on-close: the component stays mounted behind its link, so a
    // late resolution just fills the cache for the next open.
    fetch(`/peek/${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: Peek) => setPeek(data))
      .catch(() => setFailed(true));
  }, [open, id]);

  const loading = open && !peek && !failed;

  return (
    <Drawer open={open} onClose={onClose} title={peek?.name ?? "Loading…"}>
      {loading && <p className="font-prose text-sm text-limestone/60">Loading…</p>}
      {failed && (
        <p className="font-prose text-sm text-limestone/60">Couldn’t load this preview.</p>
      )}
      {peek && (
        <div className="space-y-5">
          {peek.tagline && (
            <p className="font-prose italic text-limestone/80">{peek.tagline}</p>
          )}
          {peek.summary && (
            <p className="font-prose text-sm leading-relaxed text-limestone/75">{peek.summary}</p>
          )}

          {peek.eraChips.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {peek.eraChips.map((era) => (
                <span
                  key={era.id}
                  className="rounded-sm border border-white/15 px-2 py-0.5 text-xs text-limestone/70"
                >
                  {era.title}
                </span>
              ))}
            </div>
          )}

          {peek.topConnections.length > 0 && (
            <div>
              <h3 className="eyebrow mb-2 text-limestone/60">Connections</h3>
              <ul className="space-y-1">
                {peek.topConnections.map((c) => (
                  <li key={c.id} className="font-prose text-sm text-limestone/80">
                    {c.name}
                    <span className="text-limestone/50"> — {c.gloss}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {peek.stories.length > 0 && (
            <div>
              <h3 className="eyebrow mb-2 text-limestone/60">In the stories</h3>
              <ul className="space-y-1">
                {peek.stories.map((s) => (
                  <li key={s.id} className="font-prose text-sm text-limestone/80">
                    {s.title}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 border-t border-white/10 pt-4">
        <a
          href={href}
          className="inline-flex items-center gap-1 font-prose text-sm text-limestone underline underline-offset-2 hover:text-limestone/80"
        >
          Open full page →
        </a>
      </div>
    </Drawer>
  );
}
