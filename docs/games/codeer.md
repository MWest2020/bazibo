# Code

Code (English: Code, German: Code, French: Code, Spanish: Código), id `codeer`, in `web/games/codeer/`: the rules and
the solver in `rules.js` (pure), the 48 menu puzzles in `puzzles.js` (written by `tools/gen-codeer.mjs`, never by
hand), the garden, the cards and the tile drawn as SVG in `art.js`, the screens in `codeer.js`, the strings in
`strings.js`. Mark's mail of 15 Dec 2026: "nog gewerkt aan ... Bazibo Code!", after the analysis of 14 Dec 2026
(programmeren voor kinderen: what exists, what is missing); he did not answer its four questions, so their defaults
hold: inside Bazibo, Egeltje as the lead, the whole set Volgorde free, and concepts only
(no name, level, picture or text of another coding app). Behind the release flag `codeer`: `'test'` (the acceptance
site only) until Mark says live ([release flags](../reference/release-flags.md)).

The id is `codeer`, not `code`: the shell's `code.*` strings, `#btn-code` and the code screens are the unlock code's.

Ages 3-10, in Leren right after Egeltje (the same hedgehog). It was in Puzzels after Treintje until Mark's mail of
16 Dec 2026: "top, maar kan het naar actie? of een nieuw segment? Het is voor mij learning of actie, niet echt een
puzzel." Leren, his first word, is where Egeltje's own maze already is; a new section for one game was not needed.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): plan then execute: lay all the arrow cards first, then Lopen; later Herhaal and the jump card.
- **Secondary:** Working memory (EF): keep Egeltje's way in mind while laying the row, without walking it.

## How it plays

- **The garden:** a board of 3x3 to 6x6 grass squares. Egeltje (the hedgehog of the garden maze, the same drawing)
  stands on one, one to three apples lie on others, hedges and (in Als-dan) puddles are in the way.
- **The row:** under the garden, the places for cards (`slots`: the fewest cards plus two in Volgorde and Appels
  rapen, plus one in Herhalen and Als-dan). The glowing empty place is where the next card goes; the free places
  after it are quiet outlines. The row's cards are 48 px, 44 px on short screens (portrait up to 760 px high, sideways up
  to 520 px), where Lopen becomes a square button beside the box (its word kept for screen readers) and, sideways,
  the bar is a column on the left, the garden next to it and the cards on the right.
- **The box:** the cards to lay, 56 px: the four arrows (each its own colour and way), from Herhalen also
  **Herhaal**, from Als-dan also the **jump card**; and the wis button (takes the card before the glowing place
  away). A **tap** on a card puts it in the glowing place (what a 3-year-old does); a **drag** puts it where it is
  let go: before a card of the row, at its end, or inside a Herhaal. A tap on a card in the row takes it away.
- **Herhaal:** in the box the card says **2×**; in the row a framed group headed by its number (2×). No round arrow
  anywhere (Mark, 19 Dec 2026: "de 2x moet niet een boogpijltje worden, maar een x beginnend met 2x, nog een keer
  klikken is 3x"). Tapping 2× again while the new Herhaal is still empty makes it 3× (then 4×, 5× and round to 2×;
  the line says "Herhaal 3 keer."), and so does a tap on the number in the row, also later. After a tap on Herhaal
  the next cards go into it (up to three), then into the row again; a tap on an empty place in a Herhaal or at the
  end of the row moves the glowing place there. No Herhaal inside a Herhaal (with cards in the open one, a tap on 2×
  puts a new one at the end of the row, and the line says so). The menu's and how-to's drawings show 2× drawn as
  lines (a drawing holds no text).
- **The jump card** is the condition ("als-dan"): when Egeltje stands in front of a puddle (in the way of its last
  step; at the start it faces right), Egeltje jumps over it to the square behind; no puddle, nothing happens. In a
  Herhaal the same card jumps in one round and only looks in another: that is where it is needed.
