import { ASK, MODEL, nearest, type Rows } from "./nearest";

interface Env {
  ASSETS: { fetch(request: Request | string): Promise<Response> };
  AI: { run(model: string, input: { text: string[]; pooling: "cls" }): Promise<{ data: number[][] }> };
  LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

let kept: Promise<{ rows: Int8Array; meta: Rows }> | undefined;
/** The numbers for every page, made by scripts/build-vectors.ts. */
function pages(env: Env, origin: string) {
  kept ??= (async () => {
    const [a, b] = await Promise.all(["rows.bin", "rows.json"].map((f) => env.ASSETS.fetch(`${origin}/nearest/${f}`)));
    if (!a.ok || !b.ok) throw new Error("no rows");
    return { rows: new Int8Array(await a.arrayBuffer()), meta: (await b.json()) as Rows };
  })();
  kept.catch(() => { kept = undefined; });
  return kept;
}

const worker = {
  /** GET /api/nearest?q=… → the pages closest in meaning to a question. When it fails, the search uses words alone. */
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/api/nearest") return env.ASSETS.fetch(request);
    const q = (url.searchParams.get("q") ?? "").trim().slice(0, 200);
    if (request.method !== "GET" || q.length < 2) return Response.json({ error: "Ask something with ?q=" }, { status: 400 });
    const who = request.headers.get("cf-connecting-ip") ?? "";
    if (!(await env.LIMIT.limit({ key: who })).success) return Response.json({ error: "Too many questions" }, { status: 429 });
    try {
      const [{ rows, meta }, { data }] = await Promise.all([pages(env, url.origin), env.AI.run(MODEL, { text: [ASK + q], pooling: "cls" })]);
      return Response.json({ near: nearest(data[0], rows, meta) }, { headers: { "cache-control": "public, max-age=3600" } });
    } catch {
      return Response.json({ error: "Not available" }, { status: 503 });
    }
  },
};
export default worker;
