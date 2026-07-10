/**
 * Build the view-optimized projections from the knowledge base and write them
 * to `.generated/projections/` (gitignored) for inspection/export.
 *
 * This is the only place in the projection pipeline that touches the
 * filesystem — `buildProjections` and friends are pure. Run via
 * `npm run build:projections`.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { loadKnowledgeBase } from "../src/lib/content";
import { buildGraph } from "../src/lib/graph";
import { buildProjections } from "../src/lib/projections/build";

async function writeJson(file: string, data: unknown) {
  await fs.writeFile(file, JSON.stringify(data, null, 2) + "\n", "utf8");
}

async function main() {
  const root = process.cwd();
  const kb = await loadKnowledgeBase(root);
  const graph = buildGraph(kb);
  const projections = buildProjections(kb, graph);

  const outDir = path.join(root, ".generated", "projections");
  const profilesDir = path.join(outDir, "profiles");
  const storiesDir = path.join(outDir, "stories");
  const erasDir = path.join(outDir, "eras");
  await fs.mkdir(profilesDir, { recursive: true });
  await fs.mkdir(storiesDir, { recursive: true });
  await fs.mkdir(erasDir, { recursive: true });

  await writeJson(path.join(outDir, "timeline.json"), projections.timeline);
  await writeJson(path.join(outDir, "map.json"), projections.map);
  await writeJson(path.join(outDir, "web.json"), projections.web);
  await writeJson(path.join(outDir, "spine.json"), projections.spine);

  const profileIds = Object.keys(projections.profiles);
  for (const id of profileIds) {
    await writeJson(path.join(profilesDir, `${id}.json`), projections.profiles[id]);
  }

  const storyIds = Object.keys(projections.stories);
  for (const id of storyIds) {
    await writeJson(path.join(storiesDir, `${id}.json`), projections.stories[id]);
  }

  const eraIds = Object.keys(projections.eras);
  for (const id of eraIds) {
    await writeJson(path.join(erasDir, `${id}.json`), projections.eras[id]);
  }

  console.log(`Wrote projections to ${outDir}`);
  console.log(`  lanes:      ${projections.timeline.lanes.length}`);
  console.log(`  events:     ${projections.timeline.events.length}`);
  console.log(`  frameworks: ${projections.timeline.frameworks.length}`);
  console.log(`  places:     ${projections.map.places.length}`);
  console.log(`  nodes:      ${projections.web.nodes.length}`);
  console.log(`  edges:      ${projections.web.edges.length}`);
  console.log(`  profiles:   ${profileIds.length}`);
  console.log(`  stories:    ${storyIds.length}`);
  console.log(`  eras:       ${eraIds.length}`);
  console.log(`  spine:      ${projections.spine.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
