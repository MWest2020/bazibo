# Ludo (with Pachisi)

One race game in two modes, in `web/games/pachisi/` (the id stays `pachisi` so saves and transfer
codes keep working; on screen it is Ludo). The screens are `pachisi.js`, which plays either mode
through `modes.js`; Ludo is the default.

**Ludo**: rules in `ludo-rules.js` (Wikipedia's "Ludo", cited there), the computer in `ludo-ai.js`,
the board and the die in `ludo-art.js`. Played the way Dutch families play this kind of game:

- One die. A 6 brings a pawn from the yard onto your start square and gives another throw; with
  pawns waiting and your start square free, a 6 must bring one out. Every 6 throws again.
- While pawns wait in the yard, your pawn on the start square must move off it first (when it can).
- When no pawn can move at all (all in the yard, or stuck in the home squares) you get three
  throws to throw a 6.
- A cross of 40 squares round a free middle; every player walks clockwise once round and then up
  into their own 4 home squares, which need an exact throw (too high: that pawn stays).
- Landing on an opponent sends it walking back to its yard. No safe squares. You never land on
  your own pawn, but you may walk past it. A throw nobody can use is lost.
- 2 to 4 players, 4 pawns each or 2 as a short game. The board is our own, drawn in code: rounded
  squares on a pale sky, soft yards with nests, a flower in the middle, the players' sun, moon,
  star and lotus pawns.
- The child counts the die's pips by tapping them ("Zelf tellen"), or the die counts itself.

**Pachisi**, the original race game from India (rules in `rules.js`, the computer in `ai.js`, the
cloth, the pawns and the cowrie shells drawn as SVG in `art.js`). Rules as on Wikipedia's
"Pachisi" page (cited in `rules.js`), with every simplification listed there.

- A cross-shaped cloth: four arms of 3×8 squares round the Charkoni in the middle, 12 castle
  squares (marked with a stitched cross). Every pawn starts in the Charkoni, walks down its own
  arm's middle column, counter-clockwise round the whole board and back up into the middle: 84
  steps.
- Six cowrie shells: the shells that land open give the steps (2 to 6 open: that many; 1 open: 10;
  none open: 25, "pachisi"); a 6, 10 or 25 throws again. The child counts the open shells by
  tapping them ("Zelf tellen"), or they count themselves.
- Landing on another player's pawn outside a castle sends it walking back to the middle, where it
  starts again; on a castle nobody can be captured, and nobody may land on a castle someone else
  holds. The first to bring every pawn home wins.
- Made simpler for children: a pawn leaves the middle with any throw, home needs no exact throw,
  no extra throw for a capture, no teams, and 2 pawns each as a short game (4 is traditional).
- In both modes: tap a glowing pawn: the square it would reach glows, with dots on the way; tap
  that square and it walks there, with the count on every square. The last move can be taken back.
- Free, in both modes: two players, a child against the easy computer or two children. Full
  version: a 3rd and 4th player and the medium computer.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Number sense: count the pips and the squares.
- **Secondary:** Planning and problem solving (EF): choose which pawn to move.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Ludo (id `pachisi`, kept so saves, transfer codes and older app versions keep working; never rename
it): one race game in two modes, played by `pachisi.js` through `modes.js` (pure: each mode's rules,
geometry, board, computer and what the child counts); Ludo is the default, Pachisi the second mode,
picked in the game's menu (`setup.mode`; a setup saved without a mode opens Ludo). Mark (19 Nov 2026,
after playtesting Pachisi): the main game is Ludo, with the rules Dutch children know. "Ludo" is a
generic public-domain name and may be used; never use the names "Mens erger je niet", "Mensch
ärgere Dich nicht" or "Parcheesi" anywhere (code, strings, store texts), and never copy a
publisher's board or artwork (no yellow board with round holes, no red/yellow/green/blue corners).
Players are Zon, Maan, Ster, Lotus (Sun, Moon, Star, Lotus) in both modes: beehive pawns in saffron,
violet, teal and rose, each with its own symbol (`art.js`).
Ludo: rules in `web/games/pachisi/ludo-rules.js` (pure, source cited there: Wikipedia's "Ludo",
played the way Dutch families play; tested in `tests/ludo.test.js`: a cross of 40 squares on an
11×11 grid with 4 home squares per player and a free middle, every step a neighbour, starts 10
apart; one die; only a 6 brings a pawn onto its start square and throws again; a 6 must bring a
pawn out when the yard has pawns and the start square is free of your own (Schmidt's official
rules and Wikipedia NL); while pawns wait in the yard, your own pawn on the start square must move
first whenever it can (`whyNot` 'clear', also on the throw right after it came out); every 6 throws
again (no three-sixes rule); three tries (`TRIES`) only when no pawn can move at all (`canMoveAtAll`:
all in the yard, or only pawns in the home squares that cannot move up; one that can means one
ordinary throw);
landing on an opponent sends it to its yard, no safe squares (start squares neither); never onto
your own pawn (walking past is fine; no blockades); the home squares need an exact throw; a throw
nobody can use is lost; 200 seeded games with 2-4 players and 2 or 4 pawns all end, never two pawns
on one square; `MAX_THROWS` as the fallback). The board in `ludo-art.js`: our own, rounded squares
on a pale sky, soft yards with nests, a flower in the middle. The die: one face with tappable pips;
"Zelf tellen" taps the pips (a tap anywhere on the die counts the nearest pip not counted yet).
The computer in `ludo-ai.js` (pure, seeded: only legal moves; easy picks at random and takes a
capture only now and then, so a sensible child wins at least 3 in 4 games with 4 pawns; medium
weighs captures, the home squares, a new pawn out, danger (a pawn 1-6 behind) and progress, and
beats easy in at least 70 of 100). Saved wins: `ludo-cpu-<level>`.
Pachisi (mode `pachisi`): the traditional race game from India (public domain), our own version made
for children. Our board is an
Indian-inspired cloth drawn in code (`art.js`: madder cloth, gold stitching, cream squares, saffron
castles with the stitched cross, paisleys, a lotus on the Charkoni). Rules in `web/games/pachisi/rules.js` (pure, source cited there: Wikipedia's "Pachisi";
tested: the 3×8 arms round the Charkoni, the 84-step path down the own middle column, round
counter-clockwise and back up, the 12 castles (the 25-from-home one too), the six-shell table
(2-6 open shells = 2-6 steps, 1 open = 10, none = 25; 6, 10 and 25 throw again), captures outside a
castle sending every opponent pawn there back, no landing on a castle an opponent holds, a lost
throw, the win, 200 seeded games with 2-4 players and 2 or 4 pawns that all end). Made simpler for
children, each in `rules.js`: a pawn leaves the Charkoni with any throw (no grace needed); coming
home needs no exact throw; a usable throw must be used; no extra throw for a capture; no
partnerships; 2 pawns each as a short game besides the traditional 4; after `MAX_THROWS` the
player furthest along wins (never reached in the tests). "Zelf tellen": the child taps
the open shells one by one (a closed one only wiggles). The computer in `ai.js` (pure, seeded
in the tests: only legal moves; easy picks at random and takes a capture only now and then, so a
sensible child wins at least 3 in 4 games with 4 pawns; medium weighs captures, home, castles and
danger and beats easy in at least 80 of 100). Saved wins: `cpu-<level>` (its keys from before Ludo).
Both modes: keep it calm: a captured pawn walks back and starts again, nothing is beaten; no timers,
no voice. After the count the steps show; a tap on a glowing pawn makes its target square glow with
dots on the way, a tap there walks it with the count on every square; with one possible move it is
picked already. The squares are small on a phone (Pachisi 12-20 px), so taps go to the nearest thing
that can be tapped now (`buildHits`/`pickHit`, pure and tested for both modes: each movable pawn
where the mode's `pawnSpots` draws it, so two pawns on one square are two hits; the selected pawn's
glowing target wins over a pawn standing on or next to it; a second tap on the selected pawn switches
to one beside it on the same square; invisible buttons of `MIN_HIT` 44 px or more for the keyboard and
screen readers). The smoke test taps where a pawn is drawn, never a hit centre. Inline `style`
attributes are blocked by the CSP: position things through `el.style`, never in an HTML string.
Take-back: the child's last move with the same throw. Free (both modes): two players (a child
against easy, or two children) with 2 or 4 pawns; the full version adds a 3rd and 4th player and
medium. Saved: wins against the computer per mode and level and the last setup (with its mode).

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the menu board's fourth pawn stands inside the board.
