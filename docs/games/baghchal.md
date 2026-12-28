# Tijgers en geitjes (Bagh-Chal)

Tigers and Goats, the traditional game from Nepal, in `web/games/baghchal/` (rules in `rules.js`,
the computer in `ai.js` and `ai-worker.js` through Dammen's `think.js`, pieces, the field and the
meadow drawn as SVG in `art.js`, the screens in `baghchal.js`). Rules as on Wikipedia's
"Bagh-Chal" page (cited in `rules.js`).

- A 5×5 grid of 25 points; lines along the rows and columns, diagonals through the points where
  row + col is even. The 4 tigers start on the corners; the goats have 20 goats and move first.
- The goats place one goat per turn on a free point and walk only when all 20 are placed, one
  step along a line. A tiger steps along a line or jumps over one adjacent goat to the free point
  just beyond (one per move, never compulsory, also while goats are still being placed).
- The tigers win with 5 goats captured; the goats win when no tiger can move. A goat player who
  cannot move loses. Instead of Wikipedia's "no repeated position" rule (hidden from a child) the
  same position for the third time is a draw, and so are 50 moves each without a capture after the
  last goat is placed, so every game ends.
- Gentle: a captured goat is never eaten, it hops off to the meadow beside the field and falls
  asleep there (counted visibly); friendly cartoon tigers; no timers.
- Tap a piece to see its dots (and the goat a tiger would jump), then a dot, or drag the piece
  there; while placing, every free point shows a soft dot. Every point is 44 px or more.
- Together on one screen, or against the computer as the goats or the tigers: easy (free) plays
  mostly at random (as tigers it takes a goat only now and then), medium and hard (full version)
  search with alpha-beta, 3 and up to 8 moves deep, within a budget of positions, in a worker so
  the screen never freezes. The last move can be taken back. Wins against the computer are
  counted per side and level.
- **The final board stays in sight** (release flag `eindbord`, `'test'`; a parent's tip that Mark forwarded on 10 Dec 2026, "Goede tip. Kunnen we dat erin verwerken?": "Als de computer je schaakmat heeft gezet, zie je (in ieder geval mobiel) het speelveld niet meer door het menu dat meteen in beeld komt! Het zou leerzaam zijn voor de kids als je nog kunt kijken hoe het geëindigd is."). The end card no
  longer comes up by itself over the board: the side panel (beside the board sideways, under it upright,
  never over it) says who won with "Bekijk hoe het afliep." ("De tijgers winnen! Bekijk hoe het afliep.") with **Verder** (`#baghchal-end`, 48 px), which opens the end card;
  the card has **Bekijk het bord** to come back. The last move stays marked and the meadow shows the goats asleep. Nothing is timed. A take-back after the end hides
  the line and Verder again. The same in Schaken, Dammen, Tijgers en geitjes and Vier op een rij
  (`web/js/endboard.js`, `tests/eindbord.test.js`, smoke part `eindbord` at 320x568, 390x844, 568x320 and
  844x390). With the flag off the card comes after a moment, as before. `eindbord live` puts it on for players.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): think moves ahead: hem the tigers in, or jump goats, before the other side does.
- **Secondary:** Cognitive flexibility (EF): play either side: as goats or as tigers the same board asks the opposite plan.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Tijgers en geitjes (Bagh-Chal, id `baghchal`): the traditional Nepali game (public domain). Rules in
`web/games/baghchal/rules.js` (pure, source cited there: Wikipedia's "Bagh-Chal"; tested: the lines
(diagonals only where row + col is even), placing one goat a turn with goats walking only after all
20, tiger steps and single jumps (no multi-jumps, never compulsory, also while placing), 5 captures
win for the tigers, a trapped set of tigers wins for the goats, goats that cannot move lose, a draw
on the third repetition or after `QUIET_LIMIT` plies without a capture, 200 seeded games that all
end). The computer in `ai.js` (pure, seeded in the tests; plays either side; easy loses often to a
sensible child on both sides, medium and hard never leave a goat to be taken for nothing as the
goats and never let a free goat go as the tigers); medium and hard search with a node budget in
`ai-worker.js` through Dammen's `think.js`, on the page with `PAGE_NODES` when a worker cannot
start. Keep it gentle: a captured goat is never eaten or hurt, it hops off to the meadow and
sleeps; tigers stay friendly cartoons (round ears, a smile, no teeth or claws); no timers. Free:
together and easy on both sides (`meta.freeLevels`); the full version adds medium and hard. Saved:
wins per side and level (`cpu-<side>-<level>`) and the last setup.
