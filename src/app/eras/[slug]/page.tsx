import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MDXRemote } from "next-mdx-remote/rsc";
import { loadKnowledgeBase } from "@/lib/content";
import { buildGraph } from "@/lib/graph";
import { buildProjections } from "@/lib/projections/build";
import { EraView } from "@/components/EraView";

export async function generateStaticParams() {
  const kb = await loadKnowledgeBase(process.cwd());
  return [...kb.eras.keys()].map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const kb = await loadKnowledgeBase(process.cwd());
  const le = kb.eras.get(slug);
  if (!le) return {};
  return { title: le.era.title, description: le.era.hook };
}

export default async function EraPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const kb = await loadKnowledgeBase(process.cwd());
  const g = buildGraph(kb);
  const projections = buildProjections(kb, g);
  const era = projections.eras[slug];
  if (!era) notFound();

  return (
    <EraView
      era={era}
      total={projections.spine.length}
      frameworks={projections.timeline.frameworks}
      essay={era.body ? <MDXRemote source={era.body} /> : null}
      importanceOf={g.importanceOf}
    />
  );
}
