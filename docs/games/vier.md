# Vier op een rij

Four in a row, in `web/games/vier/` (rules in `rules.js`, the computer in `ai.js`, tokens and
pictures drawn as SVG in `art.js`, the screens in `vier.js`). Our own name and look: a lilac frame
with round holes and picture tokens, never "Connect Four" or its blue frame with red and yellow.

- Two boards: the big board, 7×6, four in a row wins (ages 6+), and the kleuterbord, 5×4, three
  in a row wins (ages 3+, no reading needed).
- Play together on one screen, taking turns, or against the computer at three levels. Easy plays
  near the middle and only sometimes takes a win or blocks one, so a young child can beat it;
  medium always wins or blocks when it can and otherwise avoids handing over a win; hard looks a
  few moves ahead (minimax with alpha-beta, depth 4 on the big board, 5 on the kleuterbord). On
  the big board a child who sets up two threats at once can beat hard. The kleuterbord is a
  forced win for whoever starts, and hard plays it perfectly; so against the computer the child
  always starts there, and beats hard only with exact play. The computer only ever plays a legal
  move, one per turn (`npm test` checks every level, and that hard and medium never miss a win or
  a block).
- Tap anywhere in a column: the token drops with a little bounce and a soft "tok". A row lights
  up with gold rings and hops; a draw gets a friendly card. Against the computer a move can be
  taken back (also after the computer won, or while it is still thinking); together it cannot.
  Who starts takes turns: together per board (remembered), against the computer from game to game
  (the child starts the first one, and always on the kleuterbord).
- Each player picks a token (puppy, bubble, apple, flower, fish, pug); the chips under the board
  show whose turn it is with pictures, not text alone. Leaving a game for the menu keeps it for
  as long as the app stays open ("keep playing"); it is not saved, so closing the app ends it.
- Free: playing together on both boards and the easy and medium computer. Hard is in the full
  version (`meta.js`). The child's wins against the computer are counted per board and level
  (never lowered, `storage.js`); games played together are not counted.
- **The final board stays in sight** (release flag `eindbord`, `'test'`; a parent's tip that Mark forwarded on 10 Dec 2026, "Goede tip. Kunnen we dat erin verwerken?": "Als de computer je schaakmat heeft gezet, zie je (in ieder geval mobiel) het speelveld niet meer door het menu dat meteen in beeld komt! Het zou leerzaam zijn voor de kids als je nog kunt kijken hoe het geëindigd is."). The end card no
  longer comes up by itself over the board: the side panel (beside the board sideways, under it upright,
  never over it) says who won with "Bekijk hoe het afliep." with **Verder** (`#vier-end`, 48 px), which opens the end card;
  the card has **Bekijk het bord** to come back. The winning row keeps its gold rings. Nothing is timed. A take-back after the end hides
  the line and Verder again. The same in Schaken, Dammen, Tijgers en geitjes and Vier op een rij
  (`web/js/endboard.js`, `tests/eindbord.test.js`, smoke part `eindbord` at 320x568, 390x844, 568x320 and
  844x390). With the flag off the card comes after a moment, as before. `eindbord live` puts it on for players.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): build a row and block the other one, thinking a move ahead.
- **Secondary:** Inhibitory control (EF): block first, even when your own move tempts.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Vier op een rij: rules in `web/games/vier/rules.js`, the computer in `ai.js` (pure, seeded in the
tests: hard and medium never miss a win or a block, easy loses often to a simple strategy, every
level plays only legal moves). Never call it "Connect Four" and never use its blue frame with red
and yellow discs. Win counters go through `recordStars` (they only go up).

Spike "Samen op twee telefoons" (Mark, 26 Nov 2026; `docs/design/coop-qr-webrtc.md`): two phones in
one room over WebRTC, signalled by two QR codes, only with `?test&coop` in the address. No server,
no STUN or TURN (`iceServers: []`; `tests/vier-coop.test.js` fails on any other), nothing saved.
The code is untrusted (`coop-codec.js` `decodeSignal`: only local host candidates, every field
checked); only moves travel, judged by both phones (`coop-proto.js`); everything closes on leaving
and in the background (`coop.js`). Two browsers play it in `tests/coop.py` (own network namespace,
no internet; not in CI yet).

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the fish and the beagle tokens follow Picturedoku and Dogudoku.

## Tafelstand ('tafelstand')

Behind the release flag `'tafelstand'` (#366, live since Mark's "alles mag live" (15 Dec 2026); [release flags](../reference/release-flags.md)): in a game of two children together the header has a button **Tafelstand**. Pressed, the turn panel (who is at the turn and the status line) turns 180 degrees to face the child across the table while player 2 is at the turn, and back for the other child; at the end it faces player 1. The board never turns. Remembered per game on this device (`games.vier.tafel`). Not against the computer. Shared with the other two-player games in `web/js/tafelstand.js`.
