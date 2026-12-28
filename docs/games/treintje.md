# Treintje (Train Tracks)

A path puzzle of our own, in `web/games/treintje/` (id `treintje`; ages 3-10). The child drags one
railway with a finger from station 1 through every square exactly once, past the numbered stations
in order; the last station is the last square. Then the little train (a locomotive and two wagons,
drawn in code) rides the track to the last station. Nothing is ever wrong and there are no timers:
a step that is not allowed simply does not happen, and a short line says why. Nothing is spoken.

- Only random puzzles, per age: the menu is three age cards, each an endless stream. 3-5: 4x4, 4 to
  6 stations, 2 single fences (free). 6-7: 5x5 or 6x6, 5 to 11 stations, 3 or 4 fence pieces in walls
  of up to two. 8-10: 6x6 or 7x7 with 5 or 7 fence pieces in walls of up to three, and as few
  stations as keep it unique (full version).
- **Walls** (Mark, 1 Dec 2026: "trains needs walls"; read as an improvement to this game, as he
  confirmed the same day): every age has fences now, like the walls in the path puzzles his youngest
  knows. A fence is a straight wall of 1 to `wallLen` pieces on the lines between squares, always
  across two squares the railway does not join, so it never blocks the one way through; it rules
  other ways out, which makes a puzzle need fewer stations and gives the child something to steer
  around. No square borders two walls, and no two walls stand end to end in one line (they would read
  as one longer wall). The board's edge already stops the track. A drag into a fence lays nothing:
  the fence shakes a little and the line says "Daar staat een hekje." (no shake with reduced motion).
- Every puzzle has exactly one solution: `generate.js` (pure, seeded) makes a random path through
  every square, puts fences beside it and stations on it and proves with a budgeted solver that there is
  only one way, then takes stations away while it stays so. Made in the shell's worker, one ahead.
