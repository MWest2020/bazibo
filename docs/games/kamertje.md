# Kamertje verhuren

Dots and Boxes (German: Käsekästchen), in `web/games/kamertje/` (rules in `rules.js`, the computer in `ai.js`,
the friends' colours and signs, the menu boards and the tile drawn as SVG in `art.js`, the screens in
`kamertje.js`). Mark's chat of 12 Dec 2026, around 00:00: "bazibo. dots en boxes als spel. zet aub klaar".
A public-domain pen-and-paper game, played with its usual rules; the board, the art and the computer are our
own (nothing taken from another app). Behind the release flag `kamertje` (`'test'`: on the acceptance site
only, until Mark says live).

## Rules

- A board of dots. Players take turns drawing one line between two neighbouring dots (across or down,
  never diagonally).
- Whoever draws the fourth side of a box closes it: the box gets that player's colour and sign, scores one,
  and that player draws again. One line can close two boxes at once (two points, one extra turn).
- When every box is closed the game is over: the most boxes wins. The same number is a draw ("Gelijkspel!"),
  which can happen on 2×2, 4×4 and 6×6.

## Boards and ages

| Board | Boxes | Lines | From age | Free |
|---|---|---|---|---|
| 2 bij 2 | 4 | 12 | 3 | yes |
| 3 bij 3 | 9 | 24 | 3 | yes |
| 4 bij 4 | 16 | 40 | 6 | yes |
| 5 bij 5 | 25 | 60 | 8 | full version |
| 6 bij 6 | 36 | 84 | 8 | full version |

## Two ways to play

- **Samen spelen**: two children on one screen, taking turns. Who starts takes turns per board (remembered,
  `duoStarter`). Not counted.
- **Tegen de computer** at three levels (`ai.js`, pure, seeded in the tests). It looks only at the board, as a
  child can, and draws one line at a time with a short pause (a little longer before the first line of its
  turn), so the child sees every line; the lines of the last turn glow gold under the ink.
  - **Makkelijk**: closes a box that is there for the taking, otherwise any free line, so it often hands over
    a third side. A child who takes boxes and never gives a third side when that can be helped beats it most
    of the time (`npm test`: 150 or more of 200 on 3×3, and at least twice as often as it loses on 2×2 to 4×4).
  - **Gemiddeld**: closes every box it can, otherwise draws a safe line (one that gives no box its third
    side); with no safe line left it gives away as few boxes as it can.
  - **Moeilijk** (full version): basic chain counting. As medium, but with twelve safe lines or fewer left it
    looks ahead over them (at most 4000 positions, then a safe line at random) so the child has to open the
    first chain; it opens the cheapest chain itself (a chain of two in the middle); and when a long chain is
    handed to it while more is to come it takes all but two and leaves those two, so the child must open the
    next chain. A child who sacrifices the smallest chains can still beat it (medium beats it in about a
    quarter of the games on 4×4). On 2×2 it is very hard to beat; a draw is good there.
  - Against the computer the child starts the first game and then it alternates.
- The child's wins against the computer are counted per board and level (`cpu-<size>-<level>`, through
  `recordStars`: only up), shown as a trophy with the number on the level.

## Playing a line

- **Touch and mouse**: a finger going down near a line lights the nearest free line in the colour of the
  player whose turn it is; it follows the finger; **letting go draws it**. A finger that slides off the
  board draws nothing (a way to change your mind). The board is `touch-action: none`.
- **The targets**: there are no small buttons to hit. A tap goes to the nearest free line within 0.62 of a
  cell (`REACH`), so every point of the board and of the paper around it belongs to a line; each line's own
  area is a cell wide along it and a cell deep at its middle. The board is drawn as big as fits; at 360x640
  upright every board, also 6×6, has a cell of 44 px or more (`MIN_CELL`; the smoke part `kamertje` measures
  it at 320x568, 360x640, 390x844, 568x320 and 844x390: the 6×6 board gets 44 px at 320x568 and 45 px sideways at
  568x320, 50 px at 360x640, the smaller boards more).
