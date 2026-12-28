# Trekkerroute (Tractor Route)

A farm game in `web/games/trekker/` (id `trekker`, in Puzzels, ages 6 to 10): the fields and a move pure in `rules.js`
(tested, every field proved solvable), the drawings in `art.js`, the screens in `trekker.js`. Mark's mail of 26 Dec
2026: "Verder boerderij spelletjes.", and after the proposal "Bouw alle spellen, achter preview per spel." No timers,
nothing spoken, never wrong. All art is ours: the cow is Speelplek's farm cow (`speelplek/farm-art.js`); the dairy
(a big square sign of what it makes, never a round one: a circle with a slanted thing in it reads as "not allowed"),
the child (four looks with everyday hairstyles, waving, then cheering; no franchise, never "boys" or "girls" words),
the red cart and its loads (a milk churn, a wedge of cheese, an ice cream cone) are drawn in `art.js` in the same style
(the #28245c outline, the farm palette); an agy art review of the new art was applied.

Behind the release flag `trekker`: `true` since 27 Dec 2026 (Mark's mail of 27 Dec 2026, 22:32 CET, on the farm feedback mail: "De rest is leuk en mag live."); `'test'` (acceptance only, its home tile
with the red mark) from 26 Dec 2026 ([release flags](../reference/release-flags.md)). Off (a kill): no tile, no way in.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): lay the route through every gate and the stops in order, around stones and ponds.
- **Secondary:** Cognitive flexibility (EF): Stap terug and a new way when a stop gets cut off.

## Playing

Mark's feedback on the first version (mail of 26 Dec 2026): "Ok, maar meer te halen? Boer rijdt langs koe om te melken
naar de fabriek/schuur om kaas te maken? Of ijs? En dan naar blij kindje?" So every route tells that story.

- A field seen from above: the tractor on a patch of straw, three stops (the cow; the little dairy, a kaasmakerij or an
  ijsmakerij, its sign showing which; a child waiting at the end), gates (hekjes) from 5 by 5 up and things in the way
  (a stone, a pond, a tree, in turn). The child lays the tractor's route square by square, up, down, left or right: by a
  finger sliding over the squares, a tap on the next square, or the arrow keys. Never through a thing, never over its own
  track, through every gate (it opens, with a tick), and the stops in their order: first the cow (the milk can goes on
  the cart behind the tractor), then the dairy (the load becomes cheese or ice cream), then the child (it cheers, holding
  the cheese or the ice cream up; the tractor waits on the square before it). The child only once every gate is done
  ("Eerst nog door alle hekjes, dan naar het kind").
- **The order rule: a stop that is not its turn yet is closed.** A move onto it changes nothing and the line says which
  comes first ("Eerst naar de koe, om melk te halen.", "Eerst de melk naar de kaasmakerij."), the same calm way the
  barn used to wait for the gates. Why closed and not "just a square to drive over": the route never crosses itself, so a
  stop driven over too early could never be visited again, and the field would be a silent dead end a 6-year-old cannot
  see. Closed, every square a child can step on keeps the field finishable as far as the order goes, and the rule is one
  sentence on the how-to card ("de volgende stop gaat pas open als de vorige klaar is").
- Where to go now sits on a soft gold square with a dashed ring: the gates not passed yet and the next stop; a later
  stop has none. Every stop carries its number (1, 2, 3) top left, a green tick once made. A strip over the field shows
  the three stops in order with the same numbers (made ones with a tick on soft green, the next on gold, later ones
  waiting on soft grey); on a screen lower than 700 px only the line says it. The how-to card shows that strip with the
  milk and the cheese between the stops; the home tile is the tractor pulling its cart with the milk churn. The line always names the next stop and, with gates left, how many
  ("Breng de melk naar de kaasmakerij. Hekjes nog te gaan: 2.").
- A tap on the track goes back to that square (the load goes back with it); Stap terug goes back one, Opnieuw starts
  again.
