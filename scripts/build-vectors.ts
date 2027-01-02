/**
 * Makes public/nearest/, the numbers that the search compares a question with. Run before each publish.
 * It asks Cloudflare, with the login of wrangler, only for texts that changed since the last time.
 */
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { getPlatformProxy } from "wrangler";
import { getEntries } from "../src/lib/find/build";
import { MODEL, SCALE, SIZE, type Rows } from "../worker/nearest";

const KEPT = path.join(process.cwd(), ".cache", "vectors.json");
const OUT = path.join(process.cwd(), "public", "nearest");
type AI = { run(model: string, input: { text: string[]; pooling: "cls" }): Promise<{ data: number[][] }> };

async function main() {
  const entries = (await getEntries()).filter((e) => e.text);
  const texts = entries.map((e) => [`${e.name}. ${e.text!.slice(0, 700)}`, e.name, ...e.also]);
  const key = (t: string) => createHash("sha1").update(`${MODEL} cls ${t}`).digest("hex");
  const old: Record<string, string> = JSON.parse(await fs.readFile(KEPT, "utf8").catch(() => "{}"));
  const wanted = [...new Set(texts.flat())];
  const made = new Map(wanted.flatMap((t) => (old[key(t)] ? [[t, old[key(t)]] as const] : [])));
  const todo = wanted.filter((t) => !made.has(t));
  if (todo.length > 0) {
    const { env, dispose } = await getPlatformProxy<{ AI: AI }>();
    const parts = Array.from({ length: Math.ceil(todo.length / 100) }, (_, i) => todo.slice(i * 100, i * 100 + 100));
    const work = async () => {
      for (let part = parts.shift(); part; part = parts.shift()) {
        const { data } = await env.AI.run(MODEL, { text: part, pooling: "cls" });
        if (data.length !== part.length || data.some((v) => v.length !== SIZE)) throw new Error("Cloudflare sent back something else than asked");
        part.forEach((t, i) => made.set(t, Buffer.from(Int8Array.from(data[i], (x) => Math.max(-127, Math.min(127, Math.round(x * SCALE)))).buffer).toString("base64")));
      }
    };
    try { await Promise.all([work(), work(), work(), work()]); } finally { await dispose(); }
  }
  const ids = entries.map((e) => e.id);
  if (new Set(ids).size !== ids.length) throw new Error("two answers share an id");
  const meta: Rows = { model: MODEL, ids, counts: texts.map((t) => t.length) };
  await fs.mkdir(OUT, { recursive: true });
  await fs.mkdir(path.dirname(KEPT), { recursive: true });
  await fs.writeFile(path.join(OUT, "rows.bin"), Buffer.concat(texts.flat().map((t) => Buffer.from(made.get(t)!, "base64"))));
  await fs.writeFile(path.join(OUT, "rows.json"), JSON.stringify(meta));
  await fs.writeFile(KEPT, JSON.stringify(Object.fromEntries([...made].map(([t, v]) => [key(t), v]))));
  console.log(`${ids.length} answers, ${texts.flat().length} texts, ${todo.length} new`);
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
