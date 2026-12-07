# Tekenen (Drawing)

Free drawing with a finger, in `web/games/tekenen/` (the drawing as data in `drawing.js`, pure and
tested; the mirror lines in `symmetry.js`; the paint bucket's flood fill in `fill.js`, pure and
tested; the sheet of Meer kleuren in `colours.js`, pure and tested; drawing it again at any size in `render.js`; what is kept when in `session.js`, tested
without a screen; the screen in `tekenen.js`).

- Every colour of Kleurplaten's palette, three brushes, an eraser, the paint bucket, "Gladde
  lijnen", undo and "clear the page".
- **Verfemmer / Paint bucket** (Mark, 5 Dec 2026: "hebben we al de bucket en no stabilizer optie"):
  with the bucket picked, a tap fills the closed area under the finger with the chosen colour. It is
  stored as an item, a point and a colour (`{k: 'f', c, a, x, y}`, 7 characters in the text), and
  drawn by a scanline flood fill of the page as it was drawn up to that fill (`render.js`
  `prepareFills`, `fill.js`). The fill is always worked out on a 1024 x 1024 raster (`FILL_PX`),
  whatever the size of the canvas it is shown on, so the page, the thumbnails, the home tile, a
  drawing that came in through Voortgang overzetten and Aankleden's print fill exactly the same
  pixels; that size also caps the work on a phone. A pixel joins the area when every channel is
  within 32 of the colour under the finger (`FILL_TOLERANCE`), and the area then grows one pixel
  (`FILL_GROW`) under the soft edge of the line, so there is no white halo; the lightest colour of
  the palette (light skin) is still a wall on white. A line that is not closed lets the fill run on,
  at most to the edge of the page. Undo takes a fill away like a stroke; a tap on an area that has
  that colour already adds nothing (a soft tick). The raster is drawn ahead when the bucket is
  picked, so the first tap does not wait for every stroke: about 20 ms for a shape at 4x CPU
  throttling in Chromium, about 200 ms to refill a whole page of a 121-stroke drawing.
- **Mirror mode and the bucket**: a fill made with mirror lines on is mirrored too, like a stroke:
  it fills the area under every copy of the point (each with its own colour as the target), so
  filling one petal of a mandala fills all of them. The copies are part of the fill's own pixels.
- **Gladde lijnen / Smooth lines**, a toggle (`aria-pressed`), on by default and remembered on the
  device (`games.tekenen.smooth`, a plain option that travels with Voortgang overzetten). On, a
  stroke is smoothed as every stroke was before (fewer points, `STROKE_TOLERANCE`, and a small curve
  at each bend). Off, the stroke keeps the points as the finger moved: only points within 1 grid
  unit (a third of a pixel on the biggest page, `RAW_TOLERANCE`) of the line through their
  neighbours go, and it is drawn straight from point to point. Each stroke carries its own flag (`r:
  1`; in the text its ordinary `s` item followed by a tiny `R` item), so turning the toggle never
  changes a stroke that is already drawn and old drawings look the same. A raw stroke takes up to about twice the text of a
  smoothed one; a page that gets full is made coarser like before (`pack`).
- Both are free (they are basic tools, like the brushes and the eraser) and keyboard operable
  buttons with names ("Verfemmer" / "Paint bucket", "Gladde lijnen" / "Smooth lines"). On an
  upright phone the eleven tools stand in two rows of six, never under 44 px.
- Both wait for Mark's "live": `'tekenen-tools': 'test'` in `web/js/release.js` shows them on the
  acceptance site and the PR previews only (7 Dec 2026; `false` since the promote that took Verf
  mengen live, 5 Dec 2026). Where players are it hides both buttons (no new fills, every stroke smoothed);
  fills and raw strokes already in a drawing are still drawn. The smoke part `tekenen_tools_hidden`
  checks exactly that while the flag is off; `tekenen_bucket`, `tekenen_fits` and the axe part turn
  it on for their page. On his "live": `true` (or the line removed), then `npm run stamp`.
