# Zoek de verschillen (Spot the Difference)

Spot the difference with Verhalen's own pictures (Mark's mail of 23 Dec 2026: "zoek de verschillen bouwen", after the
design round [Designs, December 2026 (b)](../plans/designs-2026-12b.md#1-zoek-de-verschillen-spot-the-differences) and its
lab page; the defaults of #529), in `web/games/verschillen/` (id `verschillen`, ages 3-10, in Puzzels right after
Schuifpuzzel). Two pictures that look the same, a few things different; the child taps them. Behind the release flag
`verschillen`: `'test'` (acceptance only) from 23 Dec 2026, `true` (live on bazibo.nl) since Mark's "live" of 23 Dec
2026 (mail, ~22:10, on "Zoek de verschillen staat nu op accept").

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Visual attention: find 3, 5 or 7 differences between two pictures.
- **Secondary:** Working memory (EF): hold one picture in mind while looking at the other.

## How it plays

- The menu: "Hoe oud ben je?" with three age cards, 3-5 (3 differences), 6-7 (5) and 8-10 (7), all free; the age is
  kept. Then "Kies een plaatje": **Willekeurig** (a page of any story the child has, new differences every time) and a
  card per story, grouped by book (Van over de wereld, Uit de Lage Landen, Esopet, as far as Verhalen's flags show
  them), each with its cover picture and, once played at this age, its stars.
- A story card opens one of that story's pages with new differences every time. The two pictures stand stacked on an
  upright phone and side by side when that makes them bigger (a tablet, a sideways phone).
- A tap on a difference in either picture finds it: a ring with a white halo and a tick in both pictures (a moved thing
  in its old and its new place), a dot under the pictures fills and gets a tick, a soft plink. A tap on nothing leaves a
  small grey dotted ring that fades and counts for nothing: no red, no "wrong" sound, no lives, no clock, no counter.
- The light bulb in the bar lights the area of one difference not found yet, in both pictures (a soft yellow glow
  with a purple dashed edge: the area, not the thing). After five taps on nothing in a row it glows by itself and
  the line says it can help; it does nothing on its own. The help never runs out.
- Nog een (the round arrow in the bar) gives a new puzzle of the same choice at any time. When all are found: a
  chime, then the end card with the stars, "Alle 5 verschillen gevonden. Plaatjes klaar: 3.", **Nog een** and
  **Ander plaatje** (the menu). Menu and the Android back button go to the menu, which offers Verder spelen.
- Stars count hints only: 3 without a hint, 2 with one, 1 with more; 3-5 always gets 3 (never losable). Never time
  or misses.
- How-to card on the first puzzle at 3-5 and on the first at 6-7 or 8-10 (with a speaker button for Voorlezen);
  Voorlezen reads the play line (`#vd-status`).

### Keyboard and screen readers

Every thing in both pictures is a real button over it (invisible; its focus ring shows the thing), named by what it
is, its look and where it is in fifths of the picture: "haas, links", "doos, open, rechts", "iemand, zwaait, in het
midden". A changed thing says so on its changed side ("groter", "kleiner", "andersom", "donker"), and where the other
picture has a thing this one has not there is a button too: "lege plek, helemaal links". So a child who cannot see the
pictures compares the two lists (in reading order, left to right) and presses what differs. A press finds that
button's own difference, never a neighbour's; a press on a thing that is the same in both says "Dat is in allebei de
plaatjes hetzelfde." (`#vd-say`, a polite live region; it also says what is left after a find). A moved thing always
lands in another fifth, so its two buttons name two places. The buttons have `pointer-events: none`: a finger's tap is
always a tap on the picture.

## Free and full version

Free: the pictures of the free stories of Verhalen (De schildpad en de haas, Anansi, Het vrouwtje van Stavoren, De
Kamper steur, De hond en het bot, De vos en de raaf: `meta.freeStories` is Verhalen's), at every age, and Willekeurig
over them. The other stories' cards are in the fold of the full version; a tap offers it (`offerUnlock`, only OK on
the website). Willekeurig always draws from the stories the child has, so it stays free. `'boekenplank-gratis'`
(the whole Boekenplank free) is about the books, not this game: their pictures here keep Verhalen's own split.

## Rules and internals

