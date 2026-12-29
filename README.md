# Canaan Academy

A site for learning the who, what and when of the Torah. It tells the Torah as fourteen stories in order, then follows what came next, from Joshua to 70 CE, with a timeline from Adam to today, the family tree, the places, the names and the neighbors. A filter, "Who's telling it?", compares the Torah with Jewish, Christian and Islamic tradition, with the neighbors' own texts, and with scholars.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Where things are

| Path | What it holds |
|---|---|
| `content/torah/` | The Torah pages' content: people, places, names, neighbors, questions, tellers, and `stories/` |
| `content/sources/` | Every source the site cites |
| `content/` (other folders) | The wider history to 70 CE. `content/torah/later.yaml` puts its stories in order after the Torah's own; its periods are shown on When & where |
| `src/lib/torah/` | Schema, loader, checks and family-relationship logic for the Torah content |
| `src/components/torah/` | The Torah pages' components |

Every citation on a Torah page opens a window with the words of the passage. `npm run fetch:passages` collects them into `content/torah/passages.json`; run it after adding citations. Descriptions of sources, and passages the script cannot reach, are written by hand in `content/torah/sources.yaml`.

To add a story, copy a file in `content/torah/stories/`, and remove that story's entry from `content/torah/coming.yaml`.

## Check it

```bash
npm test             # unit tests
npm run lint:kb      # every reference and citation resolves
npm run build        # writes the whole site to out/
npm start            # serves out/ the way Cloudflare does
```

## Put it online

The site is plain files, served by Cloudflare. There is no server code: anything that depends on the date runs in the reader's browser.

```bash
npm run deploy
```

`node scripts/build-near-east.mjs <folder>` rebuilds the map outlines from Natural Earth data. You only need it to change the area the map covers.
