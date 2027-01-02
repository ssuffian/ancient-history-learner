import { getKB } from "@/lib/kb";
import { once } from "@/lib/once";
import { passageFile } from "@/lib/torah/cite";
import { loadTorah } from "@/lib/torah/load";
import { everyCite, passageView } from "@/lib/torah/passages";

export const dynamic = "force-static";
export const dynamicParams = false;

/** The citation behind each file name. */
const cites = once(async () => new Map(everyCite(await loadTorah()).map((c) => [passageFile(c), c])));

export async function generateStaticParams() {
  return [...(await cites()).keys()].map((file) => ({ file }));
}

/** GET /passage/<file> → the words of one cited passage. One file is built for each citation. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const cite = (await cites()).get(file);
  const view = cite && (await passageView(cite, (await getKB()).sources));
  return view ? Response.json(view) : new Response("Not found", { status: 404 });
}
