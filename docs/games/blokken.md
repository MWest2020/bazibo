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
