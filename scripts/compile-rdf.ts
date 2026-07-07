/**
 * Compile the knowledge base into a JSON-LD nanopublication dataset and write
 * it to `.generated/dataset.jsonld`.
 *
 * This is the only place in the RDF pipeline that touches the filesystem or the
 * clock — the `compile*`/`emit*` functions it calls are pure. Run via
 * `npm run export:rdf`.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { loadKnowledgeBase } from "../src/lib/content";
import { compileToNanopubs, emitDataset } from "../src/lib/ontology/compile";

async function main() {
  const root = process.cwd();
  const kb = await loadKnowledgeBase(root);
  const isoDate = new Date().toISOString();

  const dataset = emitDataset(kb, isoDate);
  const nanopubCount = compileToNanopubs(kb, isoDate).length;

  const outDir = path.join(root, ".generated");
  const outPath = path.join(outDir, "dataset.jsonld");
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(dataset, null, 2) + "\n", "utf8");

  console.log(`Wrote ${outPath}`);
  console.log(`  entities:  ${kb.entities.size}`);
  console.log(`  agents:    ${kb.agents.size}`);
  console.log(`  frameworks:${kb.frameworks.size}`);
  console.log(`  sources:   ${kb.sources.size}`);
  console.log(`  nanopubs:  ${nanopubCount}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