- An older app version skips the `f` and `R` items it does not know and keeps the rest: an
  unsmoothed stroke is an ordinary stroke there (drawn smoothed), so only fills go missing, and a
  drawing of only fills does not come through Voortgang overzetten to an older app (tested against
  main's old decoder, `tests/fixtures/tekenen-decode-v1.js`). Opening and changing such a drawing in
  an older app saves it without its fills.
- Fills keep the page as it is: filling the same area in one colour after another never eats into
  the line round it (the raster that later fills flood gets only each fill's area, not the ring it
  grew under the line; tested over 12 refills). A page takes at most 200 fills (`MAX_FILLS`, then
  "Je blad is vol!"), and only that many are read from a text, so no drawing takes long to draw.
- The bucket ends with the pen: a brush button, or opening a drawing, puts the pen back, so a new
  white page is never flooded by the first tap. Gladde lijnen is a setting, not a tool: on, it shows
  the group's tint with an accent border, never the solid colour of the tool in hand.
- Known limits: when a page is nearly full, `pack` makes its strokes coarser (as before) while fills
  keep their point, so a shape that was only just closed could let its fill leak after reopening.
  The fill raster and its scratch canvas (about 8 MB) stay in memory once a fill has been drawn.
- Mirror mode (full version): 2, 4, 6 or 8 mirror lines through the middle, so every stroke becomes
  a mandala. Stamps are in the full version too: a star, a heart, a sun, a flower, a puppy, and
  since 7 Dec 2026 a **circle and a square** (Rondje / Circle, Vierkant / Square; Mark: "de vraag
  voor een circle en vierkante stempel"), in the same style: filled with the chosen colour, outlined
  in ink, as big as the star. They are numbers 5 and 6 in the text; the five old ones keep theirs.
- **Meer kleuren / More colours** (Mark, 7 Dec 2026: "is een colour picker of wheel een optie?"):
  after the palette a round button with a rainbow ring and a plus opens a sheet of 44 big swatches,
  a row per colour (rood, oranje, geel, geelgroen, groen, turquoise, blauw, paars, roze, bruin,
  grijs) from very light to dark (heel licht, licht, the colour, donker). A tap picks one and closes
  the sheet; the last colour from it stands in the palette (one tap away) and the last six are at
  the top of the sheet under "Net gebruikt" / "Just used", remembered on the device
  (`games.tekenen.colours`, a list of `#rrggbb`, newest first, checked when read: `cleanRecent`).
  The fixed palette stays the default and stays as it was; a palette colour puts the sheet's colour
  down. **Why a sheet and not a wheel**: a wheel or slider asks for a precise drag that a 3-year-old
  misses, gives thousands of colours a child cannot tell apart, and has no name a screen reader can
  say; a sheet is one tap on a swatch of 48 px or more (44 px on short sideways phones), every
  colour different and named ("lichtblauw", "donkerrood"; `teken.shade.<n>` round `teken.hue.<id>`).
  The sheet is a modal dialog: the focus goes to the colour in hand (under Net gebruikt first) or
  the first swatch, the page behind it is `inert`, Tab stays in it (also after a tap on its title),
  Escape, the close button (48 px), a tap that starts and ends beside the card and the Android back
  button close it, and the focus comes back on the palette. On a low screen beside the page
  (521-640 px tall) the palette takes five a row, so its 18 buttons stay four rows and Klaar stays
  on screen. It pops in, except with reduced motion. On wide screens
  two colour rows stand side by side, on sideways phones three, so it needs little or no scrolling.
- **A colour from the sheet in a drawing**: the item keeps its ordinary palette colour `c`, the
  nearest colour of the palette (never white, the eraser), and gets `h: '#rrggbb'`; in the text a
  `K` item with the 24 bits in four characters follows it (after a stroke's `R`): 6 characters more
  per item. Everything draws `colOf(it)`: the page, the thumbnails, the home tile, the paint bucket's
  raster (so a fill in a sheet colour floods exactly as on the page, and a sheet colour is a wall
  like a palette colour: every swatch keeps a channel 40 or more below white), Aankleden's print
  (an item with `h` is paint, never the eraser) and a drawing that came in through Voortgang
  overzetten (the `K` items are in the drawing text, `isDrawingText` and the size cap unchanged).
  The bucket counts a tap as "that colour already" only within 8 per channel (`SAME_TOLERANCE`,
  was the flood's 32), so lichtgeel over geel fills instead of ticking; old drawings draw the same.
- **Storage**: a sheet colour costs 6 characters per item, so a page of 60 raw strokes and 200
  fills all in sheet colours still packs under `DRAWING_MAX` (pack makes the strokes coarser, the
  colours stay); the remembered colours are at most 6 × 7 characters.
- **Older apps**: the app in players' hands (bucket and Gladde lijnen; `tests/fixtures/tekenen-decode-v2.js`)
  skips the `K` items and draws each such item in its palette colour, and skips the circle and
  square (a page of only those is not a drawing there, like a page of only fills); the app before
  the bucket (`-v1.js`) likewise. Opening and changing such a drawing in an older app saves it
  without them.
- Both wait for Mark's "live": `'tekenen-stempels2': 'test'` and `'tekenen-kleurwiel': 'test'` in
  `web/js/release.js` (on the acceptance site and the PR previews, off for players). Off, the row
  of stamps has the five old ones and the palette has no Meer kleuren and no last colour; circles,
  squares and sheet colours already in a drawing are still drawn. On his "live": `true`, then
  `npm run stamp`.
- A drawing is a list of strokes and stamps, saved as a short text through `saveDrawing` in
  `storage.js`. Undo never goes back past the drawing as it was opened; an empty page deletes a
  drawing only when the child leaves, never from the autosave.
- "My drawings" keeps the drawings; each has a small bin on its corner that asks "Weggooien?" first
  (no parental gate: it is the child's own).
- Free: drawing with every colour, brush, the eraser, the paint bucket, Gladde lijnen and undo, and 3 kept drawings (`FREE_DRAWINGS`). The full
  version adds mirror mode, stamps and an album of up to 100 drawings (`MAX_DRAWINGS`).
- Saved under `games.tekenen.drawings`: every kept drawing as text, and a small "gone" marker for one thrown away; `games.tekenen.smooth` is false once Gladde lijnen is turned off; `games.tekenen.colours` holds the last colours from Meer kleuren (a plain option that travels).
- Smoke parts: `tekenen` (with `tekenen_bucket` alone: a closed square by a real drag filled by a real
  tap, the colour inside and not outside and no white halo along the line, the same colour adding
  nothing, undo, the outside filled to the edges, Gladde lijnen off by the keyboard and a raw stroke
  saved with its `R`, a brush leaving the bucket, both remembered after a reload, a drawing opened with the pen, a mirrored fill; `shots/teken-bucket-*`;
  with `tekenen_kleur` alone: `tekenen_kleurwiel` (Meer kleuren by real touch: the sheet as a named
  dialog of 44 named swatches of 44 px or more, a colour picked and one tap away in the palette, a
  real stroke in it saved with its `K`, the bucket pouring a sheet colour into a closed square
  without a halo and palette yellow over it, Enter and Escape, the colours remembered after a
  reload, a raw stroke saved `R` then `K`; the sheet at 320x568, 844x390, 568x320, 768x1024 and in
  English, with reduced motion; `shots/teken-kleur-*`), `tekenen_stempels2` (the circle and the square
  in the row of stamps, stamped by real taps in a palette and a sheet colour with their ink outline,
  there after a reload; `shots/teken-stempels2*`) and `tekenen_new_hidden` (while the flags are off
  for players: no button, five stamps, and a drawing with a sheet colour and a circle still drawn),
  and the `a11y` part checks the drawing page with the bucket and the toggle, and the sheet of Meer kleuren.
