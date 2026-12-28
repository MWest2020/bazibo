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
- **Groeiend plantje of diertje** (flag `'ouders-groeien'`, a parent's choice in Settings › Voor ouders; [shell UI](../reference/shell-ui.md#groeiend-plantje-of-diertje)): every finished round grows a plant (or hatches an egg) one step, shown big above the stars on the end card; grown after 5 rounds in this game. Nothing shows while the child plays; mistakes do not matter, a round left halfway does not count.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Patterns (early algebra): continue a pattern of colours, shapes, sizes, then numbers.
- **Secondary:** Cognitive flexibility (EF): from 6-7 colour and shape change together, at 8-10 two patterns at once (colour every 2, shape every 3).

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Kralenketting (Bead Patterns, id `kralen`; Mark, 1 Dec 2026: "Pattern recognition"): the patterns
are data (`KINDS` per tier) and one pure generator (`makeQuestion`, tested over 200 seeds per tier
and kind: exactly one option continues the rule, two whole repeats before the gap, numbers 0-100).
A bead is dragged to the empty place or tapped; taps are handled on pointerup. Tiers by what must be
seen, never by speed. Pip (Mark: "een blij diertje"; `birdSvg` in `art.js`, a bird so it differs
from Egeltje's hedgehog and Afval's Bloempje; no ids/url(#)/styles/text, tested) sits beside the line:
it hops and claps on a right bead and gets a bead on its own necklace for every string finished
(`BIRD_BEADS`), looks curious (round eyes, one brow up; never sad or cross) on one that does not fit,
and has a party (wings up, sparkles) at the end and on the end card; still with reduced motion, its
face and pose still changing. Free: tier 1 (`meta.freeTiers`). Saved: stars per round, random per tier,
`howSeen`, `lastTier`.

## Peuterregel ('peuterregel')

Behind the release flag `'peuterregel'` (#366, live since Mark's "alles mag live" (15 Dec 2026); [release flags](../reference/release-flags.md)): in 3-5 the tray has two beads instead of three, the right one and another, one that is not on the string whenever the question had one (an ABC string's choices are all on it; `makeRound({ peuter })`, trimmed by `web/js/peuter.js` from a stream of its own, so the string and the right bead stay the same). The rest is as before: the other bead rolls back greyed and the right one glows. 6-7 and 8-10 never change.

## Willekeurig per age ('kralen-willekeurig')

Mark's mail of 15 Dec 2026: "Randomizer op kralenketting?". Behind the release flag `'kralen-willekeurig'`
(`true` since Mark's "go live" of 17 Dec 2026, `'test'` before; [release flags](../reference/release-flags.md)): instead of the one
Willekeurig card for the last age above the rounds, every age has its own card at the end of its rounds
(Willekeurig · 3-5, · 6-7, · 8-10, a whole row like the random cards of the other games). Each press, and Nog een on
the end card, is a new round of six new strings for that age from a new seed (`makeRound` with `newSeed()`), so the
kinds, colours and the place of the gap change every time; the toddler rule (`'peuterregel'`) holds as in the rounds
(two beads in 3-5). Willekeurig 3-5 is free like the 3-5 rounds; 6-7 and 8-10 are the full version's and sit in the
fold with their rounds (`meta.isLocked({ tier })`). Random rounds count per age as before (`random` in the save), and
the card says how many. Off: the one card of before, full version only. Tests: `tests/kralen.test.js` (the flag, the
lock per age, new strings for every seed with two beads in 3-5); smoke part `kralen_willekeurig` (part
`kralen-willekeurig`).
