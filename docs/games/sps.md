# Steen, papier, schaar (Rock, Paper, Scissors)

The old hand game, which belongs to everyone (Mark's idea of 1 Dec 2026, issue #136), in
`web/games/sps/` (id `sps`, all ages; the rules in `rules.js`, pure and tested; every drawing in code
in `art.js`; the screens in `sps.js`). The child plays a friendly animal.

- Three big hands to tap (a fist, a flat hand, two fingers in a V), each with its thing in a badge
  (a pebble, a sheet of paper, scissors) and its name.
- With the count on (the default, "Met aftellen"), both fists shake three times while "Steen…
  papier… schaar!" is written big, then both hands show; "Meteen" shows them at once. The count only
  runs after the child has chosen: there is never a time limit.
- Who wins is shown, not only told: the winning hand glows, and a picture explains why (the stone
  blunts the scissors, the paper wraps the stone, the scissors cut the paper). The menu shows the
  three rules as pictures, so it works for children who cannot read. A tie is played again.
- 3 games (first to 2 wins) or 5 games (first to 3). Losing a round or a match is never harsh: the
  friend smiles and the child plays again.
- The friends each have a habit an older child can spot: the otter picks at random, the owl loves
  the stone (half of the time), the frog copies what you played last. Their cards say so.
- Free: the otter, 3 games, with or without the count; the full version adds the owl, the frog and
  5 games.
- No voice; the shell's sounds.
- Saved under `games.sps`: matches won per friend, the last friend, the length and the count.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): spot a friend's habit (the owl loves the stone, the frog copies you) and play against it.
- **Secondary:** Working memory (EF): remember what was played last.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Steen, papier, schaar (Rock, Paper, Scissors, id `sps`; Mark, 1 Dec 2026): the traditional game,
against the otter (random), the owl (loves the stone) or the frog (copies your last hand), habits in
`pick` (pure, seeded, tested). Every outcome has its picture (`why`, `whySvg`), so non-readers see
who won; the count runs only after the child has chosen. No "Lizard Spock" or other franchise
variants. Free: the otter, 3 games (`meta.freeFriends`, `meta.freeBest`). Saved: wins per friend
(`stars`, `wins-<friend>`, through `recordStars`), `lastFriend`, `best`, `count`.
