# Picturedoku

A sudoku with pictures, in `web/games/picturedoku/` (rules in `rules.js`, pictures drawn as SVG
in `art.js`, the screen in `picturedoku.js`).

- Every picture once in every row, column and box. 4×4 with 2×2 boxes (ages 3-6, pictures only:
  apple, banana, grapes, carrot), 6×6 with 2×3 boxes (6-8), 9×9 with 3×3 boxes (8-10). The nine
  pictures differ by shape and colour; on 6×6 and 9×9 a button switches to numbers.
- Tap a square, then a picture in the palette; or (from 6×6) pick a picture first and tap empty
  squares with it: the picture lifts with a pulsing ring and the board's edge turns gold. A picture
  tap never changes a filled square the child did not just choose (`input.js`, tested): tapping
  another picture only switches the armed one, and a filled square tapped while armed is chosen,
  so the next picture replaces it on purpose. After a placement nothing stays chosen. On 4×4 a
  picture tapped without a square makes the empty squares wiggle. Fixed pictures sit on a lilac
  plate. Pencil notes (from 6×6), an eraser and undo. A clash
  outlines both pictures in red, tints the row, column or box and lights up the rule's picture.
- A hint takes out a wrong picture, or fills a square (one where only one picture fits, when
  there is one): unlimited on 4×4, 3 on 6×6 and 9×9. Stars: 3 without hints, 2 with one, 1
  with more. A solved board hops and chimes; every picture has its own soft note.
- 60 puzzles in `puzzles.json` (and three starters for the flag `'picturedoku-4plus'`, [below](#from-4-picturedoku-4plus)), made by `npm run puzzles` (`tools/gen-picturedoku.mjs`,
  seeded): each has exactly one solution and can be solved with singles only (no guessing);
  within a size they go from easy to hard (fewer pictures to start with). `npm test` solves them
  all again. 10 are free, the easiest of every size (4 / 4 / 2).

**A fresh puzzle once the levels are done?** (Mark's mail of 8 Dec 2026: "als elke keer een andere
puzzel zou als je de levels hebt uitgespeeld de default moeten zijn", built first for the word games, see
[Woordzoeker](woordzoeker.md)). Asked in issue #269 whether Picturedoku should do it too, also for free, Mark answered
"Doe maar" (reply to the digest, 14 Dec 2026). With the release flag `'doku-meer'` (live since Mark's "alles mag live" (15 Dec 2026);
shared with Dogudoku): once every free puzzle of a size has stars, that
size's random card opens without the full version (`freeSizeDone` in `web/js/random.js`), and the win card of a free
puzzle of that size offers "Nog een" (`random.new`) first. Every size has free puzzles, so each can open this way; the
puzzles themselves are the same on-device generator as the full version's endless play (`tests/picturedoku.solvable.test.js`
covers it). Off: the random cards stay the full version's. Tests: `tests/doku-meer.test.js`; smoke `doku_meer`.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): sudoku with pictures: apply the row, column and box rules to find each square.
- **Secondary:** Working memory (EF): hold the pictures already in a row and column in mind.

## From 4 ('picturedoku-4plus')

The default announced to Mark in the digest of 17 Dec 2026, "build as preview": Picturedoku for 4 and older, with a
gentler start. Behind the release flag `'picturedoku-4plus'` (`'test'` from 17 Dec 2026: on acceptance and the PR
previews only, until his "live"; [release flags](../reference/release-flags.md)):

- The game is for 4-10 (`FLAG_AGES` in `web/js/ages.js`, `gameAges`; `GAME_AGES` and README.md's table keep 3-10, what
  players have now). With Leeftijden at 3-5 the tile still shows (4 is in that band), its list from the 4×4.
- The 4×4 heading says "vanaf 4 jaar" (`AGE_4PLUS` in `rules.js`, the existing `pdoku.age` string in all five
  languages); 6×6 and 9×9 keep 6 and 8.
- Three very easy 4×4 starters come first in the 4×4 list: 14, 13 and 12 starting pictures (2, 3 and 4 empty squares),
  each with one solution and singles only, all free. They are made by `npm run puzzles` (`STARTERS` in
  `tools/gen-picturedoku.mjs`, their own seed) and stand at the end of `puzzles.json` with new ids 61-63 and
  `starter: true`, so the 60 puzzles keep their ids, content and order byte for byte and every star in a save stays with
  its puzzle. `shownPuzzles` in `rules.js` puts them first with the flag on and leaves them out with it off.
