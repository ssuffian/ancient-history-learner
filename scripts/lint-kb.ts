import { loadKnowledgeBase } from "../src/lib/content";
import { lintKnowledgeBase } from "../src/lib/linter";

async function main() {
  const kb = await loadKnowledgeBase(process.cwd());
  const issues = lintKnowledgeBase(kb);
  for (const i of issues) {
    const where = i.entity ? ` [${i.entity}]` : "";
    console.log(`${i.level.toUpperCase()}${where}: ${i.message}`);
  }
  const errors = issues.filter((i) => i.level === "error");
  console.log(`\nKB: ${kb.entities.size} entities, ${kb.sources.size} sources, ${issues.length} issues (${errors.length} errors).`);
  if (errors.length > 0) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
