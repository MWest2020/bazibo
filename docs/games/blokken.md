# Blokkenregen (Block Rain)

A falling-shapes puzzle of our own (Mark's idea of 1 Dec 2026, issue #136), in `web/games/blokken/`
(id `blokken`, ages 3-10; the rules in `rules.js`, pure and tested; every drawing in code in `art.js`;
the screens in `blokken.js`). Chunky cushion blocks in Bazibo's colours fall slowly into a narrow
well; one block of every shape has a little face (eyes open while it falls, happily asleep once it
has landed). A full row floats away. Never called by, or drawn like, any existing falling-blocks game:
our own name, our own shape set (twos and threes, the square and the long four, the chair and the
bridge of five; never the classic T, S, Z, L or J), no classic colour set and no music.

- Touch: a tap on the well turns the shape, a finger sliding sideways moves it square by square, a
  quick swipe down drops it. Four big buttons under the well (left, turn, right, drop) and the arrow
  keys do the same. A dashed shadow shows where the shape will land, a small box shows the next one.
- Calm and never lost: the fall is one row a second for every age and never speeds up (harder by the
  well and the shapes, never by speed); it stops on every card, on the menu and in the background.
  When a new shape has no room, the whole well gently empties ("Even opruimen…") and play goes on;
  only that costs a star.
- Per age, an endless stream of rounds: 3-5 a well of 6 by 10 with twos and threes and 5 rows to
  clear (free); 6-7 7 by 12 with the square and the chair too and 8 rows; 8-10 8 by 14 with the long
  four and the bridge too and 12 rows (full version).
- Shapes come from a seeded bag (each of the age's shapes once per bag), so no shape stays away for
  long. A careful player reaches the goal in every age (tested over 200 seeds per age).
- No voice; the shell's sounds (a tick per square, a soft thud, a chime for a row).
- Saved under `games.blokken`: rounds finished per age, the how-to card seen and the last age.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Spatial reasoning: turn and fit chunky shapes into the well.
- **Secondary:** Planning and problem solving (EF): choose where a shape goes before it lands, so a row can fill (one slow pace, nothing lost).

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Blokkenregen (Block Rain, id `blokken`; Mark, 1 Dec 2026, issue #136: "Tetris"): an original
falling-shapes puzzle. Never use the names "Tetris", "Tetromino" or any of its trademarks, its
seven-colour set, its 10x20 well or its music (code, strings, store texts). Our own shapes (`SHAPES`
in `rules.js`: twos and threes for 3-5, then the square, the long four, the five-square chair and
bridge; never the classic T, S, Z, L or J, tested), cushion blocks in Bazibo's colours with one face per shape (`art.js`). Rules pure
and tested (`tests/blokken.test.js`: turning, moving, landing, full rows, the seeded bag, a careful
player reaching the goal in 200 seeds per age). Calm: the fall is `FALL_MS` (one row a second) for
every age and never speeds up (a falling shape needs a pace, like Slangetje's snake; it is never a
timer on the child and never faster with progress); it stops on any card, the menu and in the
background. Never lost: a shape with no room gently empties the well (`lock` `emptied`, `helps`), and
only that costs a star. A tap turns, a slide moves, a swipe down drops; the buttons act on
`pointerdown`; the well prevents touch defaults so no fling eats the next tap's click. The
completability proof is `tests/blokken.solvable.test.js`: the careful player over `SOLVABLE_SEEDS` seeds
per age, and random children tapping, swiping and dropping: never a stuck well, and the goal from
wherever they stop. Free: ages 3-5
(`meta.freeAges`). Saved: rounds finished per age (`random`), `howSeen`, `lastAge`.

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the how-to card shows all three pieces (the third was cut off).
