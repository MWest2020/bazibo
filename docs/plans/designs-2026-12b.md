# Designs, December 2026 (b): Zoek de verschillen and Zoek de weg

A design round, nothing built for players. Mark's mail of 22 Dec 2026:

> "Bazibo zoek de verschillen. En doolhof, zoek de weg."

His rule is to see designs before anything big is built. What this round delivers: this page, 12 mockups
([the sheet](../design/mockups-2026-12b/contact-sheet.png), one PNG each in [png/](../design/mockups-2026-12b/png/),
their HTML in `docs/design/mockups-2026-12b/src/`), and a working try-out of each game on the acceptance site only:
**`/lab/verschillen.html`** and **`/lab/weg.html`** on https://bazibo-accept.pages.dev ([below](#the-try-outs-on-acceptance)).
The mockups are drawn around real content: they load the try-outs' generators and Verhalen's own scene art
(`src/data.js`), so the pictures, the differences and the mazes on the sheet are what the generators make. The visual
design is by the Fable model (the HTML shares the previous round's `kit.css` and `kit.js`; `render.py` and `sheet.py`
make the PNGs and the sheet again); agy (Gemini) critiqued it ([below](#critique-by-agy)).

![The 12 mockups on one sheet](../design/mockups-2026-12b/contact-sheet.png)

## Recommended order

1. **Zoek de verschillen** first: the content already exists (146 Verhalen scenes, more with every new story), the
   generator and the tap rules are working in the try-out, and it is a new kind of play in the app (looking closely).
2. **Zoek de weg** second, as its own game in Puzzels ([why not inside Egeltje](#egeltje-code-and-zoek-de-weg-what-differs)).
   The maze and the tracing are working in the try-out; most of the build is the three worlds' drawings.

Both are days of work each for the build (menu, strings in eight languages, saves, the smoke run, the completability
test), not weeks: the hard parts (generators, tap and trace rules) are done and tested here.

## 1. Zoek de verschillen: spot the differences

### The idea

Two pictures side by side (stacked on an upright phone, [v2](../design/mockups-2026-12b/png/v2-play-35.png); side by
side on a tablet, [v3](../design/mockups-2026-12b/png/v3-play-67-tab.png)). They look the same but a few things differ.
Tap a difference in either picture: both pictures get a ring there and a dot under the pictures fills with a tick. When
all are found: "Alles gevonden!" ([v5](../design/mockups-2026-12b/png/v5-end-tab.png)). English "Spot the difference",
German "Finde die Unterschiede" (proposals).

- **Where:** Puzzels, a new tile (id proposal `verschillen`).
- **Menu** ([v1](../design/mockups-2026-12b/png/v1-menu.png)): "Hoe oud ben je?" 3-5, 6-7, 8-10 (kept, like every menu
  choice), then the pictures as cards (the scene itself, small) and a **Willekeurig** card: a new picture with new
  differences every time.
- **Age bands:**

| Age | Differences | How big | Kinds of difference |
|---|---|---|---|
| 3-5 | 3 | at least 3% of the picture (a whole animal, a tree) | a thing gone or added, a thing that looks different (a box open or closed, a pot with or without its lid, another tree) |
| 6-7 | 5 | at least 1.2% | the above, and moved, bigger or smaller, lighter or darker |
| 8-10 | 7 | at least 0.4% (a pebble, an acorn), subtler | the above, and turned the other way (mirrored) |

- **No pressure:** no clock, no counter of taps, no lives. A tap on nothing leaves a small grey dotted ring that fades
  (never red, never a sound of "wrong"); it never counts. Stars count hints only (3 without a hint, 2 with one, 1 with
  more), never time or misses; 3-5 always gets 3 (the youngest tier is never losable).
- **Hint** (the lamp in the top bar, [v4](../design/mockups-2026-12b/png/v4-play-810.png)): a soft glow over the area of
  one difference not found yet, in both pictures (the area, not the thing: the child still finds it). After five misses
  in a row the lamp glows by itself (an offer, it does nothing on its own).
- **The end:** both pictures with every ring, "Alles gevonden!", the stars, **Nog een** (a new puzzle at the same age)
  and **Terug**.
- **Willekeurig** picks from the pictures the child has (the free ones, or all of them with the full version); the
  picture cards are grouped by book, and a done card carries a small star badge.

### Lots of content: the pictures come from Verhalen's scenes

Every Verhalen page is a scene as data (`web/games/verhalen/scenes.js`): a background and a list of things, each
`[thing, x, y, scale, options]`, drawn by `art.js`. That makes the differences programmatic: the generator
(`tools/lab/verschillen-gen.js`, pure, tested) takes a scene, and changes a few of its things in one of the two pictures:

| Kind | What changes | Shape, not colour |
|---|---|---|
| weg / erbij | a thing is not in one picture / an extra thing is (a bush, a small tree, stones, an acorn, a frog, a mouse, a cloud, sparkles, a heart) | presence |
| anders | another look of the same thing: a box open or closed, a pot with or without its lid, a lily with or without its flower, a round tree or a pine, a net open or closed | shape |
| verplaatst | a thing stands 55 to 90 units further along the ground | place |
| groter / kleiner | a thing is drawn 0.72 or 1.32 times as big | size |
| gespiegeld | a character faces the other way (only things that are not symmetric) | orientation |
| donkerder | a solid thing of at least 2% of the picture is drawn much darker (brightness 0.55); never lighter, since a lighter pale thing (a cloud) can vanish in black and white | lightness, so it shows in black and white |

The rules the generator keeps (all in `tests/lab-verschillen.test.js`):

- **Nothing floats** (Verhalen's own rule, `scenes.js`): a thing another stands on, sits in or is held by (the bird's
  bush, the mice's table) is never taken away, moved or resized; a thing that stands on another never moves. Added
  things stand on the background's near ground (read from `FLOORS`) or float as marks in the sky (clouds, sparkles).
- **Apart and big enough:** no two differences overlap (a margin of 22, 14 or 8 units by age); each is at least its
  band's size; the tap area is the difference grown by 30, 24 or 18 units of the 400 x 300 picture and at least 64 x 64
  units (`MIN_HIT`: 51 px on a 320 px wide picture, 57 px on a 390 px phone). A moved thing has two tap areas, its old
  and its new place, never the gap between them.
- **Varied:** at most two differences on the same kind of thing (no puzzle of three clouds), at most a set number of
  each kind (`MAX_PER_KIND`).
- **Nothing hangs in the air:** a thing with an effect mark drawn by it (the sleeping hare's zzz, motion lines) is
  never taken away, moved, resized or turned, or the mark would hang over nothing.
- **Dressing:** a scene with few things (Verhalen's average is 3.8) is first filled up with extra things that are the
  same in both pictures (up to 5, 7 or 10 things by age, never over a scene's own things; on the ground, or clouds in the
  sky), so a 7-difference puzzle does not empty the picture. Effect marks (wind, motion lines, zzz) are never part of a
  difference; loose little marks (sparkles, confetti, notes, a heart) can only be gone or added, never moved, resized or
  tinted, so a difference is a thing a child can point at and name.
- **Seeded:** the same scene and seed give the same puzzle (a picture card can keep its puzzle; Willekeurig takes a new seed).
- **How much:** with the real drawings measured in the browser (six seeds tried per scene), 109 of the 146 scenes hold
  a 3-5 puzzle, 105 a 6-7 and 75 an 8-10 (the rest have too few things, too little ground, or not enough room for seven
  apart differences with 64-unit tap areas), and every scene holds many puzzles (other seeds, other differences). So per
  age 75 to 109 pictures, each with endless variations, and every new Verhalen story adds its pages for free.

### Colour-blind children: never colour only

The app's rule is that pictures differ by shape and colour, never colour alone. Here every difference is a change of
presence, shape, place, size or orientation; the one change of "colour" is a change of **lightness** large enough to
see in black and white ([v6](../design/mockups-2026-12b/png/v6-grey-tab.png) shows a 6-7 puzzle in grayscale with every
difference labelled). The try-out has a **Zwart-wit** button to check any puzzle that way. For the build: a pixel test
like Verstoppertje's hint test (`verstop_hint_pixels`): each difference, rendered in grayscale, changes at least a set
share of its box's pixels. Found marks are a ring and a tick (a shape), and the progress dots fill **and** get a tick.

### Free and full version

- **Free:** the pictures of the free stories of each book (De schildpad en de haas, Anansi, Het vrouwtje van Stavoren,
  De Kamper steur, De hond en het bot, De vos en de raaf: Verhalen's own free part), at every age, each with new
  differences every time.
- **Full version:** every picture of every book that is on (Uit de Lage Landen and Esopet are live); Willekeurig then
  draws from all of them.
  The fold and `offerUnlock` as every game.

### Saves and privacy

Only the age chosen and stars per picture and age (`recordStars`). Nothing about taps, misses or time. No network, no
sound but the shell's tap and a soft chime per find.

## 2. Zoek de weg: a real maze, traced with a finger

### The idea

A maze seen from above. The character stands at the start, its goal waits at the end
([w2](../design/mockups-2026-12b/png/w2-tuin-35.png)). The child draws the way with a finger from the character; the
character walks along the line behind the finger. Reach the goal: "Gevonden!" ([w5](../design/mockups-2026-12b/png/w5-end.png)).
English "Find the way", German "Finde den Weg" (proposals); id proposal `zoekweg`.

- **Where:** Puzzels, a new tile.
- **Menu** ([w1](../design/mockups-2026-12b/png/w1-menu.png)): "Hoe oud ben je?" 3-5, 6-7, 8-10, then the world:
  **Tuin** (a ladybird to a flower, paths through flower beds), **Zee** (a small fish to a shell, between coral and
  rocks, [w3](../design/mockups-2026-12b/png/w3-zee-67.png)), **Ruimte** (a small rocket to a ringed planet, between
  asteroids, [w4](../design/mockups-2026-12b/png/w4-ruimte-810-tab.png)). Every maze is new ("Elke keer een nieuw doolhof").
- **Age bands** (the generator `tools/lab/weg-gen.js`, pure, tested over 300 seeds per band and screen):

| Age | Size (upright; turned on a wide screen) | Corridors | The way | Dead ends |
|---|---|---|---|---|
| 3-5 | 3 x 4 cells, paths 74% of a cell wide | straight (80% chance to go on straight) | 2 to 4 turns, 8-10 cells | 1 or 2: one real choice, never a single snake |
| 6-7 | 5 x 7, paths 64% | half straight | 5 to 12 turns, 15-31 cells | 2 or more |
| 8-10 | 7 x 10, paths 56% (about 52 px a cell on a 390 px phone) | bendy (20%) | 14 turns or more, 30 cells or more | 4 or more: a real maze |

- **A real maze:** one way from start to goal (a "perfect" maze: a seeded depth-first walk, every cell reachable,
  exactly one way between any two cells), the start in a corner, the goal the farthest cell on the far edges.
  Hard by size and bends, never by speed.
- **Calm:** no clock, no lives, nothing chases. A dead end is just a dead end: the child goes back over the line and it
  rubs out. Stars count hints only (3-5 always 3, in both games).
- **Start bottom left, goal on the top or right edge:** a right hand drawing up and on does not cover the way ahead.
- **Choices on the way:** the way passes at least 1, 2 or 4 crossings by age (`forks`), so even the 3-5 maze has a real
  choice before the goal, never a single snake with a dead end behind the goal.
- **Hint:** a few white dots along the way from where the line is; if the line is in a dead end, the dots first show
  the way back ("Ga eerst een stukje terug.").

### Forgiving tracing

How the line follows the finger ([w6](../design/mockups-2026-12b/png/w6-tracing.png) draws it), in `follow()` and
`cellAt()`, tested with wobbles, detours and quick swipes:

- The line runs from cell centre to cell centre, so a wobbly finger still draws a neat line in the middle of the path.
- **Sticky cells:** the finger must be well into the next cell (22% past the edge) before the line moves there, so a
  finger that wobbles on a wall never makes the line flicker.
- **Quick swipes:** a cell skipped by a fast finger, or a corner cut, is filled in along the open path (up to 2 cells,
  `JUMP`). A cell on the other side of a wall is always at least 3 steps round in a perfect maze, so a finger through a
  wall never draws a line round it.
- **A wall:** the line simply waits at its end until the finger comes back; no bump, no sound, no red.
- **Back:** moving back over the line rubs it out to there, but only with the finger near the middle of that cell
  (`BACK_NEAR`, 38% of a cell): a finger that cuts a corner over the line's last cells does not rub them out by accident
  (the browser check found exactly that in a U-turn). Putting the finger on any part of the line goes on from there.
- **Lifting the finger** keeps the line; start again from its end. A touch elsewhere makes the character wiggle and the
  line says "Begin bij het lieveheersbeestje."
- **Taps work too:** a tap on the path next to the line's end (or two cells along it) draws to there, for children who
  find dragging hard. For the build: the arrow keys draw one cell at a time, and on a touch screen with a screen reader
  (or as a setting for switch users) a pad of four 56 px arrow buttons under the maze does the same; the live line names
  the open ways, a dead end and the goal's direction ("Je kunt naar rechts en naar boven. De planeet is rechtsboven.").
- **Technique:** Pointer Events with `setPointerCapture` and `getCoalescedEvents()` (as the Aanraaktest),
  `touch-action: none`; the character walks 7 cells a second behind the finger, and stands on the line's end with
  reduced motion.

### The look

Garden walls are brown soil beds with leaves and small sprouts (not green, to stay away from Egeltje's hedges; no
flower that looks like the goal flower), the sea's are coral and pebbles, space's are a calm row of asteroids; the paths
carry no dots or marks along their middle (no pellet look). The child's line
and the found rings are the brand purple with a white edge: the Puzzels teal vanished on the green meadows. Starting
again is a round-arrow button in the top bar. The hint lamp sits in the top bar beside start-again, as in Zoek de verschillen.

### Egeltje, Code and Zoek de weg: what differs

Egeltje (id `doolhof`) is already a garden maze, and Code uses the same hedgehog. They overlap in "a character in a
maze", not in what the child does:

| | Egeltje | Code | Zoek de weg |
|---|---|---|---|
| What you do | collect letters or numbers in order, keep away from slow crows | lay arrow cards (and repeat, if-then), then press Lopen | find the one way from start to goal |
| The maze | loops everywhere, no dead ends on purpose (`maze.js` opens them all) | a small board, 3x3 to 6x6, hedges and puddles | a perfect maze: one way, dead ends |
| How you move | a swipe or arrow walks to the next crossing | a programme, run at a fixed pace | one continuous line with a finger |
| What it trains | letters, numbers, order | sequencing, loops, conditions: planning without moving | looking ahead along a route, visual scanning, hand control (the movement before writing) |
| Ages | 4-8 | 3-10 | 3-10 |
| Look | brown hedgehog, green hedges, crows | the same hedgehog on grass squares | ladybird, fish, rocket; flower beds, coral, asteroids; wide paths, no hedges |

So Zoek de weg gets its own look on purpose (no hedgehog, no hedges, no crows, no letters), and a different maze (dead
ends are the point). Mark wrote "doolhof, zoek de weg": doolhof is also Egeltje's id. The other reading, a fourth kind
"Zoek de weg" inside Egeltje's menu, would reuse the hedgehog but not its maze (Egeltje's has no dead ends, by its own
rule) nor its controls (steps, not tracing); that is question 2.

### Free and full version

- **Free:** Tuin at every age, every maze new (endless, but one world).
- **Full version:** Zee and Ruimte (and later worlds), with the fold and `offerUnlock` as every game.

### Saves and privacy

Only the last age and world chosen and stars per world and age. Nothing about the line, the time or the mistakes.
No network.

## The try-outs on acceptance

Two lab pages, on the acceptance site only, like the Aanraaktest and the Zandtest of the previous round:
`tools/lab/verschillen.html` and `tools/lab/weg.html` with their generators, staged by `tools/stage-accept.sh` into
`/lab/` and stopped from any shipping build by `tools/check-no-test-build.mjs` (the `lab/` folder). So they are never
in `web/`, on bazibo.nl or in an app: stricter than a `'test'` flag, and no tile, menu or string had to be added. Each
has its own CSP with `connect-src 'none'`: nothing is sent or kept. The one change in `web/` is a new export in
Verhalen's `art.js`, `sceneDataSvg`, which draws a scene given as data (each thing in its own group) for the try-out;
nothing in the app calls it.

- **https://bazibo-accept.pages.dev/lab/verschillen.html** (after the merge; and on the PR preview): the three ages,
  a random picture from all of Verhalen's scenes each time, the rings, the progress dots, Hint, Nog een, **Zwart-wit**
  (the colour-blind check) and **Laat zien** (shows every difference, for checking a puzzle). Under the buttons: which
  scene and which kinds of difference, to name a puzzle that looks wrong.
- **https://bazibo-accept.pages.dev/lab/weg.html**: the three ages and the three worlds (simple drawings, not the
  mockups' final art), finger tracing, the walking character, Hint, Wis and Nog een. Under the buttons: the maze's
  size, the way's length and bends.
- **Checked here (23 Dec 2026):** `tools/lab-check.py` plays both in headless Chromium with touch on a phone (390x844)
  and a tablet (1180x820): every age a few rounds of Zoek de verschillen by taps on each difference, and every age and
  world of Zoek de weg by a mouse drag along the way with wobbles and skipped cells, each to its end card, with no page
  errors. `npm test` covers both generators (`tests/lab-verschillen.test.js`, `tests/lab-weg.test.js`).

## Critique by agy

agy (Gemini, headless, read-only with the reviewer settings, 23 Dec 2026) read this page, the mockups, the sheet and
both generators as a children's UX designer, an accessibility reviewer and a game designer. Twelve findings; what changed:

- **Generators, changed:** a 3-5 maze could be a single snake whose only dead end lay behind the goal: now the way must
  pass 1, 2 or 4 crossings by age. The start moved to the bottom left (the hand no longer covers the way ahead). 8-10 is
  7 x 10, not 8 x 11 (44 px cells on a phone were under 48). The sleeping hare could vanish and leave its zzz in the
  air: a thing with an effect mark never changes now. Lighter could vanish in grayscale: the lightness kind is darker
  only. Tap areas are at least 64 x 64 units, a moved thing has two tap areas, not their union; the new look of an
  "anders" or mirrored thing is checked to stay on the page and clear of other differences; at most two differences on
  the same kind of thing.
- **Mockups, changed:** the hint lamp on every maze screen and an instruction line on the tablet maze; no pink flowers
  on the garden beds (the goal flower is the only one); calmer asteroids; the dead-end bubbles dropped; no "fout" and
  no pause icon in the tracing figure; the hint glow got a purple dashed edge; 3 stars on the 3-5 end card (one rule
  for both games); book headings and star badges in the picture menu; the grayscale figure's callouts each point at
  their own ring.
- **Design, changed:** keyboard and screen-reader buttons in both pictures, with the empty place of a missing thing as
  a button too (the first proposal had the second picture only, which could not finish a puzzle whose difference is
  in the first); a 56 px arrow pad for screen-reader and switch users in the maze; Willekeurig draws from the pictures
  the child has, so it stays free as drawn.
- **Kept, with reason:** the same maze in three skins. agy suggested more structure for Zee and Ruimte (islands,
  bridges); that is a build-time idea, not needed to decide now. Tuin as the free world: agy suggested Zee, to keep a
  first look further from Egeltje (a garden critter in a maze); that is question 4.
- **Good, to keep (agy):** the forgiving tracing (centre snap, sticky edges, `JUMP` 2 that respects walls, `BACK_NEAR`),
  the calm feedback with hint-only stars, the reuse of Verhalen's scenes, and the double-coded found marks (ring and tick).

## Gaps and questions

**Built (23 Dec 2026, Mark's mail "zoek de verschillen bouwen", the defaults of #529):** Zoek de verschillen is the game
`verschillen` behind `'test'` ([its page](../games/verschillen.md)). Gaps 2 (keyboard and screen-reader buttons in both
pictures, with empty places), 3 (the grayscale check, smoke part `verschillen_grey`) and 5 (keep-out areas per
background, `web/games/verschillen/places.js`) are closed there; gap 1 (a child, real glass) stays open.


Gaps:

1. Not tried by a child or on real glass: the tap areas and the tracing are tested in headless Chromium only. The
   try-outs on acceptance are the first real test, on Mark's phone and tablet.
2. Screen readers and keyboard are designed, not built: spot the difference is a game of looking. Proposal for the
   build: each thing in **both** pictures is a button named by what it is and its state ("de haas, klein", "de doos,
   open"), and a missing thing's place is a button too ("een lege plek bij de boom"), so a keyboard or screen-reader
   player can compare and finish every puzzle; the maze takes the arrow keys or the arrow pad (above).
3. The grayscale pixel test is described, not written (the Zwart-wit button only shows it).
4. The worlds' final drawings exist only in the mockups; the try-out draws simpler ones.
5. Added things only avoid the scene's own things, not the background's drawings: an added cloud can sit over the sun
   (v2) and a scene's own low cloud can be resized on the grass (v5). For the build: keep-out areas per background
   (the sun, a window, a river) in `FLOORS`' style, checked by the generator test.
6. Names are proposals, not checked against trademarks (they are plain Dutch phrases): Zoek de verschillen, Zoek de weg.

Questions for Mark:

1. Which first? Default: Zoek de verschillen, then Zoek de weg.
2. Zoek de weg as its own game in Puzzels, or a fourth kind inside Egeltje? Default: its own game (a different maze, a
   different way of moving, a different look); Egeltje stays as it is.
3. Free part of Zoek de verschillen: the free stories' pictures at every age? Default: yes, the same split as Verhalen.
4. Free part of Zoek de weg: the Tuin world at every age, Zee and Ruimte in the full version? Default: yes (agy
   suggested Zee free instead, to look less like Egeltje at first sight; a one-line change).
5. Darker as a kind of difference from 6-7 (always also visible in black and white)? Default: yes, at most one per
   puzzle.
