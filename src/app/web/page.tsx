import { Suspense } from "react";
import type { Metadata } from "next";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildWeb } from "@/lib/projections/build";
import { PageHeader } from "@/components/PageHeader";
import { WebGraph } from "@/components/WebGraph";

export const metadata: Metadata = {
  title: "Network",
  description:
    "An ego-graph explorer: pick a focus entity, see its immediate typed connections, click a neighbor to re-center, and filter by relationship type.",
};

export default async function WebPage() {
  const kb = await loadKnowledgeBase(process.cwd());
  const projection = buildWeb(kb, buildGraph(kb));

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <PageHeader
        eyebrow="Who connects to whom"
        title="Network"
        tagline="Pick anyone and see who stands around them. Filter to descent for the family tree, conflict for the wars — the tablet draws it, the ledger names it, and the stories where two lives cross are one click away."
      />
      {/* WebGraph reads ?focus= via useSearchParams, so it sits inside a
          Suspense boundary — this keeps the page itself statically prerendered. */}
      <Suspense>
        <WebGraph projection={projection} />
      </Suspense>
    </main>
  );
}
