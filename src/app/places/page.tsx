import type { Metadata } from "next";
import Link from "next/link";
import { Cites } from "@/components/torah/Cites";
import { PlacesMap, type MapPlace } from "@/components/torah/PlacesMap";
import { TorahPage } from "@/components/torah/TorahPage";
import { Words } from "@/components/torah/Words";
import { getEntries, peoplesAbout } from "@/lib/find/build";
import { torahPageData } from "@/lib/torah/page-data";

export const metadata: Metadata = {
  title: "Places",
  description: "A map of the peoples and powers of the Near East, from 2000 BCE to 650 CE. Move through time, and tap a spot to see who was there.",
};

const H2 = "font-display text-[1.75rem] leading-tight font-semibold tracking-tight";
const link = "text-lapis underline underline-offset-2";

export default async function PlacesPage() {
  const { torah, kb, sources } = await torahPageData();
  const { territories, moments } = torah.map!;

  const about = peoplesAbout(torah, await getEntries());

  const pages = [...kb.entities.values()].flatMap(({ entity: e }) => (e.type === "place" ? [e] : [])).sort((a, b) => a.name.localeCompare(b.name));
  const dots = new Map<string, MapPlace>();
  for (const p of pages) if (p.coordinates) dots.set(p.id, { name: p.name, ...p.coordinates, href: `/places/${p.id}`, stories: [] });
  for (const s of torah.stories) {
    if (s.status !== "ready") continue;
    // A date range of many centuries would keep a story on the map almost all the time.
    const set = s.timeline.set.filter((x) => x.voice === "scholars" && x.to - x.from <= 300);
    if (set.length === 0) continue;
    const [from, to] = [Math.min(...set.map((x) => x.from)), Math.max(...set.map((x) => x.to))];
    for (const id of s.places) {
      const p = torah.places.find((x) => x.id === id)!;
      const at = p.lat !== undefined ? { lat: p.lat, lng: p.lng! } : undefined;
      const dot = dots.get(id) ?? (at && { name: p.name, ...at, stories: [] });
      if (!dot) continue;
      dots.set(id, dot);
      dot.stories.push({ id: s.id, title: s.title, from, to });
    }
  }

  const titles = Object.fromEntries([...territories.flatMap((t) => t.stories), ...moments.flatMap((m) => m.story ?? [])].map((id) => [id, torah.stories.find((s) => s.id === id)?.title ?? kb.stories.get(id)!.story.title]));

  const groups = [
    { title: "Peoples", note: "A dashed edge on the map. We drew these shapes ourselves, and they are rough. A people does not stop at a line.", list: territories.filter((t) => t.kind === "people") },
    { title: "Kingdoms and empires", note: "A solid edge on the map. The borders are a historian’s best guess.", list: territories.filter((t) => t.kind === "state") },
  ];

  return (
    <TorahPage title="Places" intro="Who lived where, and when. Move through time to see peoples and empires come and go. Then tap a spot to see everyone who was ever there, and read who they were." tab="/places" filter={false}>
      <PlacesMap territories={territories} moments={moments} places={[...dots.values()]} sources={sources} titles={titles} about={about} />

      <section aria-labelledby="how" className="max-w-2xl space-y-4 border-t border-[var(--limestone-line)] pt-8 leading-relaxed text-foreground/85">
        <h2 id="how" className={`${H2} text-foreground`}>How sure is this map?</h2>
        <p>Not very, in places. The ancient world had few border lines. A king claimed land that he could not always control, and several peoples often shared one place. So the colors here lie on top of each other.</p>
        <p>Before about 700 BCE the borders move in steps of 50 to 100 years, so a change may show a little early or late. We changed the dates or borders of Israel, Judah, the Philistines, the Hyksos and Alexander’s empire where the collection did not fit the known history.</p>
        <p>The kingdom of David and Solomon is drawn large, as the Hebrew Bible describes it. Many archaeologists think that it was much smaller.</p>
        <p>The borders of the kingdoms come from Cliopatria, an open collection made by historians, used under its <a className={link} target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> license. We simplified the lines, joined some kingdoms under one name, and left out many that are far from these stories. The peoples are our own drawings. The idea comes from <a className={link} href="https://native-land.ca">Native Land</a>, a map of Indigenous peoples around the world.</p>
        <Cites cites={[{ sourceId: "cliopatria-2025" }]} sources={sources} />
      </section>

      {groups.map((g) => (
        <section key={g.title} aria-label={g.title} className="space-y-5">
          <div className="max-w-2xl space-y-1">
            <h2 className={H2}>{g.title}</h2>
            <p className="leading-relaxed text-foreground/80">{g.note}</p>
          </div>
          <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {g.list.map((t) => (
              <li key={t.id} className="space-y-1.5">
                <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
                  <span aria-hidden className="size-3 rounded-[3px]" style={{ background: `oklch(var(--land-l) var(--land-c) ${t.hue})` }} />
                  <a href={`#about=${t.id}`} aria-haspopup="dialog" className="hover:underline">{t.name}</a>
                </h3>
                <p className="text-sm leading-relaxed text-foreground/85"><Words text={t.text} /></p>
                <p className="flex flex-wrap gap-x-4 text-sm"><a href={`#about=${t.id}`} aria-haspopup="dialog" aria-label={`Read more: ${t.name}`} className={link}>Read more</a><a href={`#who=${t.id}`} className={link}>Show on the map</a></p>
                <Cites cites={t.cites} sources={sources} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section aria-labelledby="pages" className="space-y-4">
        <h2 id="pages" className={H2}>Places with their own page</h2>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {pages.map((p) => <li key={p.id}><Link href={`/places/${p.id}`} className={link}>{p.name}</Link></li>)}
        </ul>
      </section>
    </TorahPage>
  );
}
