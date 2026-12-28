# Schaken

Chess, in `web/games/schaak/` (rules in `rules.js` after the FIDE Laws of Chess, the computer in
`ai.js` and `ai-worker.js` through Dammen's `think.js`, the pieces drawn as SVG in `art.js`, the
screens in `schaak.js`).

- Every rule: all piece moves, check, checkmate, stalemate, castling (not out of, through or into
  check, king and rook unmoved), en passant, promotion (the child picks; the queen first). Draws
  are automatic: the third repetition, 50 moves each without a capture or pawn move, and too little
  material to mate. The move generator is checked with perft against the known numbers.
- Tap a piece and only its legal squares glow (a dot, or a ring for a capture), then tap one or
  drag the piece; an illegal try simply does not happen. A king in check glows softly. On a 320 px
  phone the squares are 38 px: a tap near a piece picks it up, but with a piece picked up a tap
  inside a square always means that square, so a move never happens by accident.
- Together on one screen, or against the computer as white: easy (free, with a hint button) plays
  mostly at random and takes a free piece now and then; medium and hard (full version) search
  with alpha-beta, 2 and up to 6 moves deep with captures after that, within a budget of positions
  and a time limit, in a worker. Take-back (against the computer with its answer). Wins against
  the computer are counted per level.
- **The final board stays in sight** (release flag `eindbord`, `true` since Mark's "top. even eventueel de zet ook terug kunnen doen. mag dan door live." of 10 Dec 2026, live for players with the next promote; a parent's tip that Mark forwarded on 10 Dec 2026, "Goede tip. Kunnen we dat erin verwerken?": "Als de computer je schaakmat heeft gezet, zie je (in ieder geval mobiel) het speelveld niet meer door het menu dat meteen in beeld komt! Het zou leerzaam zijn voor de kids als je nog kunt kijken hoe het geëindigd is."). The end card no
  longer comes up by itself over the board: the side panel (beside the board sideways, under it upright,
  never over it) says "Schaakmat! Bekijk hoe het afliep." (or "Gelijkspel! ...") with **Verder** (`#schaak-end`, 48 px), which opens the end card;
  the card has **Bekijk het bord** to come back. The move that gave mate is ringed in orange and the king that is mate in red. Nothing is timed. A take-back after the end hides
  the line and Verder again. The same in Schaken, Dammen, Tijgers en geitjes and Vier op een rij
  (`web/js/endboard.js`, `tests/eindbord.test.js`, smoke part `eindbord` at 320x568, 390x844, 568x320 and
  844x390). With the flag off the card comes after a moment, as before.
- **Zet terugnemen after the end** (release flag `schaak-terug`, `true`; Mark's mail of 10 Dec 2026 on the end
  board: "eventueel de zet ook terug kunnen doen. mag dan door live."). The take-back button (top right, and on
  the end card) also works once the game is over, so a child can look at the mate and then try it another way.
  Against the computer it takes back the child's move and the computer's answer (after the child's own mate:
  only that move, the mating piece back where it was); together it takes back the last move, so the side that was
  mated is to move again. The end line and Verder go, the status says whose turn it is: calm, nothing about
  a mistake. A game counts one win against the computer at most: taking the winning move back and mating
  again does not count twice (`game.counted`). The win card against the computer has no take-back (the button
  top right stays); with `eindbord` killed that card covers the button, so after a win there is no take-back, as before. Nothing new is saved. Off: as before (a take-back after a mate only against the
  computer when it won; after a draw always). Smoke part `schaak-terug` (`schaak_terug`: Mark's quick mate
  from his mail together, taken back and mated again; the child's mate against easy counted once; English at
  320x568; the flag off); `schaak_flow` forces it off.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): plan several moves ahead and answer the other side.
- **Secondary:** Working memory (EF): hold how each piece moves and what it attacks.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Schaken (Chess, id `schaak`): public domain. Rules in `web/games/schaak/rules.js` after the FIDE
Laws of Chess (pure, tested: every piece, check, pins, mate, stalemate, castling with all its
conditions, en passant (also the pin along the row), promotion to any of four, the draws, and perft
against the known numbers for the start position (depth 4), Kiwipete (depth 3) and three more
positions; keep perft green after any change). The draws are automatic so a game always ends: the
third repetition (`positionKey`, an en passant square only when the capture is possible), 50 moves
each without a capture or pawn move (`FIFTY_PLIES`), too little material to mate. The board is
index 0 = a8 .. 63 = h1, white (player 1) at the bottom; against the computer the child is white.
The computer in `ai.js` (pure, seeded in the tests: only legal moves, medium and hard find a mate in
one and never leave the queen hanging, a simple greedy player beats easy in most games, every game
ends); medium and hard search with a node budget and `THINK_MS` in `ai-worker.js` through Dammen's
`think.js` (a FEN and the repetition keys go in), on the page with `PAGE_NODES` when a worker cannot
start. Only legal targets glow (a dot, a ring for a capture, en passant too); a promotion asks with
the queen first. Squares are 38 px at 320: with a piece picked up a tap inside a square is that
square (never a snap to a neighbouring target, so no accidental move); only picking a piece up, or
a tap on the frame, snaps within `TOUCH_REACH` (`resolveTap`, tested). The pieces in `art.js` keep the classic shapes (children learn the real pieces); no clocks.
Free: together and easy with its hint (`meta.freeLevels`); the full version adds medium and hard.
Saved: wins per level (`cpu-<level>`) and the last setup.
