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
- **The final board stays in sight** (release flag `eindbord`, `'test'`; a parent's tip that Mark forwarded on 10 Dec 2026, "Goede tip. Kunnen we dat erin verwerken?": "Als de computer je schaakmat heeft gezet, zie je (in ieder geval mobiel) het speelveld niet meer door het menu dat meteen in beeld komt! Het zou leerzaam zijn voor de kids als je nog kunt kijken hoe het geëindigd is."). The end card no
  longer comes up by itself over the board: the side panel (beside the board sideways, under it upright,
  never over it) says "Schaakmat! Bekijk hoe het afliep." (or "Gelijkspel! ...") with **Verder** (`#schaak-end`, 48 px), which opens the end card;
  the card has **Bekijk het bord** to come back. The move that gave mate is ringed in orange and the king that is mate in red. Nothing is timed. A take-back after the end hides
  the line and Verder again. The same in Schaken, Dammen, Tijgers en geitjes and Vier op een rij
  (`web/js/endboard.js`, `tests/eindbord.test.js`, smoke part `eindbord` at 320x568, 390x844, 568x320 and
  844x390). With the flag off the card comes after a moment, as before. `eindbord live` puts it on for players.
