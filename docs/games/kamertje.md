# Kamertje verhuren

Dots and Boxes (German: Käsekästchen), in `web/games/kamertje/` (rules in `rules.js`, the computer in `ai.js`,
the friends' colours and signs, the menu boards and the tile drawn as SVG in `art.js`, the screens in
`kamertje.js`). Mark's chat of 12 Dec 2026, around 00:00: "bazibo. dots en boxes als spel. zet aub klaar".
A public-domain pen-and-paper game, played with its usual rules; the board, the art and the computer are our
own (nothing taken from another app). Behind the release flag `kamertje`: `'test'` (the acceptance site only) until Mark's
"Top zo goed, mag live" (mail of 12 Dec 2026, 12:59, on the boards per age and the dot-to-dot lines of #359), `true`
since; the kill switch can turn it off again ([release flags](../reference/release-flags.md)).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): think ahead: avoid drawing the third side of a box.
- **Secondary:** Inhibitory control (EF): hold back the tempting line that gives the other player a box.

## Rules

- A board of dots. Players take turns drawing one line between two neighbouring dots (across or down,
  never diagonally).
- Whoever draws the fourth side of a box closes it: the box gets that player's colour and sign, scores one,
  and that player draws again. One line can close two boxes at once (two points, one extra turn).
- When every box is closed the game is over: the most boxes wins. The same number is a draw ("Gelijkspel!"),
  which can happen on the boards with an even number of boxes (6×6, 8×8, 10×10).

## Boards and ages

Mark's mail of 12 Dec 2026, after trying it on acceptance: "3 jaar 3x3, 4 jaar 5x5, 6-7 6x6, 8 8x8 of 10x10".
Mapped onto the app's age bands (3-5, 6-7, 8-10; `SIZES[id].band`, `sizesForBand` in `rules.js`): 3-5 gets 3×3
and 5×5, 6-7 gets 6×6, 8-10 gets 8×8 and 10×10. The menu shows each board with "vanaf N jaar". The 2×2 and 4×4
boards of the first version are gone from the menu (the game was only on acceptance, so no player had them).

| Board | Boxes | Lines | From age | Band | Free | Where |
|---|---|---|---|---|---|---|
| 3 bij 3 | 9 | 24 | 3 | 3-5 | yes | everywhere |
| 5 bij 5 | 25 | 60 | 4 | 3-5 | full version | everywhere |
| 6 bij 6 | 36 | 84 | 6 | 6-7 | yes | everywhere |
| 8 bij 8 | 64 | 144 | 8 | 8-10 | yes | everywhere |
| 10 bij 10 | 100 | 220 | 8 | 8-10 | full version | from a tablet (shorter side 560 px or more) |

**10×10 only from a tablet** (`minShort`, `sizeFits`): on a phone it would get cells of about 32 px (360 px
wide: 344 px over 10.76 cells), too small for a child's finger and for the boxes' signs. Turning the phone
does not help a square board (its shorter side stays the limit), and pinch-zoom with a pan fights the finger
that draws and is hard for young children. So a phone (shorter side under 560 px) does not show 10×10 at all;
8×8 is its biggest board. A 10×10 chosen on a tablet opens as 8×8 on a phone (`fitSize`). On a tablet 10×10
gets 66 px or more (768x1024).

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

Mark's mail of 12 Dec 2026: "strepen trekken werkt niet lekker, vaak pakt hij de verkeerde lijn. Iets groter en
oplichten welke dot?". The first version lit the free line nearest to the finger and drew the one under the
finger when it let go; a child who draws from dot to dot, as on paper, lets go on a dot, where four lines meet,
so it often drew the wrong one. Now a line is drawn **from dot to dot** (pure and tested in `rules.js`:
`nearestDot`, `dragTarget`, `dragLine`, `tapLine`, `dotZone`, `freeNeighbours`):

- **Finger down**: the nearest dot lights up (bigger, ringed and with a glow in the colour of the player whose
  turn it is), with a ring on each neighbour it has a free line to. Every point of the board and its paper
  belongs to its nearest dot, so a dot's own area is a whole cell (44 px or more up to 6×6 on a phone, 34 px or
  more for 8×8).
