# Ganzenbord

The game of the goose, in `web/games/ganzen/` (rules in `rules.js`, the spiral in `board.js`, the
geese, the special squares, a die face and the three boards drawn as SVG in `art.js`, the screens in
`ganzen.js`). Our own board, never a publisher's art.

- 63 squares in a spiral with big numbers. Geese on 5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54
  and 59 (move again by the same amount, in the same direction); the bridge 6 → 12; the inn 19
  (miss a turn); the well 31 and the prison 52 (wait until another goose lands there and takes
  your place, but never more than two turns); the maze 42 → 37; 58 "lost in the woods", back to
  the start; 63 exactly, the rest bounces back. Two dice, added up (Mark, 2026-11-14), with the
  classic first throw: 6 and 3 from the start goes to 26, 5 and 4 to 53 (also after the woods). Geese may share a square.
- "Zelf tellen" / "Count yourself": after the throw the child taps every square the goose walks
  to; the square to tap glows and the count pops up big. Otherwise the goose walks by itself with
  the same big numbers. No voice.
- Free: the classic meadow board with 2 players (a child against a computer goose, or two
  children). Full version: up to 4 players in any mix, and a winter and a sea board.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Number sense: add two dice and count every square (Zelf tellen).
- **Secondary:** Turn-taking: two to four players on one board.
- **EF:** not trained (luck): the dice decide every move; there is no choice to plan or hold back.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Ganzenbord: rules in `web/games/ganzen/rules.js` (pure, tested with a seeded die: every special
square, the goose chain, the bounce at 63, waiting in the inn, the well and the prison, 200 whole
games that always end). The well and prison follow the classic rule (wait until another goose
lands there and takes your place) made kind: never more than `WAIT_TURNS` (2) missed turns. One
die, no special first throws; 58 is "lost in the woods" (back to the start), never "death"; geese
may share a square. The board is our own, drawn in code: 64 round stepping stones on a winding path
(a rounded spiral to a pond in the middle; `board.js`, pure and tested: a step apart, clear space
between all stones, round tap areas of 44 px or more) over a landscape per board (`scene.js`: the
meadow, winter, the sea); never copy a publisher's board. No voice in this game (Mark, 13 Nov: the child does not like the
robot voice): "count yourself" is visual only (the square to tap glows, the count pops up big),
and the only sounds are the shell's effects, which follow the sound setting. Free: the classic
board with 2 players; the full version adds 3-4 players and the winter and sea boards.

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the maze square's walls stay inside its border.
