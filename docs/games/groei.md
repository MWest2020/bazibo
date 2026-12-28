# Groeitegels (Grow Tiles)

A calm sliding board of our own (Mark's mails of 17 Dec 2026, 22:07 and 22:22: an easy merge-tiles game for kids, a
gentle version of the number-merge idea, never losable for the youngest, with undo, our own name and look), in
`web/games/groei/` (id `groei`, ages 3-10, in Puzzels right after Mollentuin; the rules in `rules.js`, pure and
tested; every drawing in code in `art.js`; the screens in `groei.js`). Behind the release flag `groei` (`'test'`).

A swipe across the board (or one of the four big arrow buttons, or an arrow key) slides every tile that way, as far
as it goes. Two tiles of the same stage that meet become one tile of the next stage; a tile grows once per slide.
After every slide that moved something, one new tile grows on an empty square. The round is done when a tile
reaches the age's goal (shown at the top: "Maak:" and the goal tile).

- 3-5 (free): 3 by 3, dots instead of numbers: a round pebble with 1 dot, a leaf with 2, a bud with 4 and a flower
  with 8 (the goal). Every stage has its own shape and colour. Never stuck: the new tile goes where a slide stays
  possible, and on the last empty square a tile that would leave no slide takes the stage of a neighbour instead, so
  two tiles can always meet. Always three stars.
- 6-7: 4 by 4 with numbers 1, 2, 4, ... up to 64; 8-10: up to 256 (about 70 and 260 slides; full version). A new
  tile is a 1, now and then a 2. The board can fill up: then a calm card ("Even kijken": the board is full, take a
  step back and pick another way, or start again) with Stap terug first, and Stap terug glows orange on the screen.
  Never an end, never "game over". Stars count only the steps taken back (none 3, up to three 2, more 1).
- **Vrij spelen** (Mark, 19 Dec 2026: "moet ook een vrije modus hebben die oneindig doorgaat"): a card of its own under
  the ages, free (like Elastiekjesbord's Vrij spelen): 4 by 4 with numbers, no goal, no stars, no win card; at the top
  "Grootste:" and the biggest tile instead of "Maak:". It never gets stuck: when the new tile on the last empty square
  would leave no slide, no tile grows that time and the square stays empty, so a tile can always slide into it. No
  present of a big tile (3-5's neighbour rule would hand out ever bigger ones on a full board): the numbers grow only by
  the child's own merges. Stap terug and Nieuw bord as everywhere; the board is kept while the app is open (Verder
  spelen), nothing of it is saved and it is never the last age. Its own how-to card (`howSeen.vrij`). Past 512 the
  stages get five more colours (apricot, mint, coral, slate, sand), then go round again; long numbers get smaller
  (`135 / digits`) so they always fit the tile.
- Stap terug: every slide can be taken back, as often as you like. The random source is part of the board, so a
  slide taken back and done again grows the same tile; another slide may grow another.
- Never called by or drawn like any existing number-merge game: no beige-and-orange numbered tiles, no number in the
  name, numbers starting at 1, the 3-5 board in dots and growing shapes, calm colours per stage.
- The board is one picture for a screen reader (`role="img"`, every row named after every slide) with a live line
  ("Samen! Nu 4 stippen."); the four arrows and Stap terug (an arrow back, named Stap terug) are real buttons of 68 by 56 px under the board, with the goal beside Omhoog; they act on pointerup (a tap right after a swipe never gets lost) and on a click without a pointer; the arrow keys slide too.
  Tiles glide (0.14 s) and a new one grows in; with reduced motion nothing moves.
- No timers, no voice; the shell's sounds. "Nieuw bord" at any time; the board in hand is kept while the app is open
  (Verder spelen).
- Saved under `games.groei`: boards finished per age (`random`), the how-to cards seen (`howSeen`: `a3`, and `a6`
  for both number ages) and the last age (`lastAge`).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): slide the whole board so two the same meet, and keep room to grow.
- **Secondary:** Number sense: dots to a flower for 3-5, doubling to 64 and 256 later.

## Rules and internals

- `rules.js`: `TIERS` (size, goal stage, pips, the chance of a 2, gentle; `vrij` with `goal: Infinity` and `endless`,
  `FREE_ID`, not in `TIER_IDS`), `slideCells` (the slide, each tile keeps
  its id so it can glide; `merges` names the tile that goes), `spawn` (the new tile: where a slide stays possible if
  it can; for the gentle tier on the last square a neighbour's lowest stage), `move` (slide, then the new tile, the
  goal ends the round without one), `canMove`, `stuck`, `hint` (the helper the tests use: keeps the biggest tile in a
  corner, one slide ahead), `starsFor`. The random source (`step`, mulberry32) lives in the state.
- `groei.js`: the menu (three age cards, 6-7 and 8-10 folded behind the full version), the board (empty squares and
  tile elements keyed by id, placed with `transform`), the swipe (24 px, `touch-action: none` on the board's box,
  handled on pointerup), the arrows and keys, Stap terug (the history of states), the full card, the win card.
- Free: 3-5. Locked ages offer the full version through `offerUnlock`.

## Tests

- `tests/groei.test.js`: the slide (as far as it goes, a merge once per slide, ids kept), the new game and the new
  tile, the same tile after a step back, the goal, the gentle tile of 3-5, stars, the helper, the art (a colour per
  stage, four 3-5 shapes, the dots, no beige look, no franchise name), no loss words in five languages, the free part
  and a transfer.
- `tests/groei.solvable.test.js` (completability): 3-5 is never stuck for 2000 children sliding at random, and each
  of them grows the flower; Vrij spelen is never stuck or over for 200 children sliding at random 3000 times each and
  for the helper over 2500 slides, and grows nothing huge by itself; every age reaches its goal on every seed tried (400 / 120 / 40; `SOLVABLE_SEEDS` for
  more) by a helper who follows `hint` and takes a step back when the board is full.
- Smoke (`tests/smoke.py groei`, the flag forced on): `groei_hidden` (no tile and no way in while the flag is off),
  `groei_flow` (390x844 by real swipes and taps: the tile in Puzzels after Mollentuin, the menu with 6-7 and 8-10
  folded offering only OK, the how-to card, a swipe, an arrow, Stap terug, a slide that moves nothing, played to the
  flower and the win card, saved, Nog een bord, Verder spelen; Vrij spelen free, a board one square from full that
  goes on, 40 more slides; axe on the menu, the board, the win card and Vrij spelen),
  `groei_more` (the full version: a 6-7 board, a full board's card with the glowing Stap terug and its way back,
  8-10's board; the layouts at 320x568, 390x844 in English, 844x390 and 768x1024, dark; `shots/groei-*`).

## Art

All ours, drawn in code (`art.js`): the stages' shapes and colours, the dots, the numerals in one ink, the empty
squares, the arrows, Stap terug, the age pictures, the how-to picture and the home tile (`tools/gen-tile-art.mjs`).
