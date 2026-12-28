# Dammen

Checkers, in `web/games/dammen/` (rules in `rules.js`, the computer in `ai.js` and
`ai-worker.js`, pieces and boards drawn as SVG in `art.js`, the screens in `dammen.js`).

- The 8×8 board with Dutch rules made small (free): a man steps one square diagonally forward,
  capturing is compulsory and a man may also capture backwards, a capture goes on as long as it
  can, a man that ends its move on the far row is crowned, and a king moves one step in every
  direction. Any capture may be chosen.
- The international 10×10 board (full version): flying kings, and you must take the most pieces.
- On both: pieces jumped in a multi-capture stay until the move ends; a man that passes the far
  row during a capture and goes on stays a man. A player who cannot move loses; the same position
  for the third time, or 25 king moves each without a capture, is a draw.
- Tap a piece, then a dot. The pieces that must capture glow softly; when only one can, it is
  picked up for the child. A multi-capture is tapped jump by jump until only one way is left, then
  the rest goes by itself. Taps go to the nearest useful square, so the small 10×10 squares still
  have a finger-sized target.
- Together on one screen, or against the computer: easy (free) plays mostly at random; medium and
  hard (full version) search with alpha-beta, 3 and up to 8 moves deep, within a budget of
  positions, in a worker so the screen never freezes. Against the computer a move can be taken
  back. Wins against the computer are counted per board and level.
- Puppy against kitten, or a classic white and black look. A king wears a crown.
- **The final board stays in sight** (release flag `eindbord`, `'test'`; a parent's tip that Mark forwarded on 10 Dec 2026, "Goede tip. Kunnen we dat erin verwerken?": "Als de computer je schaakmat heeft gezet, zie je (in ieder geval mobiel) het speelveld niet meer door het menu dat meteen in beeld komt! Het zou leerzaam zijn voor de kids als je nog kunt kijken hoe het geëindigd is."). The end card no
  longer comes up by itself over the board: the side panel (beside the board sideways, under it upright,
  never over it) says who won with "Bekijk hoe het afliep." ("Puppy wint! Bekijk hoe het afliep.") with **Verder** (`#dammen-end`, 48 px), which opens the end card;
  the card has **Bekijk het bord** to come back. The last move stays marked. Nothing is timed. A take-back after the end hides
  the line and Verder again. The same in Schaken, Dammen, Tijgers en geitjes and Vier op een rij
  (`web/js/endboard.js`, `tests/eindbord.test.js`, smoke part `eindbord` at 320x568, 390x844, 568x320 and
  844x390). With the flag off the card comes after a moment, as before. `eindbord live` puts it on for players.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): plan captures and safe moves ahead, against a child or the computer.
- **Secondary:** Inhibitory control (EF): a capture must be taken (the pieces that must capture glow), even when another move tempts.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Dammen: rules in `web/games/dammen/rules.js` (pure, with a test for every rule: compulsory capture,
men capturing backwards, multi-captures that must go on, crowning only when a move ends on the far
row, one-step kings on 8×8, flying kings and "take the most" on 10×10, a draw by repetition or by
`QUIET_LIMIT` king moves, and a player who cannot move loses). The computer in `ai.js` (pure,
seeded in the tests; easy loses most games to a child who looks one move ahead, medium and hard
never give a piece away for nothing); medium and hard search with a node budget in
`ai-worker.js`, and on the page with `PAGE_NODES` when a worker cannot start, so the screen never
freezes. A tap goes to the nearest square that can be tapped right now (the 10×10 squares are
under 44 px on a phone). Free: 8×8, together or against easy; the full version adds medium, hard
and 10×10. Puppies keep floppy ears, kittens pointy ones.

## Tafelstand ('tafelstand')

Behind the release flag `'tafelstand'` (#366, live since Mark's "alles mag live" (15 Dec 2026); [release flags](../reference/release-flags.md)): in a game of two children together the header has a button **Tafelstand**. Pressed, the turn panel (who is at the turn and the status line) turns 180 degrees to face the child across the table while player 2 is at the turn, and back for the other child; at the end it faces player 1. The board never turns. Remembered per game on this device (`games.dammen.tafel`). Not against the computer. Shared with the other two-player games in `web/js/tafelstand.js`.
