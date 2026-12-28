import { getKB } from "@/lib/kb";
import { passageFile } from "@/lib/torah/cite";
import { loadTorah } from "@/lib/torah/load";
import { everyCite, passageView } from "@/lib/torah/passages";

export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  return everyCite(await loadTorah()).map((cite) => ({ file: passageFile(cite) }));
}

/** GET /passage/<file> → the words of one cited passage. One file is built for each citation. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const cite = everyCite(await loadTorah()).find((c) => passageFile(c) === file);
  const view = cite && (await passageView(cite, (await getKB()).sources));
  return view ? Response.json(view) : new Response("Not found", { status: 404 });
}
