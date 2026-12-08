# Kaartpuzzel (Map Puzzle)

Topography with map packs, in `web/games/kaart/` (id `kaart`, ages 6-12). The maps come from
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
- Adding a country: a block in `tools/gen-kaart.mjs`, an entry in `packs.js` and its name
  `kaart.pack.<id>` in `strings.js`.
