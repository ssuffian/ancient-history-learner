# F3b report — judges gap + divided kingdom

Branch `worktree-agent-a715d61b40d87fb8a`, fast-forwarded from a stale base (old main `d447180`) to the intended seeding base `6a7c62c` (Jerusalem + 2 Kings anchors) before authoring. Commits: `a76c464`, `6f26e51`, `ef26d9e`, `a9d8c37`, `7158328` (+ this report).

## Entities by era

**Judges** (era from -1150 to -1030; membership verified via `computeEraMembership`)
- people: `deborah`, `jael` (via event), `gideon`, `samson` (via `eras:` tag — no dated event fits their local cycles)
- events: `battle-of-kishon` (-1180..-1120; overlaps era per the Song's early dating)
- stories: `deborah-and-jael`

**Divided kingdom** (-930..-586; all events on Assyrian-anchored dates)
- peoples: `assyrians`, `arameans`
- people: `jeroboam`, `rehoboam`, `ahab`, `elijah`, `jehu`, `hezekiah`, `sennacherib`, `josiah` (all via events); `jezebel` (via `eras:` tag — offstage at Carmel)
- places: `samaria`, `lachish`
- events: `division-of-the-kingdom` (-931/-930), `battle-of-qarqar` (-853), `jehu-tribute` (-841), `fall-of-samaria` (-725..-722), `siege-of-lachish` (-701), `sennacherib-siege-of-jerusalem` (-701), `josiah-reform` (-622/-621)
- stories: `fire-on-carmel`, `sennacherib-at-the-gates` (scenes: Lachish → Jerusalem)

Totals: 26 entities (2 peoples, 13 people, 2 places, 9 events), 3 stories. The brief's named event list plus the people its events require exceeds ~18; trimmed `ehud` and `tiglath-pileser-iii` (TP3 covered by claims on `assyrians`).

## Sources & agents registered
Inscriptions: `kurkh-monolith`, `black-obelisk`, `sennacherib-prism` (oracc `rinap/rinap3`), `lachish-reliefs`, `mesha-stele` (did not exist — registered per brief), `siloam-inscription`. Biblical: `2chr` (2 Kings already in base). Scholarly + agents: `cogan-tadmor-1988`, `grabbe-2003`, `ussishkin-1982`, `cross-1973`. Reused from base: 1kgs, 2kgs, judg, isa, jer, josh, luke, quran, talmud-bavli, tel-dan-stele, finkelstein-silberman-2001, kitchen-2003. All new sources are cited ≥1x.

## externalIds (all web-verified; verification URLs)
People wikidata via wikidata.org wbsearchentities / enwiki pageprops: deborah Q213633, jael Q954820, gideon Q176125, samson Q214648, jeroboam Q313219, rehoboam Q211663, ahab Q235901, jezebel Q721295, elijah Q133507, jehu Q313225, hezekiah Q244912, sennacherib Q207140, josiah Q313228. Places: samaria pleiades 678370 + Q1757438 (pleiades.stoa.org/places/678370/json; wikidata Special:EntityData/Q1757438.json), lachish pleiades 687951 + Q848509 (pleiades.stoa.org/places/687951/json). Artifact sources: kurkh Q1793123, obelisk Q1471650, prism Q578076, mesha Q724954, siloam Q744869, lachish reliefs Q17007389. Oracc `rinap/rinap3` confirmed live at oracc.museum.upenn.edu/rinap/rinap3/.

## Disputes modeled (relatedClaims wiring)
- **Sennacherib at Jerusalem (the showcase)**: prism claim `contradicts` the 185,000-angel deliverance AND `supports` 2 Kgs 18's tribute; a Cogan-Tadmor claim `refines` both with the 300-vs-800-talents and sequence discrepancies; Grabbe claim `refines` both spins (plague/Herodotus' mice, Egypt, tribute-as-plan); Zion-inviolability aftermath claim (F-S, with Jer 7:4).
- Jael's killing: Judg 5 song `contradicts` Judg 4 prose; Cross `refines` (song older).
- Battle of Kishon: Jabin frame `contradicts` prose account (vs Josh 11); song antiquity claim.
- Jehu: Tel Dan (Hazael claims the kills) `contradicts` the coup account; Black Obelisk ironies `refines`.
- Fall of Samaria: Sargon II's 27,290 claim vs Shalmaneser V / Babylonian Chronicle, `refines` 2 Kgs 17.
- Division: Finkelstein "never united" `contradicts` the Shechem account; anchored-date caveat.
- Josiah's death: 2 Chr 35 battle scene `contradicts` 2 Kgs 23's one verse; scroll≈Deuteronomy `refines`.
- Ahab: two-portraits claim `contradicts` Kings' verdict and `refines` Kurkh; Qarqar biblical silence.
- Jeroboam's calves as Yahwistic iconography `refines` 1 Kgs 12; Jezebel name-defacement `refines`; Shishak/Karnak (no Jerusalem in the list) `refines` 1 Kgs 14.
- Convergence modeled too: Sennacherib's murder (2 Kgs 19:37 + cuneiform), Siloam inscription `supports` the tunnel, Ussishkin's ramp `supports` the reliefs, ivories `support` Omride splendor.

## Gate
- `npm run lint:kb`: **0 errors** (1 pre-existing warning: base entity `nob` lacks externalIds). KB: 71 entities, 42 sources; SHACL conforms, 0 invariant violations.
- `npx vitest run`: **218/218 passed** (18 files).
- `npm run export:rdf`: compiles — 71 entities, 12 agents, 4 frameworks, 42 sources, 434 nanopubs.
