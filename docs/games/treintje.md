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
- What a finger means is pure in `rules.js`: dragging on lays track, dragging back takes it back, a
  tap on the track takes it back to there; a fast finger walks the squares in between. Squares are
  44 px or more on every screen. "Andere puzzel" gives a new puzzle of the same age.
- Saved under `games.treintje`: puzzles solved per age, the how-to cards seen and the last age.
