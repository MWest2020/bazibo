# Schuifpuzzel (Sliding Puzzle)

A calm sliding puzzle of our own (Mark's mail of 17 Dec 2026, 22:07: "Schuifpuzzel"), in `web/games/schuif/` (id
`schuif`, ages 3-10, in Puzzels right after Legpuzzel; the rules in `rules.js`, pure and tested; the drawings in code in
`art.js`; the screens in `schuif.js`). One of our own pictures (Legpuzzel's scenes, `web/games/legpuzzel/pictures.js`,
with their names) is cut into 3 by 3 or 4 by 4 squares, one place empty. The child slides the squares back until the
picture is whole. Behind the release flag `schuif`: `'test'` (acceptance only) from 17 Dec 2026, `true` since Mark's mail of 22 Dec 2026
("Woordpuzzels idd leuk! Live . Schuifpuzzels live").

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): plan which square to slide so the picture comes home.
- **Secondary:** Working memory (EF): hold the whole picture in mind (the eye shows it, free).

## How it plays

- The menu: "Hoe oud ben je?" with three age cards (3-5 chosen by default and free; 6-7 and 8-10 in the fold of the
  full version), then "Kies een plaatje" with the eight pictures. A picture starts a puzzle at the chosen age.
- A tap on a square next to the empty place slides it in. A tap on a square further along the same row or column
  slides the squares between along with it. A tap on a square that is not in line with the empty place does nothing
  (a soft boop, never a "wrong"). The arrow keys slide the square on that side of the empty place into it; every
  place is a button with its name ("Stukje 5, rij 2 plek 1, kan schuiven"), and a screen reader hears what slid.
- The eye (`#sf-peek`) shows the whole picture over the board, free and as often as wanted; a tap on the picture, or
  the eye again, puts the pieces back. Nothing moves while it shows.
- The light bulb (`#sf-hint`) rings the next square of a sure way home in orange (as Treintje and Mollentuin do); the
  line says to slide it. The ring follows the way until that square is slid. The help never runs out.
- Cijfertjes (`#sf-nums`): little numbers in the corners, on by default only on the 4 by 4 board; the choice is kept
  per age.
- Opnieuw schudden (the round arrow in the bar) gives a new shuffle of the same picture at any time.
- When the picture is whole the last piece fills the empty place, a chime, then the end card: Nog een keer (a new
  shuffle of the same picture) or Ander plaatje (the menu).
- 3-5: 3 by 3, shuffled a little (the shortest way home 5 to 9 moves). 6-7: 3 by 3, shuffled far (14 to 31 moves).
  8-10: 4 by 4 with little numbers (a walk of 160 moves from the whole picture, far enough apart). Each age is an
  endless stream of shuffles.
- No timers, no move counter, no voice; the shell's sounds.

## Rules and internals

- `rules.js` is pure: the board is an array of numbers (1 to w*h-1, the gap 0); `slide` moves a whole row or column
  toward the gap and returns the single steps; `step`, `walk`, `keyTarget`.
- Every shuffle is solvable: `makePuzzle(age, seed)` walks legal moves from the solved picture (never straight back),
  so it can always be slid back. `isSolvable(perm, w, h)` is the parity rule (odd width: the inversions even; even
  width: inversions plus the gap's row counted from the bottom odd); tests check it against every arrangement a
  breadth-first search reaches on 2x2, 2x3, 3x2 and 3x3 (exactly half of all), and against walks and single swaps on 4x4.
- The way home: on 3 by 3 `solve` (IDA* on the Manhattan distance with linear conflicts) gives the shortest way after
  every move (tested against breadth-first distances). On 4 by 4 the game keeps a sure way: the walk back of the
  shuffle; every move of the child either takes the way's next step off or puts its own undo in front
  (`afterSteps`), and `shorten` cuts every stretch that comes back to a board seen before (and asks `solve` with a
  small budget when the board is close). So the bulb always points somewhere that leads home.
- Stars count only the hints (`starsFor`): 3 without one, 2 with one or two, 1 with more. The eye is free. Moves and
  time never count. Never losable at any age: there is always a square that can slide, and the bulb always knows one.
- Completability (`tests/schuif.solvable.test.js`): for every age 120 seeds (`SOLVABLE_SEEDS` for more), each board
  solvable by parity, never solved already, within the age's distance (3x3), and finished by single real slides
  along the bulb's way; random children (60 taps anywhere) never lose the way home, and the way finishes the picture
  from wherever they are.
- Free part (`meta.js`): 3-5 (`freeAges`), every picture. 6-7 and 8-10 offer the full version through `offerUnlock`.
- The picture is one data: URL of the scene (`pictureSvg(id, 480, 480)`), set as each place's CSS background through
  `el.style` (the CSP allows `data:` images; no inline style attributes); a slide moves the pieces from their old
  places with a transform (none with reduced motion), the hint's ring stands still with reduced motion.
- Saved under `games.schuif`: puzzles finished per age (`random`, `recordRandomSolved`), the how-to cards seen
  (`howSeen`: `a3`, and `a6` for 6-7 and 8-10), the last age (`lastAge`) and the little numbers per age (`numbers`, an
  object of booleans, which `sanitizePayload` passes as it is). The puzzle in hand is kept while the app stays open
  (Verder spelen); the Android back button goes to the menu.
- Concepts only: a sliding puzzle is an old public idea; no franchise name or look, our own pictures and art.

## Tests

- `tests/schuif.test.js`: slides, keys, the parity rule against a search, the solver's shortest ways, the kept way
  on 4x4, `makePuzzle`, stars, meta, the drawings (no ids, `url(#)`, `<use>`, style or text), calm words in five
  languages, the save through `sanitizePayload`.
- `tests/schuif.solvable.test.js`: see above.
- Smoke (`tests/smoke.py schuif`, flag forced on; also `schuif-flow` and `schuif-layouts` alone): `schuif_hidden` no
  tile and no way in while the flag is off; `schuif_flow` at 390x844 under the real CSP by real taps from the tile in
  Puzzels (right after Legpuzzel) through the menu (axe), the how-to card, a known 3 by 3 (a square out of line moves
  nothing, the eye and back, the bulb's orange ring and its square slid, a row slid two at once), the rest along the
  bulb's way to the end card (2 stars; axe), saved, Nog een keer, an arrow key, Menu and Verder spelen, the Android
  back button; `schuif_layouts` every age at 320x568, 390x844 (English), 568x320, 844x390, 768x1024 (the real CSP)
  and 1280x800 (squares 44 px or more, tools 48 px or more and clear of the board, no sideways scroll, the little
  numbers only on 4 by 4), the 4 by 4 played to its end card by real taps at 390x844, and the dark look with axe
  (`shots/schuif-*`).
