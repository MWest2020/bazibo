# Verbind de puntjes

Verbind de puntjes (English: Connect the Dots, German: Verbinde die Punkte, French: Relie les points, Spanish: Une los
puntos), id `puntjes`, in `web/games/puntjes/`: the rules in `rules.js` (pure), the drawings and the sets in
`pictures.js`, the tile, the menu pictures and the how-to picture in `art.js`, the screens in `puntjes.js`, the strings
in `strings.js`, the look in `puntjes.css`. Mark's mails of 17 Dec 2026 (22:07 and 22:22): numbered dots (and letters
and counting on for the older ages) that reveal our own drawings, then coloured in with the shared colour-in. Behind
the release flag `puntjes`: `'test'` (the acceptance site only) until Mark says live
([release flags](../reference/release-flags.md)).

Ages 3-10, in Leren right after Code. The idea of joining numbered dots into a picture is an old, general one; the
drawings, the names, the look and every line are our own (no puzzle book, app or character copied).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Number and letter order: tap the dots 1, 2, 3 or A, B, C.
- **Secondary:** Creativity: colour in the finished drawing.
- **EF:** not trained (knowledge): the next dot follows from counting; the numbers stay on the page.

## How it plays

- **The board:** a square sheet of paper with the dots of one drawing and each dot's name beside it (1, 2, 3 …; A, B,
  C …; or 5, 10, 15 …). The line says where to begin ("Begin bij 1. Tik op de punt."), then what is next: "Tik op 4."
  (1 tot 10), "Zoek 13." (Tot 20 and Tot 30), "Wat komt na C?" (A tot Z and Verder tellen: the child thinks of the
  next one, which is what those sets practise).