- **Lopen:** Egeltje does the cards one by one at one calm pace (`STEP_MS`, 520 ms a step, never faster), the card
  at work lifted and ringed, a Herhaal's rounds as little dots on its number. Lopen becomes Stop meanwhile (back to
  the start, nothing counted). An apple is picked up as Egeltje reaches it; the last one wins at once (later cards
  are not needed).
- **Not there yet:** a step into a hedge, out of the garden or into a puddle does not happen: Egeltje wiggles
  where it stands, the card it stopped on gets an orange ring, and the line says why ("Daar staat een heg. Verander
  een kaartje en probeer het nog eens."). Cards that end before the apple: "Egeltje is er nog niet. Er mist nog
  een stukje." Any change to the row puts Egeltje back on the start. No red, no buzzer, no "fout", no lives.
- **Help:** after a miss in Volgorde (two in the other sets) the footprints of a way show on the grass ("Kijk naar
  de pootjes"), after four misses the whole way as cards over the row ("Zo kan het. Leg deze kaartjes na."). The
  light bulb in the bar shows them sooner (the first tap the footprints, the second the way).
- **Stars** count misses and the help asked for with the bulb, never time or the number of cards: three with at
  most one miss and no bulb, two with at most three misses and at most the footprints asked, else one. The
  footprints that come by themselves cost nothing extra.
- **The win card:** stars, Egeltje with the apple, Volgende puzzel, Nog een keer, Puzzels; after the last free
  puzzle a line and Meer puzzels (the offer over the menu).
- **How-to cards** (each once, saved in `howSeen`): the first time ever (`how`), the first Herhalen puzzle
  (`loop`) and the first Als-dan puzzle (`hop`). Each has Voorlezen's speaker button (`speak: true`), and the
  status line is the play screen's line to read (`PLAY_LINES.codeer`).

## The sets

| Set | Ages | Cards | Puzzles |
|---|---|---|---|
| Volgorde (`t1`, free) | 3-5 | arrows | 3x3 then 4x4, one apple, 0-3 hedges; 1 to 6 cards, turning from 3 cards on |
| Appels rapen (`t2`) | 5-7 | arrows | 4x4 then 5x5, two or three apples, 2-5 hedges; 5 to 10 cards |
| Herhalen (`t3`) | 6-8 | arrows, Herhaal | 5x5 then 6x6; 2 to 6 cards, and the arrows alone need at least two more than the row has; several need a Herhaal of two or three cards |
| Als-dan (`t4`) | 8-10 | arrows, Herhaal, jump card | 5x5 then 6x6 with puddles (often a little stream across the garden); no way without jumping; from puzzle 3 on Herhaal is needed, from 4 on the jump card both jumps and looks in one Herhaal |

## Help after a bump ('codeer-hulp')

Mark's visual check of 22 Dec 2026 (his screenshot of Volgorde 8 after R R R): "Change a card?", on the line "The garden
ends there. Change a card and try again. Look at the paw prints: Egeltje can walk this way.": which card, and the
footprints started two squares away from Egeltje (it stood where it had stopped, the prints began after its start). Behind
the release flag `'codeer-hulp'` (`'test'`, [release flags](../reference/release-flags.md)):

- **Where:** an orange star on the side of Egeltje's square that it bumped into, on the line to the hedge or puddle, at the
  garden's end just inside the edge (`.cd-bump`, `bumpOf` in `rules.js`), and the same star in the corner of the card it
  stopped on (which keeps its orange ring). Gone with any change to the row and while Egeltje walks; it grows in once,
  still with reduced motion.
- **Short words** that name what to change, at most ten (tested): "Bots! Daar stopt de tuin. Verander het oranje
  pijltje.", "Bots! Daar staat een heg. Verander het oranje pijltje.", "Egeltje is er nog niet. Leg er een pijltje bij."
  (`codeer.oops.*`, in every language; non-Dutch proofread by a second reviewer). "Pijltje", the child's word of the how-to
  card, only where an arrow is what to change: a bump on an arrow, too short in Volgorde and Appels rapen. A bump on the
  jump card, or too short in Herhalen and Als-dan (where Herhaal may be what is missing), keeps the line of before
  (`missKey`).
- **The footprints** start on Egeltje's start square and every pair points the way Egeltje goes on from there (toes that
  way; `pawTrail`, `pawStep`), so the trail is one line from the start to the apple: "Volg de pootjes vanaf het begin."
- Off: exactly as before (`footprints`, `codeer.why.*`, `codeer.hint`).

## Rules and internals

- `rules.js` is pure and has everything: `parseBoard` (rows of `S` Egeltje, `A` apple, `#` hedge, `P` puddle, `.`),
  `run` (every step with its card, round, kind `step` / `jump` / `look` / `stop` and the end: `win`, `short`,
  `empty`, `hedge`, `edge`, `puddle`), the editing (`addCard`, `dropCard`, `removeAt`, `eraseLast`, `cycleCount`;
  they never change their input; `addCard` of Herhaal on an empty Herhaal's glowing place is `cycleCount`, why `count`), `starsFor`, `helpAfter`, `footprints`.
- `solve` is a shortest path (Dijkstra with a bucket queue) over Egeltje's states (square, facing, apples picked up),
  where each item the set allows is an edge costing its cards: the four arrows, the jump card, and every Herhaal
  with every count and every body of one to three cards. It gives the fewest cards and one way.
- `tools/gen-codeer.mjs` makes the puzzles with fixed seeds (Volgorde and Appels rapen as random gardens kept when
  their fewest cards are the wanted ones; Herhalen and Als-dan from a way with repeats laid on an empty garden, the
  puddles of Als-dan often stretched into a stream, kept only when Herhaal and the jump card are needed) and writes
  each puzzle's rows, fewest cards (`min`), places (`slots`) and way (`way`). About 1.5 minutes; run it only to
  change the puzzles, and keep a puzzle's id with its content (stars are kept per id).
- `tests/codeer.solvable.test.js` (the completability proof): every puzzle solved again (the fewest cards equal
  `min`, within `slots`), its way laid by `addCard` as taps lay it and walked to the last apple; Herhalen and Als-dan
  do not fit without Herhaal; Als-dan has no way without jumping and from puzzle 4 the jump card jumps and looks;
  random children's rows always end calmly with the orange ring on the card they stopped on; the footprints end on
  an apple. `tests/codeer.test.js`: the rules, the editing, stars and help, the pictures (no ids, `url(#)`, `<use>`,
  style or text), the strings in five languages, the shell's wiring, no clock, no red, no network.
- Smoke parts (`tests/smoke.py codeer`): `codeer_hidden` (no tile and no way in while the flag is off), `codeer_flow`
  (the tile in Leren right after Egeltje, none in Puzzels, the menu, the how-to card, a Volgorde puzzle by real taps with a miss, the footprints and
  the orange ring, then to the win card; a drag into the row; axe), `codeer_sets` (in the full version: a Herhalen
  puzzle and an Als-dan puzzle laid by taps, the count by taps on its number, walked to the win card; every set at
  320x568, 390x844 and sideways; the dark look).
- Leeftijden (`'ouders-leeftijd'`, `web/js/ages.js`): each set's heading and grid are tagged with its ages (`tagAges`), so
  a parent's age choice hides the sets outside it; `GAME_AGES.codeer` is 3-10 (README's row).
- Saved under `games.codeer`: stars per puzzle (`recordStars`, only ever raised), `howSeen` (`how`, `loop`, `hop`)
  and `lastSet`; all shapes `sanitizePayload` already knows. A puzzle in progress is kept in memory only (Verder
  spelen), like Limonade.
- Never: a clock, a timer, a faster walk with progress, lives, "fout", a red flash, a spoken voice (only Voorlezen,
  when a grown-up turned it on), a name or picture of another coding app or robot.
