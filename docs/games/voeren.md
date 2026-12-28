# Dieren voeren (Feed the Animals)

A farm game in `web/games/voeren/` (id `voeren`, in Wereld with the sections plan, `learning` without it, ages 3 to 7):
the animals and their food are data in `data.js`, the rounds and a choice pure in `rules.js` (tested), the drawings
in `art.js` (the animals are Speelplek's farm art, `speelplek/farm-art.js`, and Mijn tuintje's rabbit and duck), the
screens in `voeren.js`. Mark's mail of 26 Dec 2026: "Vrije speelplek: boerderij. Verder boerderij spelletjes.", and
after the proposal "Bouw alle spellen, achter preview per spel." Never wrong, no timers, nothing spoken.

Behind the release flag `voeren`: `'test'` (acceptance only) since 26 Dec 2026, its home tile with the red mark
([release flags](../reference/release-flags.md)). Off: no tile, no way in.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** World knowledge: which food for which animal.
- **Secondary:** Counting: count the food into the trough (5-7).
- **EF:** not trained (knowledge): the animal and the number stay on screen; nothing to hold, switch or hold back.

## Playing

- **3-4, Wat eet het dier?** An animal beside its trough and three foods below. The child drags one into the trough,
  or taps it. Right: the food lies in the trough, the animal hops and a line says what it likes ("Ja! Een koe eet graag
  gras en hooi."). Not right: the food stays, quiet now, with a kind line; after two tries the right one glows.
- **4-5, Wie eet dit?** One food in the middle and three animals, each with its trough: the child drags the food to an
  animal, or taps the animal.
- **5-7, Tellen en voeren.** "Geef de kip 3 korrels." A pile of the animal's food with another food mixed in, and a
  sign on the trough's front with the number as a die's dots (so a child who cannot read sees it too). A tap (or a drag) puts
  one in the trough; a tap on one in the trough takes it out. Klaar checks: exactly that many of its food and nothing
  else. Not yet: a line says how many lie there and how many are wanted, or that something else is in it.
- **What it looks like** (Mark's mail of 26 Dec 2026: "Het eten is veel te klein. [...] Verder is de achtergrond bij het
  eten of dier echt leeg."): every age plays in front of a farm (`farmBackdropSvg`, Speelplek's farm style and colours:
  sky with the sun, hills, the red barn's side, a tree, the meadow's fence; nothing moves; the svg is cut at the sides or
  the top, never the meadow). No hay bale in it, since hay is one of the foods. The food is big: a card's picture up to
  104 px, the 4-5 food card up to 220 px, the pile's round buttons 64 px (five a row, down to 48 px on a 320 px phone),
  48 px in the trough. What lies in the trough lies inside it: the trough is drawn in two layers (`troughBackSvg` under
  the food, `troughFrontSvg` over its foot, taps go through). At 5-7 the animal stands behind a long trough, and what is
  in it lies as a heap (`heapSpots` in `rules.js`, tested): as many 48 px squares side by side as fit, the row on top one
  fewer and half a square along, so each thing rests on two below it; no square lies on another, so each keeps its whole
  square to tap; the first in lies lowest and in front. The die sign hangs on the trough's front wall, where it never
  covers the food. Sideways phones: the bar is a column on the left, the farm on the left of the stage, the line, the
  choices and Klaar beside it (the pile in 56 px buttons, 48 px below 360 px height).
  Every animal's outline is as heavy as every other's on the buttons (`animalSvg` multiplies an animal's stroke widths by
  its box height over the cow's, `LINE_REF`; Boerderijgeluiden draws its animals with it too). The pen's big animal and
  Boerderijgeluiden's shadow take `{ lines: false }`: their stylesheet sets one 3 px line (non-scaling stroke).
- Six rounds of six questions per age; the dots under the line count them. Stars count mistakes only (once per
  question): three without, two with one or two, one with more. The end card offers the next round, again and the
  rounds; never a new round by itself.
- Nobody is hungry and nothing is eaten on screen: the food goes into the trough and the animal is glad (AGENTS.md: no
  care mechanics; nothing is ever eaten).

## The food (Mark checks this list)

Everyday farm knowledge kept to what is plainly true (`data.js`): `own` is what the animal is fed, `never` only what is
plainly not its food. A question offers one `own` food and only `never` foods beside it (or one animal whose `own` it
is and only animals whose `never` it is), so there is always exactly one right answer (tested).

| Animal | Eats (own) | Never offered beside it | Counted at 5-7 |
|---|---|---|---|
| koe, schaap | gras, hooi | hondenkoekje, visje | bosjes gras |
| paard | hooi, wortel, appel | hondenkoekje, visje | appels |
| konijn | wortel, hooi, gras | hondenkoekje, visje | wortels |
| kip, eend | graan | hondenkoekje, hooi | korrels |
| hond | hondenkoekje | hooi, gras | hondenkoekjes |
| kat | visje | hooi, gras | visjes |

## Screen readers and keyboard

Every food, animal and thing in the pile is a real button with its name ("Hooi geven", "Hond", "Korrel, in de bak
doen"); the trough is a group named for what it holds; the sign says its number; the line (`#vo-say`) is a live region
and Voorlezen reads it when a grown-up turned that on. Reduced motion: nothing hops.

## Free part

Every round for 3-4. 4-5 and 5-7 with the full version (`meta.isLocked`), folded under the free rounds.

## Saved

Under `games.voeren`: stars per round (`recordStars`, only up), `howSeen` per age, `lastTier`.

## Completability

`tests/voeren.solvable.test.js`: every menu round of every age, by a child who picks right at once and one who tries
every option in turn, and 400 generated rounds per age; counting always has enough of the animal's food in the pile.

## Smoke parts

`voeren` (`tests/smoke.py voeren`): off no tile; the tile, the menu with the locked ages in the fold offering only OK,
t1-1 with its how-to card (a wrong food by a real tap, the right one by a real drag, the rest by taps, 2 stars), t2-1
(a drag to an animal) and t3-1 (counting by taps, one Klaar too early, one taken out again) in the full version, axe on
each kind, and 320x568 with every button on screen and 44 px or more. `voeren_layouts` (the review of #615): 390x844,
320x568, 568x320 and 844x390, each age, and 5-7 with the trough empty, with 6 and with all 11 in it: every button on
screen with a whole 48 px square that `elementFromPoint` hits (nothing over it), and nothing over the line.