- **Joining:** a tap on the next dot joins it to the line (the brand's purple); a finger can also be dragged from
  dot to dot (passing over the next dot joins it; a line follows the finger from the last dot). A finger never has
  to hit a small button: the board takes the tap and gives it to the nearest dot (`nearestDot`, `TAP_R`: 24 page
  units, or 26 px on a small board). The dots are real buttons for the keyboard and screen readers ("Punt 3",
  "Punt 3, verbonden"), the line is `aria-live`.
- **Another dot:** never "wrong": the next dot gets a calm orange ring (`#f08a2c`, a slow soft glow, still with
  reduced motion) and the line says where it is ("Kijk bij de oranje ring: daar is 3.", or "Na B komt C. Kijk bij de
  oranje ring."). It counts as one miss per dot waited for, however often the child taps. A dot already joined does
  nothing. The light bulb in the bar rings the next dot too (counted once per dot as help).
- **The drawing:** after the last dot the line closes back to the first, the dots fade and the finished drawing
  shows ("Het is een vlieger! Tik op Inkleuren."); the stars are saved now. With `'puntjes-glad'` (Mark, 21 Dec 2026:
  "Connect the dots is bij een oplossing blokkerig. Dat mag smooth, met de dots in lichtgrijs.") the round pictures are
  drawn smooth, the joined line fades under the drawing and the dots stay in light grey (`#cbc9d1`) on its line. **Inkleuren** opens the colouring screen.
- **Colouring in** is Kleurplaten's (`web/games/kleuren/colour-in.js` and `pageSvg`, the same palette, names and
  white as eraser), on the same screen layout as Aankleden's and Mijn tuintje's own pieces: tap a colour, tap a part
  (or a part's button, named, for the keyboard), undo. The background is a part too. **Klaar** gives the win card.
- **Stars** count the taps on another dot and the light bulb, never time: three with at most one miss and no bulb,
  two with up to three, else one.
- **The win card:** the stars and the coloured drawing, Volgende tekening, **Bewaar bij mijn tekeningen**, Nog een
  keer, Tekeningen; after the last free picture a line and Meer tekeningen (the offer over the menu).
- **Bewaar bij mijn tekeningen** (Mark, 19 Dec 2026: "Tekening opslaan in connect the dots moet zichtbaar worden in
  tekeningen. Ik zie die nu niet."): the coloured picture is kept as a drawing in Tekenen's album, Mijn tekeningen,
  with its thumbnail, as Leren tekenen keeps a lesson's drawing: "Bewaard! Je vindt je tekening bij Tekenen, in Mijn
  tekeningen.", then the win card's other ways on. Tekenen's own limits (`mayKeep`: three in the free version, then the
  offer, or "Je map is vol" when there is nothing to buy); Bewaar opnieuw updates the same drawing (a new one if it was
  thrown away since). There it opens in Tekenen to draw on, goes in the bin and travels like any drawing.
- **How-to cards** (each once, saved in `howSeen`): the first time ever (`num`), the first A tot Z picture (`abc`) and
  the first Verder tellen picture (`skip`). Each has Voorlezen's speaker button (`speak: true`), and the status line
  is the play screen's line to read (`PLAY_LINES.puntjes`).

## The sets

| Set | Ages | Names | Pictures (dots) |
|---|---|---|---|
| 1 tot 10 (`s10`, free) | 3-5 | 1 … 10, big dots and names | kite 6, house 7, fish 8, crown 8, boat 9, star 10 |
| Tot 20 (`s20`) | 6-7 | 1 … 20 | car 12, ice cream 14, rocket 15, cat 16, mushroom 18, tree 20 |
| Tot 30 (`s30`) | 6-7 | 1 … 30 | heart 22, mushroom 24, fish 25, cat 26, butterfly 28, castle 30 |
| A tot Z (`abc`) | 8-10 | A … Z | crown 12, car 14, rocket 18, butterfly 20, tree 24, castle 26 |
| Verder tellen (`skip`) | 8-10 | in jumps | house by 2, fish by 5, star by 10, ice cream by 3, boat by 4, tree by 5 (to 100) |

The letters are A to Z in every language: their order is the same in all five, and the letters the languages add (ä,
ö, ü, ß, é, ñ, the Dutch lange ij) are left out on purpose, so a dot never waits for a letter a child of another
language does not know. Lower-case letters are not used: the capitals are the ones taught first.

## Rules and internals

- `pictures.js`: fifteen drawings (`SHAPES`), each an `outline` (its corners in the order the dots go round), its
  colouring `parts` (closed paths drawn with Kleurplaten's helpers `C`, `E`, `Rr`, `P`, later ones on top) and small
  `deco` (eyes, lines; never a part). `SETS` lists per set its ages, the kind of names and per picture its shape, its
  number of dots and (Verder tellen) the jump. A picture's id is `<set>-<n>` (`s10-1` … `skip-6`): stars are kept per
  id, so a picture keeps its place and content.
- `rules.js` (pure): `dotsFor` puts a dot on every corner and spreads the rest over the sides, each next one on the
  side whose dots are furthest apart; `labelOf` names them; `placeLabels` puts each name straight out from the drawing
  (along its corner's bisector), else turned a bit or a little further, never on a line, a dot or another name and
  always on the page; `tapDot`, `askHelp`, `starsFor`, `nearestDot`, `nextId`; `pageOf` the colouring page (the
  background, then the parts), `partKey` a part's name key (`window2` -> `window`, shown as "Raam 2").
- `'puntjes-glad'` (`true`): `ROUND` in `pictures.js` names the round pictures and the corners of their outline;
  `smoothSegs` makes one cubic curve per side (handles a third of the side, along the line through the neighbours, or
  along the side itself at a corner, so a side between two corners stays straight) and `smoothPath` draws it.
  `boardFor(id, { smooth: true })` puts the dots between two corners on that side's curve, evenly along it (`dotsFor`'s
  `curve`, `alongCubic`; as many on each side as before, the corners where they were), and `SMOOTH` redraws the round
  parts along the very same line (the heart, all of whose outline points are dots, with its own finer points), so every
  dot sits on the drawing (`tests/puntjes.test.js`: within half a page unit). `pageOf`, `drawingOf` and `finishedSvg`
  take it too. Off: every board, page and kept drawing byte for byte as before.
- `tests/puntjes.solvable.test.js` (the completability proof, run as before and with `'puntjes-glad'`): for all 30 pictures the names are the right sequence,
  every dot is on the page, no two dots are closer than `MIN_GAP` (12 page units, about 17 px on the smallest board),
  every name found a free spot, every dot is the nearest at its own centre, the drawing is finished by tapping the dots
  in order, and also after a tap on every other dot first and the light bulb (the ring is always on the next dot);
  every colouring page has closed parts with unique ids. `tests/puntjes.test.js`: the rules, the sets, the pictures
  (no ids, `url(#)`, `<use>`, style or text), the strings in five languages (the same placeholders, the familiar form,
  no "wrong"), the shell's wiring, the colour-in reuse, the save, no clock, no red, no network.
- Smoke parts (`tests/smoke.py puntjes`): `puntjes_hidden` (no tile and no way in while the flag is off),
  `puntjes_flow` (390x844 under the real CSP: the tile in Leren, the menu and the fold, the how-to card, the kite by
  real taps with a tap on another dot (the orange ring, the kind line, counted once), a dot joined by a real finger
  dragged from the one before, a tap beside a dot, Enter on a dot, the drawing closed, two parts coloured by taps with
  two colours and one by its button, undo, Klaar, the win card with 3 stars, Volgende tekening, Menu and Verder spelen,
  the Android back, the last free picture's Meer tekeningen offering only OK; axe on the menu, the board, the closed
  drawing, the colouring screen and the win card), `puntjes_sets` (the full version: A tot Z with its how-to card, its
  line and hint, played to the crown; Verder tellen in fives to the fish; the castle with 30 dots at 320x568, 390x844
  dark, 768x1024 in English, 844x390 and 360x640 in German: every dot and name on the board, no two names over each
  other, no sideways scroll, axe; played and coloured at 320x568 and 844x390 with Klaar reachable).
- Leeftijden (`'ouders-leeftijd'`, `web/js/ages.js`): each set's heading and grid are tagged with its ages (`tagAges`);
  `GAME_AGES.puntjes` is 3-10.
- Saved under `games.puntjes`: stars per picture (`recordStars`, only ever raised), `howSeen` (`num`, `abc`, `skip`)
  and `lastSet`; all shapes `sanitizePayload` already knows. The colours are not kept in the game (a picture played
  again starts with its dots); a picture the child keeps goes into Tekenen's album as a drawing (`saveDrawing('tekenen',
  …)`, `isDrawingText`, nothing in `games.puntjes`). A picture in progress is kept in memory only (Verder spelen).
- `keep.js` (pure) turns a finished page into Tekenen's drawing format (`drawingOf`): first every part's outline where
  no later part covers it, as unsmoothed ink strokes (`h` = the page's ink, Tekenen's middle brush); then, on a
  400 x 400 raster of the page (later parts on top, minus the pixels under those lines), one paint-bucket fill per
  piece of a coloured part at its deepest pixel, so Tekenen's flood stops at the outlines just as the colour does on
  the page; then the deco on top (lines as strokes, dots as dots or rings of the thick brush). Paths are flattened
  from their `M L H V Q T C S A Z` commands. A few hundred characters a picture.
- Never: a clock, a timer, lives, "fout", a red flash, a spoken voice (only Voorlezen, when a grown-up turned it on),
  a picture or character from a book, an app or a franchise.

## Art

All drawings are our own, drawn in code for this app (`pictures.js`, `art.js`; MIT, CREDITS.md), with Kleurplaten's
path helpers and ink colour.
