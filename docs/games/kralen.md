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
  then the right one glows (after one try for 3-7, two for 8-10). Stars count mistakes only.
- Colours that differ in lightness too (red dark, green light); when only the colour tells beads
  apart, yellow and green never meet in one question (close for many colour-blind children); later
  tiers also change shape or size. The string's label names every bead and the empty place.
- Rounds of 6 questions, 6 rounds per age. Free: 3-5; the full version adds 6-7, 8-10 and endless
  random rounds.
- **Pip** (Mark, 1 Dec 2026: "en bij kralenketting ook een blij diertje"): a little round bird of our
  own on a twig beside the line (`birdSvg` in `art.js`). A right bead: it hops and claps, and gets a
  bead on its own necklace (a bead for every string finished, six for a round). A bead that does not
  fit: it tilts its head and looks curious (round eyes, one brow up; never sad or cross). The end of
  a round: a party with its wings up and sparkles, on the stage and on the end card. With reduced
  motion it stands still and its face and pose still change. Decoration only (`aria-hidden`): the
  line beside it says everything.
- No timers, no voice; the shell's sounds.
- Saved under `games.kralen`: stars per round, random rounds per tier, the how-to cards seen and the
  last tier.
