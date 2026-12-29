import { buildScenes, getEntries } from "@/lib/find/build";
import { loadTorah } from "@/lib/torah/load";

export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => [{ file: "answers.json" }, { file: "scenes.json" }];

/** GET /find/answers.json → everything the site can explain. GET /find/scenes.json → the words of the stories. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  return Response.json(file === "answers.json" ? await getEntries() : buildScenes(await loadTorah()));
}
