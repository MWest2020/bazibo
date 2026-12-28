# Kaartpuzzel (Map Puzzle)

Topography with map packs, in `web/games/kaart/` (id `kaart`, ages 3-12: 3-5 only with the picture packs). The maps come from
Natural Earth (public domain), projected, clipped and simplified by `tools/gen-kaart.mjs` into one
small ES module per pack (`packs/<id>.js`: SVG paths, a centre per region, names in Dutch and
English, capitals or oceans); the raw data is not committed (the tool's header says how to fetch
it). What a tap or a drop means is pure in `map.js`, the rounds in `rounds.js` (both tested in
`tests/kaart.test.js`); the screens in `kaart.js`.

- Packs: Werelddelen / Continents (seven, with the five oceans as labels) and Europe (41
  countries, the Dutch point of view: Natural Earth's NLD edition) for everyone; the Netherlands
  (12 provinces, the IJsselmeer as water), the United States (50 states, Alaska and Hawaii in
  boxes) and the United Kingdom (4 nations) as own-country packs. The menu shows the country the
  device's language says (`navigator.language`, exact: nl-NL or nl → the Netherlands, en-US → the
  US, en-GB → the UK, anything else none, nl-BE too); "Ander land…" picks another or none (saved).
- t1 (6-8): a puzzle with every border drawn, up to 8 pieces a round, the biggest first. Drag a
  piece from the row onto the map (a finger's piece is drawn above the finger); inside its outline
  or close to its centre it snaps in (never half way to another centre), on another region's
  place it bounces back. Puzzles (with borders) whose pieces are too small to drop on a phone start with the magnifier. A tap on a piece, then on its place, works too.
- t2 (7-10): "Waar ligt Utrecht?": tap the region. Small regions (Luxembourg, Rhode Island) are
  picked by a tap on or right by their outline (inside a neighbour only within a fifth of a
  finger), and get a dashed ring when tiny.
- t3 (9-12): the whole puzzle without borders (the land only; for the continents an empty sea),
  then the capitals as dots ("Waar ligt Utrecht (stad)?") or, on the world map, the oceans.
- Calm: no timers. A wrong drop or tap is a bounce and says what was tapped; it counts once per
  piece or question, and after two the right place glows. Stars by mistakes. Nothing is spoken.
- Phones with tiny regions (Europe, the US) get a magnifier (3x) and the map pans with a finger.
- Free: the whole Continents pack and tier 1 of every pack (`meta.js`); the rest in the full
  version. Saved under `games.kaart`: stars per round (`nl-t2-1`), the last pack, the country and
  the how-to cards seen.
- **The Netherlands with pride** (Mark's mail of 7 Dec 2026: "Map Puzzle mag Nederlandse provincies
  hebben. beetje trots mag zeker!"; flag `kaart-nl`, `'test'` until his "live"). The twelve provinces were
  already a pack (Natural Earth admin-1, public domain, attributed in the pack's header and in CREDITS.md), but
  only for a device set to Dutch (nl-NL or nl). An English phone with the app in Dutch never saw it. Now:
  - Nederland is in the menu for every child who plays in Dutch, whatever the device says, after the own
    country (`menuPacks(country, ['nl'])`). The menu opens on it when the device names no country.
  - **3-5: met plaatjes** (`t0`, free, only packs in `PICTURE_PACKS`): three provinces a round, the biggest
    first (Noord-Brabant, Gelderland, Friesland; then Overijssel, Zuid-Holland, Noord-Holland; Drenthe,
    Groningen, Limburg; Zeeland, Flevoland, Utrecht). Every piece shows a picture, and its empty place on the
    map shows the same picture, faint in a dashed halo. The child matches pictures and does not need to
    read. Drag, finger or tap-tap, as in t1; inside the outline it snaps in. The pictures (`icons.js`) were
    drawn by agy from our brief in the house style and checked by hand: a seal, a skate, a hunebed, a punt,
    a tulip, a deer, the Dom tower, a cheese, a windmill, a mussel, a sunflower and a hill with a flag.
  - **A small fact per province**, said when it is put in place in any puzzle of the pack (t0, t1, t3):

    | Province | Fact | Source |
    | --- | --- | --- |
    | Groningen | seals on the sandbanks of the Wadden Sea | Waddenzee (UNESCO World Heritage), Zeehondencentrum Pieterburen |
    | Friesland | the Elfstedentocht past eleven Frisian towns; Frisian, its own language | Koninklijke Vereniging De Friesche Elf Steden; Frisian is an official language of the Netherlands |
    | Drenthe | hunebedden, more than 5000 years old | Hunebedcentrum Borger (built about 3400-3100 BC) |
    | Overijssel | Giethoorn, by boat along the canals | Municipality of Steenwijkerland |
    | Flevoland | was sea, now land with tulip fields | Rijksoverheid (land reclaimed from the Zuiderzee; a province since 1986) |
    | Gelderland | the biggest province on land; deer on the Veluwe | CBS regional key figures (land area) |
    | Utrecht | the Dom tower, the tallest church tower of the Netherlands, over 112 m | Domtoren Utrecht (112.32 m) |
    | Noord-Holland | Alkmaar's cheese market; Amsterdam, the capital | Grondwet art. 32 (capital); Kaasmarkt Alkmaar |
    | Zuid-Holland | 19 old windmills in a row at Kinderdijk | UNESCO World Heritage, Kinderdijk-Elshout |
    | Zeeland | the Delta Works against the sea; mussels | Rijkswaterstaat (Deltawerken); Yerseke |
    | Noord-Brabant | Vincent van Gogh was born in Zundert | Van Gogh Museum (born 30 March 1853, Zundert) |
    | Limburg | the Vaalserberg, 322 m, the highest point of the European Netherlands | Kadaster / Rijkswaterstaat (322.4 m NAP) |

    No brand or theme-park names (concepts, not copies); facts only, in our own words, 100 characters at most so
    they fit beside the map on a small phone sideways. The last province's fact is also on the end card, which
    would cover it.
- **Germany** (#263; Mark's answer to the digest of 14 Dec 2026), behind the release flag `kaart-de`
  (live since Mark's "alles mag live" (15 Dec 2026), `'test'` before): the sixteen Länder with their capitals (`packs/de.js`,
  made by `tools/gen-kaart.mjs` from Natural Earth's admin-1 states and provinces, 10m, the same pinned
  version as the other packs; public domain, credited in CREDITS.md), drawn on our own map with the
  neighbours as land around. Like the United States and the United Kingdom it is the own country by an
  exact device language: `de-DE` or plain `de` (never `de-AT`, `de-CH` or any other German), and it is in
  "Ander land…"; while the flag is off it is nowhere (`packOn`, `countryIds`: not in the menu, not a
  device's country, not in "Ander land…", no round of it starts). Tiers t1-t3 like the other countries
  (no pictures, so no 3-5 tier). Names: Dutch as the Taalunie writes them (Beieren, Nedersaksen,
  Noordrijn-Westfalen, Rijnland-Palts, Saksen, Saksen-Anhalt, Sleeswijk-Holstein, Mecklenburg-Voor-Pommeren,
  Berlijn), English (Bavaria, Lower Saxony, ...), German from `names-de.js` (Bayern, München, Hannover, ...).
  Placing a Land says a small fact about it (`kaart.fact.de.<id>`), like the Dutch provinces:

    | Land | Fact | Source |
    | --- | --- | --- |
    | Schleswig-Holstein | between two seas, the North Sea and the Baltic | Land Schleswig-Holstein (schleswig-holstein.de) |
    | Hamburg | the biggest port in Germany, on the Elbe | Statistisches Bundesamt, sea freight by port |
    | Mecklenburg-Vorpommern | Rügen, the biggest island of Germany | Statistisches Bundesamt / Nationalpark Jasmund (Rügen, 926 km²) |
    | Bremen | the Town Musicians (donkey, dog, cat, rooster) at the town hall | Brothers Grimm, KHM 27; the bronze by Gerhard Marcks (1953) at Bremen's Rathaus |
    | Niedersachsen | the Lüneburger Heide, purple in late summer | Naturpark Lüneburger Heide (heather blooms August-September) |
    | Berlin | the capital of Germany; the Brandenburger Tor | Grundgesetz Art. 22 |
    | Brandenburg | the Spreewald, by boat along narrow rivers | UNESCO Biosphärenreservat Spreewald |
    | Sachsen-Anhalt | the Brocken, 1141 m, the highest mountain of northern Germany | Nationalpark Harz (1141.2 m) |
    | Nordrhein-Westfalen | the most people of all Länder; Cologne Cathedral, 157 m | Statistisches Bundesamt (population by Land); Hohe Domkirche Köln (157.38 m) |
    | Hessen | the Brothers Grimm were born in Hanau | Brüder Grimm-Gesellschaft (Jacob 1785, Wilhelm 1786, Hanau) |
    | Thüringen | the Wartburg, a castle over 900 years old | UNESCO World Heritage, Wartburg Castle (founded about 1067) |
    | Sachsen | nutcrackers and other wooden figures from the Erzgebirge | UNESCO Montanregion Erzgebirge; Erzgebirge wood craft |
    | Rheinland-Pfalz | many old castles along the Rhine | UNESCO World Heritage, Upper Middle Rhine Valley |
    | Saarland | the Saarschleife, a big bend of the Saar | Land Saarland (saarland.de) |
    | Baden-Württemberg | the Black Forest with its woods and cuckoo clocks | Naturpark Schwarzwald |
    | Bayern | the biggest Land; the Zugspitze, Germany's highest mountain | Statistisches Bundesamt (area by Land); BKG (Zugspitze 2962 m) |

  Mark speaks no German: the German names and facts were checked by agy (native-quality review, PR).
  Smoke part `kaart-de`.
- Adding a country: a block in `tools/gen-kaart.mjs`, an entry in `packs.js` and its name
  `kaart.pack.<id>` in `strings.js`.
- **Groeiend plantje of diertje** (flag `'ouders-groeien'`, a parent's choice in Settings › Voor ouders; [shell UI](../reference/shell-ui.md#groeiend-plantje-of-diertje)): every finished round grows a plant (or hatches an egg) one step, shown big above the stars on the end card; grown after 5 rounds in this game. Nothing shows while the child plays; mistakes do not matter, a round left halfway does not count.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Geography: continents, Europe and countries as a puzzle and as "where is...?".
- **Secondary:** Spatial reasoning: fitting shapes into a map.
- **EF:** not trained (knowledge): topography is long-term memory, not working memory: nothing is held or switched in play.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Kaartpuzzel (Map Puzzle, id `kaart`): the maps are data made by `tools/gen-kaart.mjs` from
Natural Earth (public domain; source, version and files in CREDITS.md); never hand-edit
`web/games/kaart/packs/*.js` and never commit the raw GeoJSON. Europe uses Natural Earth's Dutch
point of view (the NLD edition). What a tap or drop means is pure in `map.js` (`hitRegion`: the
region under the finger, unless the tap is within `EDGE_SHARE` of a finger of a small region's
outline; off every region, the nearest small outline or centre within a finger; `hitPoint`;
`snaps`: inside its own outline or near its own centre, never more than half way to the next
region's centre, at any scale, with no floor beating that; a puzzle with pieces that would be
`fiddly` on the phone starts with the magnifier on, when it has borders), the rounds in
`rounds.js` (t1 a puzzle with the borders, biggest first; t2 "where is" per region; t3 the whole
puzzle without borders, then the capitals or oceans; harder by the task, never by speed; no
timers); all tested in `tests/kaart.test.js` (every region a path, a centre inside it, Dutch and
English names, no duplicates, a tap on every centre picks it at phone, magnifier and desktop
scale, and a tap 8 px inside any border picks the region it is in). A pack stays under 80 KB, all of them under 200 KB. Region and point names go through
`t()` by `addStrings` when a pack loads (`kaart.r.<pack>.<id>`, `kaart.p.<pack>.<id>`); check the
Dutch names by hand for a new pack. The own-country pack follows `navigator.language`
(`defaultCountry`, exact tags: nl-NL or plain nl, en-US, en-GB; anything else none, nl-BE too, so
nobody is pushed another country's provinces); "Ander land…" saves `country`. In the menu each map is
a picture card with that pack's own regions as its picture (`packSvg`, drawn once the pack is loaded). A wrong drop or tap counts once per piece or question,
after `MAX_TRIES` the place glows; `starsFor` counts mistakes only. No voice. Free: the whole
Continents pack and tier 1 of every pack (`meta.freePacks`, `meta.freeTiers`). Adding a country: a
block in the tool, an entry in `packs.js`, `kaart.pack.<id>` in `strings.js`. The Netherlands
with pride (Mark, 7 Dec 2026: "Map Puzzle mag Nederlandse provincies hebben. beetje trots mag zeker!";
flag `kaart-nl`, `'test'`): Nederland is also in the menu for every child who plays in Dutch, whatever the
device says (`menuPacks(country, also)`; the menu opens on it when there is no own country). It gets a
3-5 tier (`t0`, only for `PICTURE_PACKS`): three provinces a round, biggest first, all twelve over four
rounds, every piece and its place showing the same picture (`icons.js`, drawn by agy). Placing a province
in any puzzle of that pack says a small fact about it (`kaart.fact.nl.<id>`, sources in
`docs/games/kaart.md`). Free: t0 and t1. Smoke part `kaart` (with `kaart_nl`).
