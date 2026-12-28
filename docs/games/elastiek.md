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

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Spatial reasoning and geometry: copy a shape, later mirror it.
- **Secondary:** Working memory (EF): hold the model's corners in mind while stretching the band on the other board.

## Playing

- **Stretching a band.** A finger on a pin and a drag: the band follows the finger and hooks onto every pin it comes
  close to (`hookAt` in `rules.js`; the reach per age, `HOOKS`: 0.42 of a step for 3-5 and the small free board, 0.40
  for 6-7, 0.36 (`HOOK`) for 8-10 and the big free board, where the pins are close). Or tap the pins one by one.
- **Round 2 of the stretch** (behind the flag `'elastiek-losmaken'`, `'test'`: on acceptance only; off, the game plays
  exactly as before, with `HOOK` for every age and `PASS_GAP_BEFORE`; this and the next point) (Mark, mail of 26 Dec 2026, 11:05: "Elastiekjes beter maar niet helemaal. Misschien waar
  hij vastloopt ook los kunnen maken? Maar zeker ruimte voor verbetering in standaardfunctionaliteit. Getest vorm 9,
  leeftijd 6-7."). Measured on acceptance with a finger as imprecise as a young child's (by real touch at 390 x 844, a
  side bowed by about a tenth of a step, corners rounded a little): 6-7 #4, #6, #7 and #9 closed with a corner too many
  almost every time. The sides of one across and two down pass the pins beside them at 0.447, which a bow of 0.09 of
  a step (5 px on a phone) hooked, and the kite's steep sides let a pin go only with a bow under 0.14. What changed:
  - A pin beside one across and two down can now be one only passed too (`PASS_GAP` 0.5): the finger may bow up to
    half the gap (0.22) and still lay one straight side. In a round the shape guides it (`passedRun`'s `places`, the
    round's `placements`): when the band without the pin follows a place of the shape and with it does not, pins up to
    `PASS_WIDE` (0.75, so also beside a 45-degree side) are let go: up to `PASS_GAP` always (the kite's pins 0.277
    beside its side are under a finger bowed 0.16), beyond it unless the finger came onto the pin (`PASS_ON`, 0.12); a
    pin the shape needs is never let go, however far the finger rounds that corner within reach. The check
    is the same; the guide only decides what a shaky finger meant, the child still goes to every corner.
  - Lifted and carried on: a finger that goes down again where it was just lifted (`CONT`, 0.6 of a step) or on the
    band's end carries the stretch on with what it knew (`newTrail`, kept after the lift), so a pin hooked just before
    the lift is still let go when the finger only passed it.
  - Where the band lands: while stretching, a ring in the band's colour shows the pin the band lands on if the finger
    is lifted now (`land`: the band's end, or a pin up to `SNAP_MORE`, 0.06, further than the reach); lifted there, it
    lands on it.
  - The open band's first pin is an end too (three pins or more): a drag from it stretches the band on from there
    (`reverseOpen`, once the finger hooks a pin; no step of Terug's, only which end is held changes).
  - A side laid by taps reels back in: a finger (or a tap) on a pin of the band's last straight side, between the pin
    before the last and the last, shortens the band to it (`touchPin` `'shorten'`), never folds it back.
  - A band of one pin is not a band yet: a drag that starts on another pin starts the band there.
  Measured with a simulated child's finger over all 30 shapes (one drag and one lifted and carried on, 150 each):
  92 % to 100 % for a precise finger, 79 % to 99.9 % for a finger bowed 0.12 and rounding 0.1, 65 % to 92 % for one
  bowed 0.2 and rounding 0.2; on random free-play shapes 44 % to 57 % (small board) and 12 % to 20 % (big board), long
  low slopes on the big board staying hard (free play is not judged).
- **Letting go where it is stuck** (Mark: "waar hij vastloopt ook los kunnen maken"). A tap on a bend of the open band
  (a pin it goes round where it turns, other than its first, its last and the pin before the last) lets the band go
  there: it goes straight from the pin before to the pin after and stays round every other pin, as a real band does
  ("Los! Het elastiekje gaat daar nu recht.", `tapPin`, `bendAt`, `releasePin`); a bend left on a pin it went round on
  the way goes by a tap there too. A pin on a straight side changes nothing (there is nothing to see). The pin before
  the last still takes the last off, by a tap or a finger (Mark, 19 Dec 2026: "terug naar voorlaatste is dan de undo");
  the first pin still closes the band, the last is the one held (a tap there does nothing). A
  finger on a pin in the middle (not the pin before the last, whose drag reels back as before) pulls it to another pin
  ("Nieuwe plek!", `movePin`: its straight sides come along, never onto a pin the band already goes round); lifted
  between pins it goes back, lifted off the board it lets go (the band shows it without that pin before the finger is
  lifted). A finger on such a pin, or on the first pin (which stretches on from there), moves `EDIT_PX` (16 px) before it
  is a drag, and a drag that changed nothing and is lifted on its own pin is a tap: a young finger's slipping tap still
  closes the band or lets go. In a round a closed band that did not fit (`looseBands`) lets go of a corner by a tap (it
  stays closed round the other pins, never flat) and is checked again as a fix of the try already counted (no try, no
  sound when it does not fit yet); a finger on its corner starts a new band as before. While a band is open, taps are
  for that band. Every one is a step of Terug's. The bends a tap lets go of say so to a screen reader ("…, het
  elastiekje gaat erom"). The first time Terug is tapped twice in a row on a band of three pins or more the line adds
  once: "Tip: tik op een spijkertje van het elastiekje. Dan laat het daar los."
- **Diagonals** (Mark, 26 Dec 2026: "vorm 9 bij elastiekjes is niet te doen. leeftijd 6-7" and "dezelfde fout zit in
  vorm 2, leeftijd 8-10. Diagonaal gaat heel moeilijk"). A straight stretch along a steep side (two across and three
  down) comes 0.28 of a step from the pins beside it, inside `HOOK`, so it hooked them and the shape got corners too
  many: 6-7 #9 (the kite) and 8-10 #2 (the mirror triangle) and #8 (the leaning four-corner) could only be made by
  taps. Now pins hooked on the way are let go again when the next pin hooks, if the finger only passed them
  (`passedBy`, `passedRun` in `rules.js`): at most `PASS_RUN` (3) pins in a row at the band's end, hooked in this
  stretch, each closer than `PASS_GAP` (= `HOOK`) to the straight line from the corner before them to the pin the
  finger hooks now, with the finger's points near each (within `PASS_NEAR`, 0.6) on the line's half of the gap. The
  line runs between pins, never to the finger: a corner of 45 degrees or more, also with a single step after it, lies 0.447 or more from
  it, so a corner a child rounds or a shaky finger keeps it (the Opus review of 26 Dec 2026 caught a first version that
  judged from the finger and lost rounded 45-degree corners). A steep side passes two pins; the second is hooked before
  the side's end is known, and both go when the finger gets there. The one known limit, free play only: a zigzag of two
  opposite 45-degree corners one diagonal step apart, both rounded 0.2 of a step or more from their pins, is the same
  finger as a straight one across and three down and loses those corners. How far a finger may bow off a straight
  stretch and still lay just the side: straight across 0.49 of a step and 45 degrees 0.34 (as before), one across and
  two down 0.10 (as before: its pins are 0.447 away, a straight finger never touches them), two across and three down
  0.13 (was 0: impossible), one across and three down 0.15 (was 0). Letting go is silent and is no step of
  Terug's (`letGo` in `elastiek.js` takes its step back off the list). The shapes and their order did not change: a
  round id keeps its number and content (AGENTS.md); moving the rounds that break the rising curve waits on Mark.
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
  image on the right (the last one completes a heart). The example shape sits small next to the line of help. A test
  (`difficulty` in `tests/elastiek.solvable.test.js`: a point per corner, slanted side, steep side and inward corner,
  three for a mirror round) keeps each age's rounds going up; the four that break it today (6-7 #5 the arrow, 8-10 #1
  the plus, #7 the crown, #10 the half heart) are listed in `OUT_OF_ORDER` until Mark decides on moving them (#593).
- **The check** (`check`) compares corners: a pin on a straight side is no corner, and where the band starts or which
  way round it goes does not matter. A copy is accepted anywhere on the board in the same orientation (moved, never
  turned or flipped: for a young child a turned shape is another picture); a mirror image only in its place across the
  line. A shape that does not fit yet gets kind words, never "wrong" and nothing red: "Bijna! Er mist nog een hoek.",
  "… een hoek te veel", "… hij staat een andere kant op" (turned or flipped), "Mooi nagemaakt! Een spiegelbeeld staat net
  andersom." (the grey half copied), "Leg het spiegelbeeld precies tegenover de vorm" (mirrored, wrong place), "Kijk nog
  eens goed naar de hoeken." The band stays; Terug opens it again.
- **The help** (`nextHint`): after one try that did not fit the next pin of a way glows orange (the next corner of a
  place the open band follows, or the first corner of the place most in the middle, never a corner of a band that did
  not fit, where a tap lets that band go); when the band follows a place without one of its middle pins, or a band
  that did not fit fits without one of its corners, that pin glows and the line asks to tap it ("Tik op het oranje
  spijkertje. Dan laat het elastiekje daar los.", and a second dashed orange ring round the pin); otherwise, when the open band follows no way, Terug glows and the line
  asks to tap it. After three tries the whole shape shows as an orange dotted line. The light
  bulb in the bar shows the same help sooner. Stars count the tries and the help asked for (`starsFor`: none 3, one or
  two 2, more 1), never time. Every shape can be picked in the menu at any time; nothing waits for an earlier one.
- No timers, no clock, no voice; the shell's sounds. The orange ring and glow stand still with reduced motion.

## Rules and internals

- Taps go through `tapPin` (letting go, then `touchPin`); a finger's stretch through `stretchStep` and the trail
  (`newTrail`, `trailLetGo`, `trailTouched`), as the tests' `stretch` (with `places`, `hook`, `snap`, `trail`). Where a
  finger goes down decides what it does (`planAt` in `elastiek.js`, covered by the smoke part, not the unit tests): the
  open band's end, or where it was just lifted when no other pin of the band is nearest, stretches on; its first pin
  (three pins or more) stretches on from there; a middle pin other than the pin before the last is pulled; a band of
  one pin starts again where the finger went down; elsewhere a band starts (or the open one is hooked there, as before).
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
  storage, network or clock in the game; round 2: one across and two down bowed up to 0.18 lays one band, the shape
  guides a bowed kite and a roof bowed 0.3 in a round, the reach per age and the snap on lifting, a stretch lifted and
  carried on lets go of a pin passed before the lift (and a fresh one would not), letting go by a tap (a bend, never a
  pin on a straight side; a loose closed band's corner, never flat; the first, the pin before the last and the last as
  before), pulling a pin,
  stretching on from the start, reeling a tapped side in, and the help pointing at a pin to let go of.
- `tests/elastiek.solvable.test.js` (completability): every shape fits its board, never crosses itself, is not flat and
  lists only corners; laid by taps at every place it fits, from every corner and both ways round, it closes and is
  accepted (1914 ways); mirror rounds only for 8-10 and only in their place; a child who only follows the help (the
  orange pin, Terug when asked) makes every shape from an empty board and from a band started on any pin, also one step
  astray (2460 starts); every side keeps the pins beside it out of reach or so close that a stretch lets them go (0.08
  to spare); one stretch of a finger round every shape, from every corner both ways (on its lines, cutting the corners
  by 0.3 along the sides, rounding them 0.25 to 0.34 from the pin, bowed 0.08, swaying 0.07) closes and is accepted
  (17226 stretches); each age's rounds go up in difficulty but for `OUT_OF_ORDER`.
  A shaky finger (a smooth shake of 0.05 and 0.1 of a step, unevenly sampled, on every round): whatever the stretch
  as it was made, the stretch makes too, and it makes the three steep rounds. The round stretches run as the screen
  does them, with the age's reach and the round as the guide. The child who follows the help taps as the screen does
  (`tapPin`), so it also lets go when asked; the help lets a band go of a pin astray after its first corner and a
  closed shape of a corner too many (one tap) for every round; every round is made by a stretch lifted at every tenth
  of the way round and carried on (1362 stretches).
- `tests/elastiek.test.js` also: a pin only passed beside a steep side is let go, down and up, bowed either way; straight
  and 45-degree stretches as before; a finger that goes to a pin and turns there keeps the corner, and so does one that
  rounds a 90, 45 or 26.6-degree corner up to 0.34 of a step from the pin (in free play a 45-degree corner between
  sides of a single step up to 0.25: it lies 0.447 from the line past it, as a pin beside one across and two down; in
  a round the shape keeps it up to 0.34).
- Smoke `elastiek_losmaken` (by real touch at 390 x 844 and 768 x 1024, the full version): a tap on a wrong pin lets go
  and Terug brings it back, a pin pulled to another pin and off the board, stretching on from the first pin, a tapped
  side reeled in, a tap on a bend letting go of it, a tap slipping 10 px on the first pin still
  closing, the tip after Terug twice, the ring and
  the band landing on a pin lifted 0.4 from it, 6-7 #4, #6, #7 and #9 by one drag bowed 0.15 and the kite lifted and
  carried on to their win cards, and a diamond with a corner too many fixed by one tap on the orange pin
  (`shots/elastiek-los-*`).
- Smoke (`tests/smoke.py elastiek`, the flag forced on): `elastiek_hidden`, `elastiek_flow`, `elastiek_rounds`,
  `elastiek_diagonals` (`tests/smoke.py elastiek-diagonals`: real touch at 390x844 and 768x1024 and a mouse)
  ([smoke coverage](../reference/smoke-coverage.md)); screenshots `shots/elastiek-*`.