- **Can a child always finish?** (Mark, 1 Dec 2026: "veel zijn nu onmogelijk op te lossen".)
  `check.js` has no rules of its own: `solve` searches a way through asking only the game's
  `whyNot` (the function every finger goes through), and `problems` checks the stations, every fence
  (between neighbours, never across the railway, never shutting a square in) and lays the solution
  square by square with `step`. `makePuzzle` runs `problems` on every puzzle it makes, as a safety
  net (`placeWalls` already keeps every fence off the railway, so it has never changed a puzzle).
  `tests/treintje.solvable.test.js` (the completability proof) solves 500 more seeds per age with `solve` (it finds the generator's one way each time), and the
  smoke test lays a walled puzzle of every age by one finger (`treintje_walls`). Over 15,000 random
  seeds and in the browser, no unsolvable puzzle was found: Mark's report was not reproduced
  (issue #150 asks for the puzzle). A step that does not happen always says why now: a fast finger
  over a fence (or a corner with both sides blocked) names the fence and shakes it, where it used
  to say nothing.
- **Never lost without knowing** (Mark, 3 Dec 2026: "treintje op de latere leeftijd heeft dezelfde
  bug met de muurtjes ... games moeten altijd uitspeelbaar zijn"). Still no puzzle that cannot be
  finished, but a step the rules allow can leave a track that can never get round: a square cut off
  behind it, very often beside a fence. On 6x6 and 7x7 a child could lay 20 to 30 more squares,
  every one allowed, before getting stuck, with nothing saying so (8-10 seed 1: 36, 29, then up to 22
  beside the fence 21-22 is already lost; 22 more squares go on from there). Now, when the finger
  lets go (or after a key), `check.goodUpTo` says how much of the track can stay (`solve` from the
  track, then halving), an orange ring marks the square to take it back to and the line says
  "Zo komt het spoor niet rond. Haal het terug tot het oranje rondje."; a tap on the ring (or
  dragging back) takes it back and the ring goes. A few ms on a phone (at most a few thousand search
  steps). `tests/treintje.solvable.test.js` lets random children play every age and checks the ring
  is exactly right from every track they lay (one square more could not stay; a plain search with no
  cuts agrees on the small boards) and that the finger finishes it from there; the smoke test does
  the 8-10 seed 1 case by a real finger. `SOLVABLE_SEEDS=5000` for a bigger run.
- What a finger means is pure in `rules.js`: dragging on lays track, dragging back takes it back, a
  tap on the track takes it back to there; a fast finger walks the squares in between. Squares are
  44 px or more on every screen. "Andere puzzel" gives a new puzzle of the same age.
- Saved under `games.treintje`: puzzles solved per age, the how-to cards seen and the last age.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): lay one track through every square, past the stations in order.
- **Secondary:** Cognitive flexibility (EF): when the way runs into a dead end, go back and find another.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Treintje (Train Tracks, id `treintje`; Mark, 25 Nov 2026): a path puzzle of our own. The child lays ONE railway with a
finger that starts on station 1, goes through every square exactly once and passes the numbered
stations in order (the last station is the last square); then the little train (a locomotive and two
wagons, side view) rides it to the last station. Never use the names "Zip", "Zip Unlimited",
"LinkedIn" or any LinkedIn game name (code, strings, store texts) and never copy their look: grass
squares, a railway with sleepers and rails, round station signs and wooden fences, all drawn in code
(`art.js`). Only random puzzles, per age (Mark: "per leeftijd enkel een randomized versie"); the menu
is three age cards, each an endless stream. The puzzles come from `generate.js` (pure, seeded; in the
shell's worker through `random.js`, one made ahead while the child plays): a random Hamiltonian path
by backbiting, fences in every age (Mark, 1 Dec 2026: "trains need walls"; `placeWalls`: straight walls of 1 to the age's `wallLen` pieces along one grid line, across squares the railway does not join, no square beside two walls, never two walls end to end in a line), stations about every
second square, a solver (`countSolutions`: parity, dead ends and connectivity pruning, a node budget
per count and per puzzle) that adds a station where another way differs until there is one way only,
then takes stations away while it stays unique down to `keep`. `AGES` (tuned for fun): 3-5 4x4
with 2 single fences, 4 to 6 stations (enough to show the way); 6-7 5x5 with 3 or 6x6 with 4 fence
pieces (walls of up to 2), at least 5 stations; 8-10 6x6 with 5 or 7x7 with 7 pieces (walls of up to
3), as few stations as stay unique (about 4 to 13). Tested in
`tests/treintje.test.js` over 200 seeds per age: solvable, exactly one way (checked again without a
budget), the age's sizes and its exact fence count, every fence off the way through, no square beside two
fences, every wall straight and at most `wallLen`, within `PUZZLE_BUDGET` and in time. Can a child always finish (Mark, 1 Dec 2026: "veel zijn nu onmogelijk op te lossen")? `check.js` answers with the game's own rules: `solve` searches a way through with `whyNot` only (never the stored solution), `problems` checks the stations, every fence (between neighbours, never across the railway, never shutting a square in) and lays the solution square by square with `step`; `makePuzzle` runs `problems` on every puzzle (a fence that would block is dropped; a failing puzzle becomes the railway with every square a station, never seen). When the finger lets go, `check.js`'s `goodUpTo` says how much of the track can still get round; if not all of it, an orange ring marks the square to take it back to (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn": an allowed step beside a fence could leave a track that never gets round, 20+ squares before the child got stuck). The completability proof is `tests/treintje.solvable.test.js`: 500 more seeds per age (`SOLVABLE_SEEDS` for more), random children's tracks with the ring checked exactly and finished from there (the checker finds the generator's one way, never past a fence), a fence across the only way and a fenced-in square, the old 8-10 age card (a fence across its own track) as a regression, and every fence drawn on the side its two squares share. The rules and what a finger means are
pure in `rules.js` (tested): a step only to a side neighbour, never through a fence, never onto track,
a station only in its turn, the last station only as the last square (`whyNot`); dragging back onto
the square before the end takes one back, a finger put down on the track takes it back to there
(`pressAt`), a fast finger walks the squares in between and across a corner (`dragAlong`), only
points well inside a square count (`cellsOnMove`, so a finger on a line between squares does not
flicker). Nothing is ever wrong and there are no timers: a step that is not allowed just does not
happen (into a fence: the fences beside the track's end shake, `.tj-fence.bump`, still with reduced motion), with a short line why ("Eerst station 3!", made from the path after the move, so a fast move
over station 2 onto station 4 names 3; a new puzzle clears it). "Andere puzzel" (the round arrow in
the HUD; at the bottom of the HUD column on short sideways phones, away from the back button) gives
a new puzzle of the same age at any time: nothing is counted or lost by it, there is nothing to
gain by it either. Pointer events on the whole board with
`touch-action: none`; squares 44 px or more on every screen (88 at most), the HUD a column on short
sideways phones. No voice; the shell's `plink` at a station and `chime` at the end. Free: ages 3-5
(`meta.freeAges`); 6-7 and 8-10 in the full version. Saved: puzzles solved per age (`random`,
`recordRandomSolved`), `howSeen` and `lastAge` (all shapes `sanitizePayload` already knows; tested).
