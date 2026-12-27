import { loadKnowledgeBase } from "../src/lib/content";
import { lintKnowledgeBase } from "../src/lib/linter";
import { citedSources, lintTorah } from "../src/lib/torah/lint";
import { loadTorah } from "../src/lib/torah/load";
import { emitDataset } from "../src/lib/ontology/compile";
import { validateDataset, checkInvariants } from "../src/lib/ontology/shacl";

async function main() {
  const kb = await loadKnowledgeBase(process.cwd());
  const torah = await loadTorah(process.cwd());
  const cited = citedSources(torah);
  const issues = [...lintKnowledgeBase(kb), ...lintTorah(torah, kb)].filter(
    // A source cited only by the Torah pages is in use.
    (i) => !(i.level === "warning" && cited.has(/^source "(.+)" is not cited/.exec(i.message)?.[1] ?? "")),
  );
  for (const i of issues) {
    const where = i.entity ? ` [${i.entity}]` : "";
    console.log(`${i.level.toUpperCase()}${where}: ${i.message}`);
  }
  const errors = issues.filter((i) => i.level === "error");
  console.log(`\nKB: ${kb.entities.size} entities, ${kb.sources.size} sources, ${issues.length} issues (${errors.length} errors).`);
  if (errors.length > 0) process.exit(1);

  // Formal-core gate: compile the nanopublication dataset and validate it
  // against the SHACL shapes plus structural invariants. Runs only once the
  // referential lint is clean.
  const dataset = emitDataset(kb, new Date().toISOString());
  const [{ conforms, results }, invariants] = [
    await validateDataset(dataset),
    checkInvariants(dataset),
  ];
  for (const r of results) console.log(`SHACL: ${r}`);
  for (const v of invariants) console.log(`INVARIANT: ${v}`);
  const shaclOk = conforms && results.length === 0;
  console.log(
    `\nFormal core: SHACL ${shaclOk ? "conforms" : "FAILED"} (${results.length} violations), ` +
      `${invariants.length} invariant violations.`,
  );
  if (!shaclOk || invariants.length > 0) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