- **Slide** toward a neighbour: that line lights up in the player's colour and the dot it goes to lights up
  too. Only the **direction** of the slide counts, measured from the dot (not from where the finger went down),
  never where exactly it stops: a slide of 0.3 to 1.6 cells (`DRAG_MIN`, `DRAG_MAX`) that is clearly across or
  clearly down (the smaller part at most 0.75 of the larger, `DIAG`: about 37 degrees either side) picks that
  neighbour. Too short, too diagonal, too far past the neighbour, off the dots, or off the board's paper by more
  than 0.3 cell (`OFF`): nothing is lit.
- **Let go**: draws the lit line. Nothing lit, nothing drawn (sliding off the board is the way to change your
  mind). A line that is already there says "Die lijn staat er al. Kies een andere.".
- **A tap** (the finger moved less than the larger of 10 px and a quarter cell): a tap clearly on one line,
  away from the dots (more than `dotZone` from every dot: 16 px, at least 0.22 and at most 0.4 of a cell; within
  0.32 cell of the line and 0.12 cell nearer to it than to any other, `TAP_NEAR`, `TAP_GAP`), draws that line,
  lit while the finger is down. A tap on a dot, or between lines, draws nothing and the status says "Zet je
  vinger op een stip en schuif naar de stip ernaast.". On the small cells of 8×8 much of a line is near a dot or
  near another line, so there the slide is the way. A tapped dot does not stay chosen for a second tap on a
  neighbour (tap A, then tap B): a child tapping at lines near their dots would then get lines it did not mean,
  the very thing Mark saw.
- **The dots**: radius 0.12 cell and at least 5.5 px (`DOT_R`, `DOT_MIN_PX`), up to 0.17 cell on the big boards,
  ink `#28245c` on the cream paper (the board keeps its paper in the dark look). A lit dot is 1.75 times that
  with a ring and a glow of 0.3 cell or more.

