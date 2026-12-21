# Elastiekjesbord (Rubber Band Board)

A calm shapes game of our own (Mark's mails of 17 Dec 2026, 22:07 and 22:22: a geoboard with free play and "copy
this shape" rounds, no wrong, gentle checks), in `web/games/elastiek/` (id `elastiek`, ages 3-10, in Leren right after
Kralenketting: it is about shapes and corners). A light wooden board with round pins; the child stretches coloured
rubber bands round them. The rules are pure and tested in `rules.js`, the thirty shapes in `rounds.js`, every drawing
in code in `art.js`, the screens in `elastiek.js`. Behind the release flag `elastiek` (`'test'`: on acceptance only,
[release flags](../reference/release-flags.md)).

The idea of a board of pins with rubber bands is an old classroom tool (a nail board); nothing here comes from a
product of that kind: no brand name, our own board, bands, colours and shapes. Names: NL Elastiekjesbord, EN Rubber
Band Board, DE Gummibandbrett, FR Planche à élastiques, ES Tablero de gomas.

## Playing

- **Stretching a band.** A finger on a pin and a drag: the band follows the finger and hooks onto every pin it comes
  close to (`HOOK`, 0.36 of a step). Or tap the pins one by one. Back on the band's first pin (with three pins or
  more) closes it. A pin the band already goes round is skipped. A band can start on a pin of another band.
- **The last pin can always be picked up** (Mark, 19 Dec 2026: "moet gewoon altijd laatste punt op te pakken zijn.
  terug naar voorlaatste is dan de undo. hoeft niet moeilijker gemaakt te worden dan dat."). A stretch that starts
  near the open band's last pin (`GRAB`, 0.7 of a step, so also on the 9 x 9 board where its neighbours are close)
  picks that pin up and carries on from it. Back on the pin before the last (by the finger or a tap) takes the last
  pin off: the undo of that pin ("Een stapje terug."; when it was Terug's last step it is that step, so Terug does
  not bring it back). A finger can reel a band back pin by pin that way. Nothing else: no other pin moves.
- **Taps after drags** are handled on pointerup (a finger that moves less than `DRAG_PX`, 8 px, is a tap); the board
  is `touch-action: none`. Every pin is a real button with its name ("Spijkertje, rij 2, plek 3"; the open band's first
  pin says "hier begint het elastiekje"); one is in the tab order and the arrow keys go from pin to pin. On the 9 x 9
  board a step between pins is under 48 px on a phone: a tap anywhere in a pin's square goes to that pin (the nearest).
- **Four colours**, each with its own line too (red solid, blue long dashes, green dots, purple dash-dot), so they differ
  without colour (`tests/elastiek.test.js`). Picking a colour while a band is open gives that band the colour.
- **Eraf halen** (a toggle): every band shows lifted with a white edge; a tap on a band takes it off (the top one
  first; by the keyboard a pin's button takes off the top band that goes round or along it). **Terug** undoes one step
  (a pin, a close, a colour, a band taken off, Alles eraf). **Alles eraf** asks first ("Alle elastiekjes eraf?", Nee first
  and focused, Ja listens only after 400 ms so a double tap never clears); Terug brings them back.
- **Vrij spelen**: a small board (5 x 5) or a big one (9 x 9), nothing judged; a closed band gets "Dicht! Wat een mooie
  vorm." Free, kept while the app stays open (Verder spelen), never saved.
- **Maak deze vorm na**: ten shapes per age. 3-5 (5 x 5, free): squares, triangles, rectangles. 6-7 (7 x 7): a house, a
  diamond, an L, a trapezium, an arrow, a parallelogram, a boat, a T, a kite, stairs. 8-10 (7 x 7): a plus, an arrow, a
  hexagon, a crown and a Z to copy, and five mirror rounds: a grey half left of a dotted line, the child makes its mirror
  image on the right (the last one completes a heart). The example shape sits small next to the line of help.
- **The check** (`check`) compares corners: a pin on a straight side is no corner, and where the band starts or which
  way round it goes does not matter. A copy is accepted anywhere on the board in the same orientation (moved, never
  turned or flipped: for a young child a turned shape is another picture); a mirror image only in its place across the
  line. A shape that does not fit yet gets kind words, never "wrong" and nothing red: "Bijna! Er mist nog een hoek.",
  "… een hoek te veel", "… hij staat een andere kant op" (turned or flipped), "Mooi nagemaakt! Een spiegelbeeld staat net
  andersom." (the grey half copied), "Leg het spiegelbeeld precies tegenover de vorm" (mirrored, wrong place), "Kijk nog
  eens goed naar de hoeken." The band stays; Terug opens it again.
- **The help** (`nextHint`): after one try that did not fit the next pin of a way glows orange (the next corner of a
  place the open band follows, or the first corner of the place most in the middle); when the open band follows no way
  Terug glows and the line asks to tap it. After three tries the whole shape shows as an orange dotted line. The light
  bulb in the bar shows the same help sooner. Stars count the tries and the help asked for (`starsFor`: none 3, one or
  two 2, more 1), never time. Every shape can be picked in the menu at any time; nothing waits for an earlier one.
- No timers, no clock, no voice; the shell's sounds. The orange ring and glow stand still with reduced motion.

## Rules and internals

- A pin is `[x, y]` from the top left; a band `{ pins, closed, colour }`; the board `{ bands }` is never changed in
  place (`touchPin`, `removeBand`, `recolour`, `dropLast` return a new one), so Terug is a stack of boards. `touchPin`
  on the pin before the open band's last gives `'back'` (the board with `dropLast`); the screen pops Terug's stack
  when its top is that board (`sameBoard`), else pushes it as a step of its own.
- `corners` drops repeated pins and pins on a straight line; `canon` is one text for a list of corners from any start
  either way; `sameShape(a, b, { move })`; `turnedShape` tries the eight turns and flips; `placements(round, n)` every
  place a copy shape fits (the middle first), or the one mirror image.
- Free part (`meta.js`): Vrij spelen and 3-5 (`freeTiers: ['t1', 'free']`); 6-7 and 8-10 through `offerUnlock`, the last
  free shape's win card offers Meer vormen over the menu.
- Saved under `games.elastiek` (only through `storage.js`): stars per round (`recordStars`, only ever raised), the
  how-to cards seen (`howSeen`: `how`, `mirror`) and the last age (`lastTier`). Nothing of a board is kept. All three
  travel with Voortgang overzetten as known shapes (`sanitizePayload`; `tests/elastiek.test.js`).
- Leeftijden (`ages.js`): the game is 3-10; each age's rounds hide outside a parent's ages (`tagAges`).
- Voorlezen may read the how-to cards and the status line (`#ek-status`).

## Tests

- `tests/elastiek.test.js`: corners and shapes, the check's reasons, stretching and closing, taking off and colours,
  stars and the help, four colours with four lines, the free part, the save, kind words in all five languages, no
  storage, network or clock in the game.
- `tests/elastiek.solvable.test.js` (completability): every shape fits its board, never crosses itself, is not flat and
  lists only corners; laid by taps at every place it fits, from every corner and both ways round, it closes and is
  accepted (1914 ways); mirror rounds only for 8-10 and only in their place; a child who only follows the help (the
  orange pin, Terug when asked) makes every shape from an empty board and from a band started on any pin, also one step
  astray (2460 starts).
- Smoke (`tests/smoke.py elastiek`, the flag forced on): `elastiek_hidden`, `elastiek_flow`, `elastiek_rounds`
  ([smoke coverage](../reference/smoke-coverage.md)); screenshots `shots/elastiek-*`.
