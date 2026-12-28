# Mollentuin (Mole Garden)

A calm logic garden of our own (Mark's idea of 1 Dec 2026, issue #136), in `web/games/mollen/` (id
`mollen`, ages 3-10; the rules in `rules.js`, pure and tested; every drawing in code in `art.js`; the
screens in `mollen.js`). Little moles sleep under the lawn. The child lifts the grass where no mole
sleeps; a lifted square shows how many moles sleep next to it, corners too. A little wooden sign with
a moon marks where a mole sleeps. Never a bomb, a flag, a bang or a lost game, and never called by or
drawn like any existing mine game: grass tufts, soil with a sprout where no mole is near, the numbers
all in one ink.

- The first tap is always safe and opens an area: the garden is made only then, with no mole on that
  square or around it, and never one that the first tap finishes on its own.
- Every garden can be solved by looking, never by guessing (the generator keeps only gardens a
  child's reasoning solves; tested over 200 seeds per age).
- Lifting the grass over a mole only makes it peek out, yawn and sleep on: it gets its sign at once
  and the game goes on. Stars count only those peeks, never time.
- Signs: hold a finger on the grass (or pick the sign tool) to put one up or take it down. Signs
  help, they are never needed: the garden is done when every square without a mole is lifted.
- 3-5: 5 by 5 with 3 moles, dots instead of numbers (free). 6-7: 7 by 7 with 7 moles, numbers. 8-10:
  9 by 9 with 12 moles (full version). Each age is an endless stream of gardens; "Andere tuin" gives
  a new one at any time.
- Squares are buttons (keyboard and screen readers name every square); 44 px or more for 3-5, 32 px
  or more on the 9 by 9 garden on a small phone.
- No timers, no voice; the shell's sounds.
- Saved under `games.mollen`: gardens finished per age, the how-to cards seen and the last age.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): reason from the numbers where a mole sleeps, never by guessing.
- **Secondary:** Working memory (EF): combine what several numbers say about one square.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Mollentuin (Mole Garden, id `mollen`; Mark, 1 Dec 2026: "Minesweeper"): an original logic garden.
Never use the name "Minesweeper" or its look (no mines, bombs, explosions, flags, smiley button, grey
raised tiles or coloured digits); our own: moles that sleep, signs with a moon, digits in one ink,
dots for 3-5. The garden is made after the first tap (`makeGarden`: no mole on it or around it) and
kept only if a child's reasoning solves it (`solvable`: single numbers and one number inside
another; tested over 200 seeds per age), and never one the first tap finishes on its own. A tap on a mole only makes it peek (`peeks`, stars), never
an end. Signs by holding a finger (`HOLD_MS`, 700 ms) or the sign tool; the spade on a sign takes it away, a peeked mole keeps its sign; signs are never needed to finish. Always finishable (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): with a sign on every closed square and the garden not done, one sign stands where no mole sleeps; `signsOnly` says so, the line asks to tap a sign away and the signs that can come away glow orange. The completability proof is `tests/mollen.solvable.test.js`: every first tap of every age over `SOLVABLE_SEEDS` seeds cleared by a looking child through `dig`, and random children with the sign line checked on every move and the garden finished from where they are. Free: 3-5.
Saved: gardens per age (`random`), `howSeen`, `lastAge`.