**Wrong lines, measured** by the smoke part `kamertje_touch` (real touch through Chromium, the finger down and up
each up to 10 px off its dot in both directions, six moves between that wander up to 4 px; 40 random free lines
per board; taps up to 10 px off a line's middle), before (main at 20728e2, the old finger) and after:

| Board (screen) | Drag, wrong before | Drag, wrong after | Tap on a line, wrong before | Tap on a line, wrong after |
|---|---|---|---|---|
| 3×3 (360x640) | 18 of 40 (45%) | 0 of 40 | 0 of 40 (none missed) | 0 of 40 (none missed) |
| 5×5 (360x640) | 21 of 40 (52%) | 0 of 40 | 0 of 40 (none missed) | 0 of 40 (none missed) |
| 6×6 (360x640) | 22 of 40 (55%) | 0 of 40 | 0 of 40 (none missed) | 0 of 40 (3 drew nothing) |
| 8×8 (360x640, 320x568, 844x390) | not offered | 0 of 120 | not offered | 0 of 120 (57 drew nothing: near a dot or a corner) |
| 10×10 (768x1024) | not offered | 0 of 40 | not offered | 0 of 40 (none missed) |
| **All** | **61 of 120 (51%)** | **0 of 280** | 0 of 120 | 0 of 280 (60 drew nothing) |

A slide never drew nothing after the change (0 of 280). A tap that draws nothing says how to draw instead.

- **Keyboard and screen readers**: every line also has its own button (invisible, under the drawing,
  `pointer-events: none`) with a roving focus: one button in the tab order, the arrow keys move over the
  lines (left and right along a row of lines, up and down to the nearest line of the next row), Home and
  End to the first and last; a focused line lights up on the board like under a finger. Each is named
  "Lijn tussen A1 en B1" (the dots as on a map: a letter per column, a number per row, A1 top left), or
  "..., al getekend"; Enter or Space draws it. The status line (`aria-live`) says what happened and whose
  turn it is ("De computer tekende de lijn tussen B2 en C2. Jij bent aan de beurt.", "Een hokje voor
  jou! Je mag nog een lijn."). A drawn line only says "Die lijn staat er al. Kies een andere." (calm, never
  "fout"). The line buttons take no pointer events (a finger goes to the board), so a phone's screen reader
  reaches them by swiping from one to the next and draws with a double tap, not by exploring the board with
  a finger. This stays line-first: a line is one step for a key, where dot first would be two.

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

The smallest board of each age band is free: 3×3 (3-5), 6×6 (6-7) and 8×8 (8-10), with playing together and
the easy and medium computer on them. The full version adds the bigger board of a band, 5×5 (3-5) and 10×10
(8-10, tablets only), and Moeilijk (`meta.js`). So every age has a free board, as before (when 2×2 to 4×4 were
free and the two 8-10 boards, 5×5 and 6×6, full). Locked choices sit in the menu's Volledige versie fold; a tap offers the full version (only OK on
the website). Mark's first suggestion also put Samen spelen in the full version; it is free here to mirror
Vier op een rij (one line in `meta.js` to change). The question to Mark was [#352](https://github.com/MWest2020/bazibo/issues/352); he did not
object, so the default stands: Samen spelen is free (closed on 12 Dec 2026, when the game went live).

## Save

`games.kamertje`: `stars` (`cpu-<size>-<level>`: wins, only up), `setup` ({ size, mode, level }), `friends`
(two of blokje, bol, punt) and `duoStarter` ({ size: 1|2 }). All plain values that Voortgang overzetten
already carries (`sanitizePayload`'s counters and options).

## Tests

- `tests/kamertje.test.js`: the lines and boxes of every board, the boards per age band (3-5: 3×3 and 5×5,
  6-7: 6×6, 8-10: 8×8 and 10×10) and the screens they fit (10×10 only from 560 px), the names of the dots, the
  extra turn, two boxes with one line, the end and the draw, the finger (the nearest dot over the whole board
  and its paper; a slide's direction picks the neighbour; too short, diagonal, far or off the dots: nothing;
  4000 jittered slides per board at its smallest cell, 10 px off at both ends, never another line; taps on a
  line: that line or nothing, never another; a tap on a dot or in a box: nothing; the dots a finger can go to),
  the arrow keys (every line reachable), every level only free lines to the end of every board, every level
  takes a box on offer, medium and hard never give a third side while a safe line is left, medium's smallest
  gift, chain counting (`endValue`), hard leaving the last two of a long chain and opening a chain of two in the
  middle, the balance (a simple child beats easy; medium and hard beat easy; hard beats medium more often than
  not, and medium still beats hard sometimes), hard's speed on every board, the free part (the smallest board of
  each band), the save keys, the art rules and the release flag.
- Smoke part `kamertje` (`tests/smoke.py kamertje`, the flag forced on): `kamertje_hidden` (the flag forced off with
  ?test, as after a kill: no tile, no way in; the Plannen and Roadmap lines hidden only while release.js has it off), `kamertje_flow` (at 360x640: the menu without 10×10;
  a finger down near a dot lights it and rings its neighbours, a crooked slide lights the line and the next dot,
  sliding off the board draws nothing, a tap on a dot says how; a whole game against easy on 3×3 dot to dot by
  real touch to the end card, a take-back, keep playing, the win counted once; Samen spelen with the extra
  turn; the locked choices offer only OK; axe on the menu, the board and the end), `kamertje_keys` (the roving
  focus and Enter), `kamertje_layouts` (every board offered at 320x568, 360x640, 390x844, 568x320, 844x390,
  768x1024 and 1024x768 with its cell size and a box drawn dot to dot by real touch, 10×10 only on the tablets;
  the dark look with a lit slide; a classroom display), `kamertje_touch` (also alone as `kamertje-touch`: the
  wrong-line rate by real touch, jittered slides and taps on every board, see [Playing a line](#playing-a-line)).

## Tafelstand ('tafelstand')

Behind the release flag `'tafelstand'` (#366, live since Mark's "alles mag live" (15 Dec 2026); [release flags](../reference/release-flags.md)): in a game of two children together the header has a button **Tafelstand**. Pressed, the turn panel (who is at the turn and the status line) turns 180 degrees to face the child across the table while player 2 is at the turn, and back for the other child; at the end it faces player 1. The board never turns. Remembered per game on this device (`games.kamertje.tafel`). Not against the computer. Shared with the other two-player games in `web/js/tafelstand.js`.
