# Kralenketting (Bead Patterns)

Continue the pattern (Mark's idea of 1 Dec 2026, issue #136), in `web/games/kralen/` (id `kralen`,
ages 3-10; the patterns as data (`KINDS`) and their generator in `rules.js`, pure and tested; every
drawing in code in `art.js`; the screens in `kralen.js`). A string of beads hangs across the screen
with one empty place; the child drags the bead that belongs there from the tray below, or taps it.
Harder by what must be seen, never by speed:

- 3-5: colours: AB, AAB, ABB, AABB and ABC, the next bead to find, three beads to choose from.
- 6-7: shapes (round, block, heart, star), sizes (big and small), colour and shape changing together,
  and the empty place in the middle of the string.
- 8-10: numbers counting on (by 1, 2, 3, 5 or 10) and back, doubling, a growing pattern (A B, A B B,
  A B B B…) and two patterns at once (the colour every 2, the shape every 3); four beads to choose.
- Every question has exactly one bead that continues the rule, and a repeating pattern is shown at
  least twice before the empty place (tested over 200 seeds per tier and per kind). When a string is
  complete, brackets show every repeat.
- Never wrong: a bead that does not fit rolls back, greyed, with "Kijk nog eens naar het patroon";
  after two the right one glows. Stars count mistakes only.
- Colours that differ in lightness too (red dark, green light), and every later tier also changes
  shape or size, so the patterns do not rely on hue alone.
- Rounds of 6 questions, 6 rounds per age. Free: 3-5; the full version adds 6-7, 8-10 and endless
  random rounds.
- No timers, no voice; the shell's sounds.
- Saved under `games.kralen`: stars per round, random rounds per tier, the how-to cards seen and the
  last tier.
