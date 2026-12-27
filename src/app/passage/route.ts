import { getKB } from "@/lib/kb";
import { passageView } from "@/lib/torah/passages";

/** GET /passage?cite=gen|Gen%206:9-22 → the words of that passage, or 404. */
export async function GET(req: Request) {
  const cite = new URL(req.url).searchParams.get("cite") ?? "";
  const view = await passageView(cite, (await getKB()).sources);
  return view ? Response.json(view) : new Response("Not found", { status: 404 });
}