- The list numbers the puzzles by their place: with the flag off that is their id, as before; with it on the starters
  are 1-3 and the old 1 shows as 4. The save and `data-puzzle` keep the id.
- The free part with the flag on: 13 of 63 (the starters, then the same ten as before); the offer line counts the list
  it shows ("In de gratis versie zitten 13 puzzels, de volledige versie heeft er 63"). Off: 10 of 60 (`meta.free`).
  `doku-meer` keeps counting the old free ten for the 4×4 random card, so a card that was open never closes.
- Off: everything as before (3-10, "vanaf 3 jaar", the 60 puzzles, 10 free).
- Tests: `tests/picturedoku-4plus.test.js` (flag, starters, order, free count, ages); the starters are in
  `tests/picturedoku.solvable.test.js` with every other puzzle. Smoke part `picturedoku-4plus` (flag on and off); the
  other Picturedoku parts run with it off (`DEFAULTS_OFF` in `tests/smoke.py`).

On "live": README.md's ages and puzzle count, `GAME_AGES.picturedoku` `[4, 10]`, the store texts with the next store
release.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

**When you change things:** Dogudoku's rules go in `web/games/dogudoku/rules.js` with a test;
puzzles only through `npm run puzzles` (`tools/gen-dogudoku.mjs`; `npm test` fails if
`puzzles.json` differs from what it generates, or if a puzzle has more than one solution). Its
dogs must never look like cats (floppy or rounded ears only). Both doku games are always
finishable (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): a picture or puppy can break
no rule and still not be the one solution's, and with the hints used up nothing said what to take
away. When no rule is broken but a square has nothing left (Picturedoku, `stuckCells`) or a row,
column or colour that needs a puppy has no free square (Dogudoku, `stuckMarks`: crosses count),
the marks to take away get an orange ring (Picturedoku: the pictures that are not the solution's;
Dogudoku: the puppies that are not, and every cross in a shut row, column or colour, so crossing
a row never points at the solution's square for free), the line (dark orange, not the clash's red)
says to take them away, and the cells' labels say so too. The proofs are
`tests/picturedoku.solvable.test.js` and `tests/dogudoku.solvable.test.js`: every committed and
random puzzle played to the win by the game's own taps, random children with the ring checked
exactly on every move, and a child who only keeps the rules always ending at the win or the ring.
Picturedoku the same way:
`web/games/picturedoku/rules.js` with a test, what a tap does in `input.js` with a test (a picture
tap never changes a filled square the child did not just choose), puzzles through `tools/gen-picturedoku.mjs` (also
`npm run puzzles`; every puzzle unique and solvable with singles only); its pictures must stay
different by shape and colour.

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the fish's tail is joined to its body and its back fin sits behind it (also Slangetje and Vier op een rij).

## Willekeurig per age (`picturedoku-willekeurig`)

Behind the release flag `'picturedoku-willekeurig'` (`true` since 23 Dec 2026, Mark's mail of 23 Dec 2026, 13:47, on the digest: "bazibo alles live."; `'test'` from 22 Dec 2026; the design round of 22 Dec 2026, [puzzles for the
youngest](../plans/designs-2026-12.md#4-puzzles-for-the-youngest); Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook
voor de jongste, nu zijn ze alleen 8+"), as Kralenketting's `'kralen-willekeurig'`: each size's Willekeurig card goes to the end of its puzzles and is named by its age ("Willekeurig · 3-5" or "4-5" with `'picturedoku-4plus'`, 6-7, 8-10). The 4×4's is a very easy 4×4 for the youngest (`RANDOM_TIERS` `'s4e'` in `generate.js`: 13 to 11 pictures given, 3 to 5 squares to fill, one solution reached by singles) and is open like the free 4×4s; the 6×6's and 9×9's open as before (full version, or once the free puzzles of the size have stars with `'doku-meer'`). Off: exactly as before.
Tests `tests/willekeurig.test.js`; smoke part `willekeurig`.