- After every move the game looks ahead (`ahead`): first the quick check (`stillOpen`: the next stop cut off, or only
  reachable past a later, closed stop; a gate or a stop cut off), then a short search (`solve`, the stops in order, at most
  `LOOK_LIMIT` = 20000 steps, a few tens of milliseconds on a phone; the quick check alone missed about a quarter of the
  real dead ends, the review of #616). When either is sure the route can no longer be finished, Stap terug glows by
  itself and the line says so: never a dead end. The bulb uses what was found: it rings the next square of a way that
  works, or makes Stap terug glow when the route has to go back first. When the search stopped at its limit (not sure;
  only on big fields, rarely) the bulb gives a calm "Lastig! Probeer eens een stapje terug." and makes Stap terug glow,
  never counted as a hint (no star for it).
- A square the tractor cannot reach yet snaps to the nearest square it can take only when it is too far away; a tap on a
  thing, a closed stop or the child before the gates says why instead. A closed stop's name says so too ("de
  kaasmakerij, stop 2, nog dicht").
- Stars count hints only: three without, two with one, one with more.
- Four sizes, harder each time: 4 by 4 with the three stops, no gates and 2 things (6-7), 5 by 5 with one gate and 4
  (7-8), 6 by 6 with two and 8 (8-9), 7 by 7 with three and 11 (9-10); six fields each, cheese in the odd rounds and
  ice cream in the even ones. The child has four looks (skin, hair, shirt), one per field.

## How a field is made

`generate`: a random route that never crosses itself is laid first (a depth-first walk over half to three quarters of
the squares, backing up when it runs into itself), its first square is the start; the stops go on it in order: the cow
in its first part (never the first step), the dairy past the middle (at least two squares after the cow and two before
the end), the child on its last square; the gates on that route, spread along it, never next to the start or the child
and never on a stop; the things go only beside it, the squares next to the route first (they close short cuts). So every
field has at least that way through, with the stops in order; often there are more.

## Ids and saves

The story fields have new ids, `s1-1` to `s4-6` (tiers `s1` to `s4`). The first version (`t1-1` to `t4-6`: a route through
gates to a barn) was on acceptance only, for a day; its stars stay in a save untouched and are never shown again, so an id
never changes meaning (AGENTS.md). `lastTier` now holds an `s` tier.

## Screen readers and keyboard

Every square is a button named by row, column and what is on it ("Rij 2, vak 3: een hekje", "de koe, melk opgehaald",
"de trekker, met melk", "een kind dat wacht"); the strip of stops is a picture only (`aria-hidden`), the line says the
same; only the tractor's square is
in the tab order, and the arrow keys drive it (the focus stays on the tractor). The field is a group whose name says
how; the line (`#tw-say`) is a live region; Voorlezen reads it when a grown-up turned it on.

## Free part

Every field for 6-7 (`s1`). The bigger fields with the full version (`meta.isLocked`), folded under the free ones.

## Saved

Under `games.trekker`: stars per field (`recordStars`, only up), `howSeen`, `lastTier`.

## Completability

`tests/trekker.test.js` checks `stillOpen` against a search of its own that never uses it (`solve` prunes with it, so it
cannot check it): on 150 fields per tier for 6-9 with random routes, wherever `stillOpen` says no there is no way; and that
`ahead` calls a route stuck exactly when that search finds no way. `tests/trekker.solvable.test.js`: every menu field and 300 generated fields per size are solved, the solver's route
replayed with the game's own `move` (which keeps a stop closed until its turn) and ending `done`, the stops made one at a
time in their order; the route each field was made from works too, and the hint at the start is its first step.

## Smoke parts

`trekker` (`tests/smoke.py trekker`): off no tile; the tile in Puzzels, the bigger fields locked offering only OK, s1-1
after its how-to card with the strip of stops on screen (a tap on a thing moves nothing, a tap on a closed stop moves
nothing and the line says which comes first, half the route by a real finger sliding, the rest by taps one at a time with
the load checked after each: nothing, the milk after the cow (the tractor's name says so), the cheese after the dairy,
the cheering child; a step back by tapping the track, the hint, the end card with 2 stars), s4-1 driven only by the arrow
keys, a dead end making Stap terug glow, axe, 320x568 with every square 44 px or more up to 6 by 6.
