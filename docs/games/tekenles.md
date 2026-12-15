# Leren tekenen / Learn to draw

Draw a picture step by step, then colour it in. In `web/games/tekenles/`, in Creatief right after Tekenen.
Behind the release flag `'tekenles'` (`'test'`: on the acceptance site and the PR previews only).

Mark, 15 Dec 2026: "nog gewerkt aan bazibo draw!", on the proposal of 14 Dec 2026 (Bazibo Draw, a separate
drawing app "vooral leren tekenen. hoe teken je een mannetje, een panda, een auto ... en dan verschillende
benaderingen, overtrekken etc."). Its defaults, unanswered so taken: **first as a game inside Bazibo behind
`'test'`** (later the same code as a separate app "Bazibo Draw", not now), **20 drawings**, **6 free**. Concepts
only: no drawing app's, book's or video's lessons, art or words were used (Mark, 2 Dec 2026).

## What the child does

- **The menu**: twenty drawings as picture cards (each drawn in its own colour, with its number of steps; a tick of
  three stars once drawn). The first six are free: Zon, Mannetje, Huis, Vis, Kat, Panda. The other fourteen (Auto,
  Bloem, Boom, Hond, Vogel, Schildpad, Konijn, Boot, Raket, Slak, Uil, Lieveheersbeestje, Olifant, Vlinder) are in
  the "Volledige versie" fold and offer the full version. A drawing left halfway waits at the top under "Verder
  tekenen" while the app is open.
- **A step** (4 to 8 per drawing): the words say one thing to draw, named by its shape first ("Teken een groot
  rondje: het hoofd."). The new line draws itself on the page in orange (the example: 0.9 to 2.6 s, longer lines
  slower), stays a moment, then fades into a dotted line with a dot where it starts. The steps before stay as a
  faint grey line, so the next part has its place even where the child's line went elsewhere. The small example in
  the panel shows the whole drawing so far with the new line in orange, drawing itself at the same time.
  "Kijk nog eens" plays it again.
- **Ways to draw** (the proposal's approaches, all on one page):
  - *Overtrekken*: draw over the dotted line (the default).
  - *Zelf tekenen*: "Stippellijn" off, and the child draws freely, looking at the small example.
  - *Raster*: "Hulplijnen" puts the same light 4 x 4 grid on the page and on the example, to copy where things go.
  - *Vormen*: every drawing is built from big shapes to small (a circle, an oval, a box, then ears, eyes).
  Stippellijn and Hulplijnen are remembered on the device (`games.tekenles.guide`, `.grid`).
- **Kind words after each line** (`check.js`), never "wrong", no score, no clock:
  "Mooi zo! Tik op Verder." (most of the line is drawn; Verder glows, a soft plink), "Goed bezig! Maak de lijn af."
  (a good start; the place to go on glows), "Probeer het nog eens langs de stippellijn. Begin bij de stip." (the
  lines are mostly elsewhere; the start dot glows). With Stippellijn off nothing is compared: "Mooi! Zo teken jij
  het." **Verder is always there**, whatever the words say; undo takes back the last line of this step.
- **Colouring in**: after the last step the dotted lines go and the panel shows Kleurplaten's palette, the paint
  bucket (on first) and the brush (the thick one). The bucket is Tekenen's own (`tekenen/render.js`, `fill.js`): the
  same flood fill, the same pixels. Undo takes back fills and brush lines, never the drawing.
- **Klaar**: "Wat mooi!" with the drawing; *Bewaar bij mijn tekeningen* keeps it in **Tekenen's album** (storage.js
  `saveDrawing('tekenen', …)`, Tekenen's own limits: 3 in the free version, 100 in the full one), where it opens
  in Tekenen to draw on further; keeping again updates the same drawing. A full album offers the full version (no
  offer in the app that sells nothing or with Alleen gratis spellen: a card says it is full). *Verder kleuren*
  closes the card; *Nog een tekening* goes back to the menu.

**Saving to the device's gallery**: Tekenen itself keeps drawings in the app's own album ("Mijn tekeningen"), not
in the phone's photo gallery, and so does Leren tekenen (checked 15 Dec 2026: Tekenen has no export to the gallery;
the only way out is Aankleden's print). Only the child's own lines and colours are kept, never the example.

## Rules

- Calm: no timer, no speed, no score. The example's speed is fixed by the line's length; with reduced motion it
  does not move (the orange line shows for a moment, then the dotted line), and the glow and pulse stand still.
- The check never says wrong and never blocks: `tests/tekenles.solvable.test.js` proves that drawing along every
  step of every drawing is "good" (also 2 units shaky), that the whole drawing packs as a Tekenen drawing, and that
  Verder never looks at the check.
- Voorlezen (flag `'voorlezen'`): the step's words and the kind words are the play screen's lines
  (`PLAY_LINES.tekenles`), the how-to card has the speaker button. Bazibo's own voice has no clips for these
  sentences yet, so the device's own voice reads them (`voorlezen.js`; a render with `tools/voorlezen/` adds them).
- Words in Dutch, English, German (du), French (tu) and Spanish (tú). Dogs have floppy ears, cats pointy ones.
- Nothing is sent and nothing about the child is kept: the save holds the how-to card seen, the two choices, the
  stars of the drawings finished, and a drawing only when the child keeps it.

## The lessons as data

`lessons.js`: `{ id, ink, steps: [{ d, say }] }`. `d` is SVG path data in a page of 100 x 100, absolute `M L H V
C Q Z` only (`paths.js parsePath`), written with the helpers in `paths.js` (`circle`, `ellipse`, `arc`, `line`,
`shape`, `rbox`, `spiral`, `join`). Every circle starts at its top and goes left first, as most children do; the
example and the start dot follow the path's own start. `say` is the key of the words, `tekenles.do.<say>`, shared
between drawings ("Teken twee oogjes."). An id never changes meaning (stars are kept under it); a new drawing goes at
the end. `tests/tekenles.test.js` checks: twenty, unique, 4-8 steps, every path read and inside 4..96, long enough to
see, at most 8 pieces a step, the drawing big enough on the page, words in every language and no unused ones.

Later, "Bazibo Draw" as its own app is the same `web/games/tekenles/` with a second Capacitor build (its own app id,
listing and €1); not started, the stores are Mark's gate.

## Tests

- `tests/tekenles.test.js`: the data, the path reader and helpers, the check, the words, the pictures, the wiring
  (GAMES, loaders, screens, back button, Voorlezen), the flag, and what is kept.
- `tests/tekenles.solvable.test.js`: every drawing can be finished (above).
- Smoke (`tests/smoke.py tekenles`): `tekenles_hidden` (no tile while the flag is off, nothing with a forced
  `false`), `tekenles_flow` (390x844 under the real CSP with the flag on: the tile in Creatief, the menu with six free
  and fourteen in the fold offering only OK on the web, Zon from the card by real taps: the how-to card, the example
  drawing itself, step 1 drawn by a real finger along the dotted line to "Mooi zo", a scribble elsewhere to "Probeer
  het nog eens" and undo, the other steps traced, Stippellijn and Hulplijnen toggled and kept after a reload,
  colouring in with the bucket by a real tap, Klaar, Bewaar bij mijn tekeningen and the drawing in Tekenen's album,
  axe on the menu, a step and the colouring), `tekenles_layouts` (a step and the colouring at 320x568, 568x320,
  844x390, 768x1024, in German and dark: the page square, every button 44 px or more and on screen, no sideways
  scroll; `shots/tekenles-*`).

## Gaps

- No clips of Bazibo's own voice for the step words yet (the device's voice reads them).
- A lesson halfway is kept in memory only: closing the app loses it (as Gevoelens' Teken een gevoel).
- "Bazibo Draw" as its own app, its name check in the trademark registers and its price question (a separate €1 or
  one code for both) are still open in the proposal.
