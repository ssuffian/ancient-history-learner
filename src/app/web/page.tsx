import { Suspense } from "react";
import type { Metadata } from "next";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildWeb } from "@/lib/projections/build";
import { PageHeader } from "@/components/PageHeader";
import { WebGraph } from "@/components/WebGraph";

export const metadata: Metadata = {
  title: "Connections",
  description:
    "Pick anyone and see who stands around them — kin, allies, rivals — then isolate a single thread to read one kind of tie at a time.",
};

export default async function WebPage() {
  const kb = await loadKnowledgeBase(process.cwd());
  const projection = buildWeb(kb, buildGraph(kb));

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-10">
      <PageHeader
        eyebrow="Who stands around whom"
        title="Connections"
        tagline="Pick anyone and see who stands around them — the tablet draws the ties, the ledger names them, and the stories where two lives cross are one click away."
      />
      {/* WebGraph reads ?focus= via useSearchParams, so it sits inside a
          Suspense boundary — this keeps the page itself statically prerendered. */}
      <Suspense>
        <WebGraph projection={projection} />
      </Suspense>
    </main>
  );
}
