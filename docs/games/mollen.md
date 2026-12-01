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
