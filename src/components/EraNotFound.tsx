import Link from "next/link";
import type { EraSpineSegment } from "@/lib/projections/types";
import { PageHeader } from "@/components/PageHeader";
import { EraSpine } from "@/components/EraSpine";

/**
 * The recovery surface shown when an era slug doesn't exist. Instead of a bare
 * 404, it names what went wrong and offers every real era as a doorway (the
 * spine) plus a route to the full index — so a wrong URL still lands somewhere.
 */
export function EraNotFound({ spine }: { spine: EraSpineSegment[] }) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:py-16 space-y-10">
      <PageHeader
        eyebrow="No such era"
        title="That era isn't in the record"
        tagline="The address points nowhere on the spine. Pick an era below, or browse them all."
      />
      <EraSpine spine={spine} />
      <p className="font-prose text-sm text-foreground/70">
        <Link href="/after" className="text-lapis underline underline-offset-2">
          Browse all eras →
        </Link>
      </p>
    </main>
  );
}
