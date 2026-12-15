# Dogudoku

A Queens / Star Battle puzzle with puppies, in `web/games/dogudoku/` (rules in `rules.js`,
pictures drawn as SVG in `art.js`, the screen in `dogudoku.js`).

- On every size: one puppy per row and per column, and puppies never touch, not even
  diagonally. 4×4 (ages 3-5) has bushes instead of colours and needs no reading; from 5×5 also
  one puppy per colour; 6×6 to 8×8 (ages 7-10) are the same rules on bigger boards.
- Tap a square: the youngest boards toggle a puppy; the others cycle empty, cross, puppy. Drag
  over empty squares to cross them. Auto-cross (optional, from 5×5) shows the squares a puppy
  rules out. A broken rule outlines the puppies in red and lights up the rule's picture.
- A hint marks one square that must be crossed or must get a puppy (unlimited on 4×4, 3 on 5×5,
  2 from 6×6). Stars: 3 without hints, 2 with one, 1 with more. A solved board hops and woofs.
- 60 puzzles in `puzzles.json`, made by `npm run puzzles` (`tools/gen-dogudoku.mjs`, seeded);
  every puzzle has exactly one solution and `npm test` solves them all again. 10 are free, the
  easiest of every size.

**A fresh puzzle once the levels are done?** (Mark's mail of 8 Dec 2026: "als elke keer een andere
puzzel zou als je de levels hebt uitgespeeld de default moeten zijn", built first for the word games, see
[Woordzoeker](woordzoeker.md)). Asked in issue #269 whether Dogudoku should do it too, also for free, Mark answered
"Doe maar" (reply to the digest, 14 Dec 2026). With the release flag `'doku-meer'` (live since Mark's "alles mag live" (15 Dec 2026);
shared with Picturedoku): once every free puzzle of a size has stars, that
size's random card opens without the full version (`freeSizeDone` in `web/js/random.js`), and the win card of a free
puzzle of that size offers "Nog een" (`random.new`) first. Every size has free puzzles, so each can open this way; the
puzzles themselves are the same on-device generator as the full version's endless play (`tests/dogudoku.solvable.test.js`
covers it). Off: the random cards stay the full version's. Tests: `tests/doku-meer.test.js`; smoke `doku_meer`.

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

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the beagle's blaze, the spaniel's patch and the poodle's top-knot no longer break the head's outline; the spaniel's top curls have their outline.
