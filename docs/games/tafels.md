# Tafels

Times Tables (German: Einmaleins), in `web/games/tafels/` (the rules in `rules.js`, the dots, the tile and the
menu picture drawn as SVG in `art.js`, the screens in `tafels.js`, the strings in `strings.js`). Issue #367,
from the December research on what Bazibo misses for 7-10 (Mark's mail "Volgende week", 12 Dec 2026); Mark's
reply to the digest of 14 Dec 2026: "ja, laat maar een preview zien". Our own design, nothing taken from another
app. Behind the release flag `tafels`: `'test'` (the acceptance site only) until Mark's live, `true` since his "Leuk, maar
kan het blikje vallen? Dan live." (mail of 15 Dec 2026, evening; the can falls since #450)
([release flags](../reference/release-flags.md)).

Ages 6-10, in Leren, right after Kangoeroe op de getallenlijn.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Arithmetic: the tables 1 to 10, with dots and a helping sum after a miss.
- **Secondary:** Number sense: groups of equal size.
- **EF:** not trained (knowledge): fact retrieval; the sum stays on screen.

## How it plays

- **The menu:** "Kies je tafels": the tables 1 to 10 as toggles (`aria-pressed`). A tap switches a table on or
  off; the last one stays on ("Eén tafel blijft aan."). The line under them says what is chosen ("Je oefent de
  tafels van 2, 5 en 10."). The choice is saved (`tables`) and starts as 2, 5 and 10. **Oefen 10 sommen** starts
  a round.
- **A round:** ten sums from the chosen tables, one at a time, `a × b = ?` in big numbers, with four numbers to
  tap. The table stands first or second (half the sums are turned round), so 3 × 8 and 8 × 3 both come up. Each
  fact at most once a round (with the tables of 5 and 10 both chosen, 5 × 10 and 10 × 5 are one fact), never the
  same sum twice in a row; with one table the ten sums are exactly 1 to 10 in a shuffled order.
- **The other numbers** are near misses, the way children slip: one group more or less (`a × (b ± 1)`), the
  neighbouring table (`(a ± 1) × b`), one or two off, ten off.
- **Right:** the number turns green, the sum shows its answer, a soft chime, "Goed zo! 6 × 7 = 42.", and after a
  moment (`GOOD_MS`) the next sum. A dot fills in the progress row.
- **Not yet:** the number rests (quiet ink, a dashed edge, `aria-disabled`; a tap on it does nothing), a soft
  boop, "Nog niet. Kijk eens naar de stippen.", and the support opens. After a second miss (`GLOW_AFTER`) the
  answer glows with an orange ring: "Het getal dat licht geeft, is het. Tel maar na!". No red, no buzzer, no
  "fout"; a sum is never a dead end.
- **The light bulb** in the bar opens the same support at any moment (and closes it again).
- **The end card:** stars, "8 van de 10 sommen in één keer goed.", Nog 10 sommen, Andere tafels; without the
  full version also a line about the other tables and Meer tafels (the offer over the menu).

## Tafelbord (the board game)

Mark's mail of 15 Dec 2026 on the preview: "de tafels... is niet echt een spelletje? kunnen we er wat mee? onderzoek of
er tafelspelletjes zijn". The research (classroom games and calm apps, concepts only) chose a board of products for two
players; the rules are ours, nothing is taken from another product (`bord.js`, the screen in `bord-ui.js`). It is a
part of Tafels behind the same flag `tafels`, no flag of its own: it goes live with Tafels.

- **The menu:** under "Oefen 10 sommen" the heading **Tafelbord** with four cards: Tegen Bol and Samen spelen on the
  small board (free), and the same on the big board (full version, in the fold). A game left with the back button is
  kept while the app stays open: **Verder met Tafelbord**.
- **The boards:** every product of the factors once, from small to big. Small: the free tables 1, 2, 5 and 10, nine
  squares (1, 2, 4, 5, 10, 20, 25, 50, 100) in 3 × 3, three in a row. Big: all 42 products of 1-10 in 6 columns of
  7 rows, four in a row (across, down or slanting).
- **A turn:** under the board two strips of numbers, each with an orange arrow. The child taps a number on one strip
  (that arrow moves there), the sum of the two arrows shows ("3 × 4 = ?"), and the child taps its answer on the board:
  the square gets the player's sign (Blokje a square, Bol a circle, each with its own tint, from Kamertje verhuren).
  Only one arrow moves a turn, so what you leave standing is where the other player starts: that is the game.
- **Never wrong, never stuck:** a square that is not the answer rests (dashed, quiet ink, `aria-disabled`) and the
  line says "3 × 4 is 3 groepjes van 4"; after a second miss (`GLOW_AFTER`) the right square glows. The right answer
  on a square that is taken sends the arrow back ("12 is al bezet. Verzet een pijl naar een ander getal."). When no
  move of one arrow reaches a free square, the player taps any free square (the arrows jump to two factors of it).
  A full board without a row is a draw: "Goed gespeeld, allebei!".
- **Bol** moves after a short pause, one step at a time so a child can follow it (the arrow, then the sign). It is
  gentle on purpose (`computerMove`): it sees a winning square only half the time, never blocks on purpose, and uses
  only the board and the arrows. Thresholds in `tests/tafelbord.test.js`: a child who thinks a little (`sensibleMove`,
  the tests' model) wins 65%+ on the small board (90%+ won or drawn) and 85%+ on the big one; against random taps Bol
  still wins 10%+.
- **Calm:** no clock, no stars, no score; the next turn comes only after a move. Saved: only `howSeen.bord` (its
  how-to card).
- **Screens:** squares and strip numbers 48 px or more from 320 px up; sideways the board stands left and the strips
  right. Dark look: the squares and numbers are light paper (style.css).

## Blikjes spuiten (the cans)

Mark's mail of 15 Dec 2026: "Voor tafels... Misschien maken we het leuk om met een waterpistool op blikjes te schieten die
de juiste cijfers heeft? Verkeerd blikje is uitkomst vertellen en nee... dat is niet het juiste antwoord". A part of
Tafels behind the same flag `tafels`, no flag of its own (the rules in `blik.js`, the screen in `blik-ui.js`, the
pictures in `art.js`). English "Can splash", German "Dosen spritzen". Our own idea of a fair game, nothing taken from
another product.

- **The menu:** under "Oefen 10 sommen" the heading **Blikjes spuiten** with one card ("Met jouw tafels"). It plays the
  tables chosen above, so it is free with 1, 2, 5 and 10 and has every table in the full version, with no lock of its
  own. A round left with the back button is kept while the app stays open: **Verder met Blikjes spuiten**.
- **A round:** ten sums from the chosen tables (`makeRound`, the same sums and near misses as a round of Oefen 10
  sommen). The sum stands at the top ("3 × 4 = ?"), the line asks "Welk blikje is 3 × 4?", and four tin cans with the
  numbers stand on a wooden fence; a toy water squirter (round, with a see-through tank, never a real gun's shape)
  stands below.
- **The right can:** the squirter turns to it, a jet of water flies, the can is knocked off the fence with a splash, a
  soft "pssht" and a tin "tonk": it flies up a little, falls in front of the fence onto the grass, lying on its side,
  with a hollow "klonk" (`canLand`), bounces once (a softer klonk) and rolls away out of the scene, to the side away
  from the squirter (Mark's mail of 15 Dec 2026 on the preview: "Leuk, maar kan het blikje vallen?"; the way is
  measured in the scene by `fallPath`, the motion is `tk-fall` in tafels.css). "Raak! 3 × 4 = 12." and the sum shows
  its answer; after a moment new cans stand for the next sum, and a dot fills in the progress row.
- **Another can:** the jet flies, the can wobbles and stays: it rests (pale, a dashed ring, `aria-disabled`; a tap on
  it does nothing) with a soft boop, and the line tells the sum kindly, in Mark's words: "Nee, dat is niet het goede
  antwoord. 3 × 4 is 12." The right can glows orange at once (`GLOW_AFTER` 1), so a sum is never a dead end. No red,
  no buzzer, no "fout".
- **Voorlezen:** with it on (Aan or Aan, meteen voorlezen) that kind line is read aloud by itself, in the tap, the one
  line any game reads without its speaker button (`shell.say`, [Voorlezen](../reference/shell-ui.md#voorlezen)); the
  header's speaker reads the line at any moment. The other lines are read only on the speaker.
- **The end card:** "Alle blikjes zijn om!", "Tien sommen, tien natte blikjes. Goed gespoten!", Nog een keer and
  Andere tafels; without the full version also the line about the other tables and Meer tafels (the offer over the
  menu).
- **Calm:** no clock, no timer, no lives, no score, no stars; the next sum comes only after the right can. Saved: only
  `howSeen.blik` (its how-to card).
- **Looks:** each can its own colour and pattern (purple stripes, orange dots, green zigzag, blue rings), so they
  differ by shape as well as colour; the looks move on each sum. The number is HTML on the can's paper label (no text
  in a drawing). Upright the sum and the line stand above the fence; sideways on a phone they stand left of it. With
  reduced motion nothing flies, wobbles or falls: the jet stands for a moment and the hit can lies still on the grass. Dark look: the
  scene is light paper (style.css).

## The support

- **The dots:** the sum as a grid, `a` rows of `b` dots ("6 keer 7" is six groups of seven), with a little gap
  after every fifth row and column, so 5 and 10 are seen without counting one by one.
- **A helping sum** (`support` in `rules.js`) from a table the child knows (1, 2, 5, 10):
  - `b` is one of those and `a` is not: turn it round ("Draai het om: 7 × 2 is net zoveel als 2 × 7."), and the
    Draai button gets an orange ring;
  - 3 = 2 + 1, 4 = 2 + 2, 6 = 5 + 1, 7 = 5 + 2 groups: "Je weet 5 × 7 = 35. Doe er nog 1 × 7 = 7 bij." The rows
    of the first part are round purple dots, the rows added orange rounded squares (shape and colour differ);
  - 8 = 10 − 2, 9 = 10 − 1: "Je weet 10 × 4 = 40. Haal er 1 × 4 = 4 af." Ten rows are drawn, the ones taken
    away hollow and dashed;
  - 2, 5, 10 and 1 groups: double, half of ten groups, a 0 after it, one group.

  The helping sum never says the answer; the child adds or takes away the last step. `supportValue` proves it
  always comes to the answer (unit and solvable tests).
- **Draai** turns the dots a quarter (`b` rows of `a`, a short turn animation, none with reduced motion):
  "6 × 7 = 7 × 6: dezelfde stippen, alleen gedraaid."

## Calm

No clock, no timer, nothing faster with progress; the next sum comes only after a right answer. Stars count
slips, never time: a miss or opening the light bulb is one slip a sum (the bulb counts once, and not after a
miss). A round: at most one slip 3 stars, up to four 2, more 1 (`starsFor`). Each table gets the stars of its own
sums in that round (`tableStars`; a fact of two chosen tables, 10 × 5 with the 5 and the 10, counts for both), only ever raised, shown on its toggle once played.

German writes the times sign as a dot ("7 · 8"), as German primary schools do (`tafels.times`).

**Groeiend plantje of diertje** (flag `'ouders-groeien'`, a parent's choice in Settings › Voor ouders; [shell UI](../reference/shell-ui.md#groeiend-plantje-of-diertje)): every finished round grows a plant (or hatches an egg) one step, shown big above the stars on the end card; grown after 5 rounds in this game. its own plant in Blikjes spuiten; Nothing shows while the child plays; mistakes do not matter, a round left halfway does not count.

## Free and full

Free: the tables of 1, 2, 5 and 10 (`meta.freeTables`), the ones a child learns first. The tables of 3, 4, 6,
7, 8 and 9 are the full version: their toggles carry the lock and sit in the "Volledige versie" fold
(`foldLocked`); a tap offers the full version (on the web only OK). Without the full version a saved choice keeps
only its free tables (`cleanChoice`), and the end card offers Meer tafels.

## Save

`games.tafels`: `stars` per table (`t1` … `t10`, `recordStars`), `tables` (the chosen tables, an array of
numbers; travels through Voortgang overzetten as a small option) and `howSeen` (`{ play: true }`, the how-to
card). Nothing else: no answers, no times.

## A note on the parental gate

The parental gate (`web/js/parental-gate.js`) asks a times sum in words ("Hoeveel is zeven keer acht?", 6-12
times 3-9). A child who practises the tables here and reads well gets closer to answering it. So in Tafels, with the flag
`'tafels-vraag'` (live since Mark's "alles mag live" (15 Dec 2026), #424, shown once Tafels itself is on; proposed in the mail of 14 Dec 2026 on the Tafels preview, default
"tafels-vraag ja"), the gate asks a written-out number of four digits to type in digits instead: "Welk getal is
dit: achtduizend vierhonderdzevenenvijftig?" (`makeNumberQuestion`, `numberWords`: 2111-9999 without a zero,
so every part is said; Dutch with a space after "duizend" and the diaeresis of tweeëntwintig, English with "and",
German as one word). Nothing to calculate or guess, and a long written-out number is hard to read before groep 6.
`askParent` asks it only while a Tafels screen is active; everywhere else the times sum stays. The field then takes
four digits (`gate.digits`). Tests: `tests/gate.test.js`; smoke `tafels_vraag` (part `tafels`).

## Tests

- `tests/tafels.test.js`: the free part, `cleanChoice` and `toggleChoice`, rounds (ten sums from the chosen
  tables, each fact once, never twice in a row, both orders), the near misses, stars per round and per table, the
  helping sum for all 100 sums, the dots (one per unit, parts by shape, no ids, url(#), `<use>`, styles or text),
  every string in three languages (German "du", no "fout"/"wrong"/"falsch"), and no clock, network or storage of
  its own in the code, no red in the stylesheet.
- `tests/tafels.solvable.test.js`: every round for every choice of tables (all 1023) over 40 seeds: one right
  number among four different ones, the helping sum and the dots (turned or not) come to the answer, and tapping
  the numbers in turn reaches the answer or its glow.
- `tests/tafelbord.test.js`: the boards (every product once, sorted), the lines, a move, a win and a draw, never
  stuck, Bol's thresholds, Bol sees only the board, the pictures, the screen and its back button.
  `tests/tafels.solvable.test.js` also plays Tafelbord out on both boards over 250 seeds each against Bol (random and
  sensible child) and together: every game ends with a whole row or a full board, and no turn is a dead end.
- `tests/tafelblik.test.js`: Blikjes spuiten's round (ten sums, four cans, one answer), the looks, a miss (the can rests,
  the answer glows, a resting can does nothing), the round to its end over 200 seeds by the worst child, the kind line
  in three languages (no lives, score or speed), the pictures, the screen, its way back and its Voorlezen line.
  `tests/tafels.solvable.test.js` also plays Blikjes spuiten for every choice of tables over 8 seeds each.
- Smoke (`tests/smoke.py tafels`): `tafels_hidden`, `tafels_flow`, `tafels_vraag` (the gate with `tafels-vraag`), `tafels_layouts` (also alone as
  `tafels-layouts`), `tafelbord_flow` (also alone as `tafelbord`), `tafelblik_flow` (also alone as `tafelblik`); see
  [run and test](../how-to/run-and-test.md).