- `rules.js` (pure, no DOM) makes a puzzle from one of Verhalen's scenes as data (`sceneData(id)` in Verhalen's
  `art.js`: the page as the app draws it now, with the redrawn pages of `'verhalen-kunst'` and `'verhalen-kunst-2'`),
  with a seed (`makePuzzle(scene, measure, age, seed)`; the same seed, the same puzzle). It was the lab page's generator
  (`tools/lab/verschillen-gen.js`, kept for the lab page); the age bands, kinds and limits are the design's:

  | Age | Differences | Smallest | Kinds |
  |---|---|---|---|
  | 3-5 (`a3`) | 3 | 3% of the picture | weg, erbij, anders |
  | 6-7 (`a6`) | 5 | 1.2% | and verplaatst, grootte, licht (darker) |
  | 8-10 (`a8`) | 7 | 0.4% | and gespiegeld |

  - weg / erbij: a thing gone from one picture, or added to one (a bush, a small tree, stones, an acorn, a frog, a
    mouse on the ground; a lily, or a little boat on a river, harbour or lake; a cloud or sparkles in the sky).
  - anders: another look of the same thing, a change of shape: a box open or closed, a pot with or without its lid, a
    lily with or without its flower, a round tree or a pine, a net open or closed, stones or a pebble, and a person
    waving or not (only from a standing, waving, pointing or arms-up pose: never one of what the story shows, holding,
    sitting, pulling; not a mouse: its little hand changed too few pixels in grey).
  - verplaatst: 55 to 90 units along the ground (or the water, or the sky for a cloud), always into another fifth.
  - grootte: 0.72 or 1.32 times as big.
  - licht: a solid thing of at least 2% of the picture drawn much darker (`brightness(0.55)`, `.vd-dark`), from 6-7,
    at most one a puzzle (#529); never lighter (a pale thing can vanish in black and white).
  - gespiegeld: an animal or a boat drawn from the side turned the other way (`MIRRORS`; people, frogs and mice are
    drawn from the front and hardly change turned, measured in grey).
- **Never colour only**: every kind is presence, shape, place, size or orientation; the one lightness change is big
  and dark, and the smoke part `verschillen_grey` draws 72 puzzles in grayscale and checks that each difference
  changes at least 6% of its area by 24 grey levels or more (a loose little mark 1.5%: sparkles cover little of
  their box).
- **Nothing floats**: a thing that another stands on, sits in or is held by (its `by`, those of that kind that touch
  it: the fishers under the carrying pole, not the mayor beside them) never changes; a held thing changes at most in
  lightness; an added thing stands on the near ground under its feet and both sides (or a lily or a boat on the water),
  or is all in the sky; a moved thing keeps what it stands on; a cloud grows only in the sky. A thing with an effect
  mark drawn by it (the zzz, motion lines) never changes, and effect marks are never a difference; loose little marks
  (sparkles, confetti, notes, a heart) can only be gone or added, and only from 6-7 (at 3-5 a difference is a whole
  thing).
- **Keep-out areas** (`places.js` `KEEP_OUT`, the gap of the design): per background the drawings an added, moved or
  grown cloud or sparkles may not cover: the sun and the moon, the background's clouds, windows, lamps, houses and
  towers, a tree's crown, bunting and garland, the reeds. Things on the ground stand in front of the background as the
  scenes' own things do.
- **Apart and big enough**: no two differences overlap (a margin of 22, 14 or 8 units by age); each at least its
  band's size; the tap area is the difference grown by 30, 24 or 18 units and at least 64 x 64 (`MIN_HIT`: 58 px on a
  390 px phone's picture). A tap goes to the nearest middle of a tap area it is in (`hitAt`).
- **Dressing**: a scene with few things is first filled up (5, 7 or 10 things by age) with things that are the same in
  both pictures, on the ground or clouds in the sky, so a 7-difference puzzle does not empty the picture.
- **Boxes** (`boxes.js`, generated): a thing's box only depends on what it is and how it looks (Verhalen places it
  with translate, rotate and scale), so each is measured once in the browser by `tools/gen-verschillen-boxes.py`
  (`rules.js` `thingsToMeasure`: the scenes' things, their other looks, turned, the extras). A thing not in it is
  measured on the page. After a change to Verhalen's drawings or scenes run it again (the test fails on a missing box,
  the smoke part `verschillen_boxes` on a stale one).
- **Seed bank** (`bank.js`, generated by `node tools/gen-verschillen-bank.mjs`): per age and page the first seeds
  (at most 6 of 1-600) whose puzzle the page holds. The game tries 16 fresh seeds first (a new puzzle every time) and
  then the bank, so a story card always opens a puzzle, also a crowded page where few seeds work (De Kamper steur's
  people on the quay at 3-5). Run it again after any change to the generator, the boxes or the scenes (the solvable
  test fails on a stale bank).

How much (with the real boxes, 23 Dec 2026): of Verhalen's 146 pages, with 30 seeds each, 89 hold a 3-5 puzzle, 82 a
6-7 and 90 an 8-10 (998, 793 and 838 puzzles of 4380 tries, about 1 ms each); with 600 seeds (the bank) 109, 104 and
105 pages; every story at every age. Each page holds many puzzles. Every new Verhalen story adds its pages (after the two
tools above).

## Saves and privacy

`games.verschillen`: `stars` (`<age>:<story>`, recordStars, only up), `random` (puzzles finished per age,
recordRandomSolved), `howSeen`, `lastAge`. Nothing about taps, misses or time. No network, no sound but the shell's
tap, a soft plink per find and the chime at the end. Transfer: the generic shapes (no new rule).

## Tests

- `tests/verschillen.test.js`: the generator over 12 seeds of every page at every age with the real boxes: the band's
  count and kinds, the limits per kind and per thing, darker only from 6-7 and once and big, nothing else different
  than the differences say, apart, on the page, a tap in the middle finds each, tap areas at least `MIN_HIT`, nothing
  floats (holders, added things on the ground, the water or in the sky clear of the keep-outs, moved things on their
  ground, clouds grown in the sky), effect marks keep their thing, a box for every thing, a name for every thing in
  eight languages, a button for every difference and an empty place for every thing gone or added, the free split.
- `tests/verschillen.solvable.test.js`: every story has banked pages at every age; every banked puzzle is still made
  and is finished by taps and by the buttons alone; fresh ones too.
- Smoke (`tests/smoke.py verschillen`): `verschillen_hidden` (no tile and no way in while the flag is off),
  `verschillen_flow` (390x844, the flag forced on: the tile in Puzzels after Schuifpuzzel, the menu with the free story
  cards and the fold offering only OK on the web, axe; a 3-5 puzzle after the how-to card by real taps, a tap on
  nothing, the hint, the end card, saved; a 6-7 puzzle by the keyboard buttons only; Nog een, Menu and Verder spelen,
  the Android back button), `verschillen_layouts` (1180x820 side by side and 390x844 stacked at every age, 320x568,
  844x390, English, dark; every picture on screen, the tap areas at least 48 px, no sideways scroll; a whole 8-10
  puzzle by taps on the tablet), `verschillen_grey` (every age's differences in grayscale change their area) and
  `verschillen_boxes` (boxes.js is what the browser measures now).
