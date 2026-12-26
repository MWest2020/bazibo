# Trekkerroute (Tractor Route)

A farm game in `web/games/trekker/` (id `trekker`, in Puzzels, ages 6 to 10): the fields and a move pure in `rules.js`
(tested, every field proved solvable), the drawings in `art.js`, the screens in `trekker.js`. Mark's mail of 26 Dec
2026: "Verder boerderij spelletjes.", and after the proposal "Bouw alle spellen, achter preview per spel." No timers,
nothing spoken, never wrong.

Behind the release flag `trekker`: `'test'` (acceptance only) since 26 Dec 2026, its home tile with the red mark
([release flags](../reference/release-flags.md)). Off: no tile, no way in.

## Playing

- A field seen from above: the tractor, the barn, gates (hekjes) and things in the way (a stone, a pond, a tree, in
  turn). The child lays the tractor's route square by square, up, down, left or right: by a finger sliding over the
  squares, a tap on the next square, or the arrow keys. Never through a thing, never over its own track, through every
  gate (it opens, with a tick), and into the barn; the barn only once every gate is done ("Eerst nog door alle
  hekjes").
- A tap on the track goes back to that square; Stap terug goes back one, Opnieuw starts again.
- The bulb rings the next square of a way that works from here (`solve`), or makes Stap terug glow when the route has
  to go back first. When the route can no longer be finished (`stillOpen`: a gate or the barn cut off), Stap terug glows
  by itself and the line says so: never a dead end.
- Stars count hints only: three without, two with one, one with more.
- Four sizes: 4 by 4 with one gate and 2 things (6-7), 5 by 5 with two and 4 (7-8), 6 by 6 with three and 8 (8-9),
  7 by 7 with four and 11 (9-10); six fields each.

## How a field is made

`generate`: a random route that never crosses itself is laid first (a depth-first walk over half to three quarters of
the squares, backing up when it runs into itself), its first square is the start and its last the barn; the gates go on
that route, spread along it and never next to the start or the barn; the things go only beside it, the squares next to
the route first (they close short cuts). So every field has at least that way through; often there are more.

## Screen readers and keyboard

Every square is a button named by row, column and what is on it ("Rij 2, vak 3: een hekje"); only the tractor's square is
in the tab order, and the arrow keys drive it (the focus stays on the tractor). The field is a group whose name says
how; the line (`#tw-say`) is a live region; Voorlezen reads it when a grown-up turned it on.

## Free part

Every field for 6-7. The bigger fields with the full version (`meta.isLocked`), folded under the free ones.

## Saved

Under `games.trekker`: stars per field (`recordStars`, only up), `howSeen`, `lastTier`.

## Completability

`tests/trekker.solvable.test.js`: every menu field and 300 generated fields per size are solved, the solver's route
replayed with the game's own `move` and ending `done`, and the route each field was made from works too.

## Smoke parts

`trekker` (`tests/smoke.py trekker`): off no tile; the tile in Puzzels, the bigger fields locked offering only OK, t1-1
after its how-to card (a tap on a thing moves nothing, half the route by a real finger sliding, the rest by taps, a step
back by tapping the track, the hint, the end card with 2 stars), t4-1 driven only by the arrow keys, a dead end making
Stap terug glow, axe, 320x568 with every square 44 px or more up to 6 by 6.