- **Keyboard and screen readers**: every line also has its own button (invisible, under the drawing,
  `pointer-events: none`) with a roving focus: one button in the tab order, the arrow keys move over the
  lines (left and right along a row of lines, up and down to the nearest line of the next row), Home and
  End to the first and last; a focused line lights up on the board like under a finger. Each is named
  "Lijn tussen A1 en B1" (the dots as on a map: a letter per column, a number per row, A1 top left), or
  "..., al getekend"; Enter or Space draws it. The status line (`aria-live`) says what happened and whose
  turn it is ("De computer tekende de lijn tussen B2 en C2. Jij bent aan de beurt.", "Een hokje voor
  jou! Je mag nog een lijn."). A drawn line only says "Die lijn staat er al. Kies een andere." (calm, never
  "fout"). The line buttons take no pointer events (a tap goes to the board, which finds the nearest line), so a
  phone's screen reader reaches them by swiping from one to the next and draws with a double tap, not by exploring
  the board with a finger.

## The friends

The players are Disco's three friends, picked in the menu by a tap (as Vier op een rij's tokens): Blokje (an
orange square), Bol (a blue circle) and Punt (a purple triangle). A closed box gets a light tint of its
owner's colour **and** the owner's sign in its middle (a small square, circle or triangle), so the two
players' boxes differ by shape as well as by colour, for children who see colours differently. Against the
computer the computer plays a friend too, with the robot beside its name. The turn chips under the board
(beside it sideways) show each friend, the name and the score.

## Calm

- No timer, no speed, no "fout". Nothing is ever lost in play; leaving for the menu keeps the game for as
  long as the app stays open (**Verder spelen**).
- **Zet terugnemen** (top right; as Schaken's `schaak-terug`): against the computer it takes back the child's
  last line and everything the computer drew after it; together it takes back the last line. It also works
  after the end, so a child can look again and try another way; the end line and Verder go. A game counts one
  win at most (`game.counted`).
- **The final board stays in sight** (`eindbord`, as in the other board games, `web/js/endboard.js`): the side
  panel says "Jij wint! 9 tegen 7 hokjes. Bekijk hoe het afliep." with **Verder**, which opens the end card
  (the winner's friend, the score, **Nog een keer**, **Bekijk het bord**, **Menu**; after the computer won
  also **Zet terugnemen**). A draw: "Gelijkspel!" and "Evenveel hokjes. Goed gespeeld, allebei!".

## Free and full

As Vier op een rij: the free part is the three small boards (2×2, 3×3, 4×4), playing together and the easy
and medium computer on them. The full version adds the big boards (5×5 and 6×6, for 8-10) and Moeilijk
(`meta.js`). Locked choices sit in the menu's Volledige versie fold; a tap offers the full version (only OK on
the website). Mark's first suggestion also put Samen spelen in the full version; it is free here to mirror
Vier op een rij (one line in `meta.js` to change; the question to Mark is [#352](https://github.com/MWest2020/bazibo/issues/352), default: free).

## Save

`games.kamertje`: `stars` (`cpu-<size>-<level>`: wins, only up), `setup` ({ size, mode, level }), `friends`
(two of blokje, bol, punt) and `duoStarter` ({ size: 1|2 }). All plain values that Voortgang overzetten
already carries (`sanitizePayload`'s counters and options).

## Tests

- `tests/kamertje.test.js`: the lines and boxes of every board, the names of the dots, the extra turn, two
  boxes with one line, the end and the draw, the nearest line to a tap over the whole board, the arrow keys
  (every line reachable), every level only free lines to the end of every board, every level takes a box on
  offer, medium and hard never give a third side while a safe line is left, medium's smallest gift, chain
  counting (`endValue`), hard leaving the last two of a long chain and opening a chain of two in the middle,
  the balance (a simple child beats easy; medium and hard beat easy; hard beats medium more often than not,
  and medium still beats hard sometimes), hard's speed, the free part, the save keys, the art rules and
  the release flag.
- Smoke part `kamertje` (`tests/smoke.py kamertje`, the flag forced on): `kamertje_hidden` (flag off: no
  tile, no way in, the Plannen and Roadmap lines hidden), `kamertje_flow` (a whole game against easy on 3×3 by
  real taps at 360x640 to the end card, the highlight under a finger that slides off, a take-back, keep
  playing, the win counted once; Samen spelen with the extra turn; the locked choices offer only OK; axe on
  the menu, the board and the end), `kamertje_keys` (the roving focus and Enter), `kamertje_layouts` (every
  board at 320x568 and 360x640 with its cell size, sideways, the dark look and a classroom display).
