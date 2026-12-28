# Dieren voeren (Feed the Animals)

A farm game in `web/games/voeren/` (id `voeren`, in Wereld with the sections plan, `learning` without it, ages 3 to 7):
the animals and their food are data in `data.js`, the rounds and a choice pure in `rules.js` (tested), the drawings
in `art.js` (the animals are Speelplek's farm art, `speelplek/farm-art.js`, and Mijn tuintje's rabbit and duck), the
screens in `voeren.js`. Mark's mail of 26 Dec 2026: "Vrije speelplek: boerderij. Verder boerderij spelletjes.", and
after the proposal "Bouw alle spellen, achter preview per spel." Never wrong, no timers for the child, nothing spoken.

Behind the release flag `voeren`: `true` since 28 Dec 2026 (Mark's mail of 28 Dec 2026, 19:53 CET: "I love the games now. After fixing feedback, they can go live."); `'test'` (acceptance only, its home tile
with the red mark) from 26 Dec 2026 ([release flags](../reference/release-flags.md)). Off (a kill): no tile, no way in.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** World knowledge: which food for which animal.
- **Secondary:** Counting: count the food into the trough (5-7).
- **EF:** not trained (knowledge): the animal and the number stay on screen; nothing to hold, switch or hold back.

## Playing

- **3-4, Wat eet het dier?** An animal beside its trough and three foods below. The child drags one into the trough,
  or taps it. Right: the food lies in the trough, the animal hops and a line says what it likes ("Ja! Een koe eet graag
  gras en hooi."); the next question comes 1.95 s later (`NEXT_MS.t1`, a quarter of a second sooner than the other
  ages: Mark's accept test of 27 Dec 2026 found it ran too long). Not right: the food stays, quiet now, with a kind
  line; after two tries the right one glows.
- **4-5, Wie eet dit?** One food card on the right of the farm's meadow and three animals below, each with its trough
  (or bowl): the child drags the food to an animal, or taps the animal. The chosen animal then comes big into the farm,
  on the left of the meadow facing the card (`bigAnimal`, `.vo-react`; the re-score reviews of 27 Dec 2026 found the
  reaction on the 64 px button alone too small to see), and its button shows the same face. Right (Mark's accept test
  of 27 Dec 2026): the animal eats it, glad. Its eye closes in a smile and a smile shows; the food goes from the card (or
  where the finger let it go) to the big animal's mouth and is gone in three bites while the mouth chews (`vo-eat`,
  `EAT_MS` 1.1 s; the animal comes in with a small hop, whole, never see-through, dips its head with each bite and
  ends with a calm little bounce, `vo-munch`); the glad face stays until the next question; the line says
  "Ja! De koe smult ervan. Mmm!". Not right: the food stays where it is and the animal makes a polite "nee, dank je"
  face (its eye scrunched shut, a small tongue out, a small shake of the head); its button goes quiet like any option
  tried; the line says "Nee, dank je, zegt de kat. Probeer een ander dier." Never sad or cross, no penalty beyond the
  star count every age has. The faces are
  overlays (`faceSvg` in `art.js`): an svg in the animal's own box laid over its drawing, placed by the anchor table
  `FACE` (each animal's eye, its radius, the head's colour round it and its mouth, in its drawing's units), so
  Speelplek's farm art stays as it is (tested: an anchor for every animal, on its own eye); the big animals' faces have
  px lines (`{ px, bottom }`), as the pen's animal. Reduced motion: the end at once (the big animal there, the food
  gone, the glad face; no hop, flight, head dip, chewing, bounce or shake).
- **Every right answer, a glad animal**: at 3-4 and 5-7 the pen's animal gets the glad face too (`glad`), for as long as
  the line stays. **The line's tint**: a right answer in the farm's own tint (`.why`), a "try again" in the quiet brand
  tint (`.why.again`, never red).
- **The focus ring** is for keyboard play: after a tap the tapped option goes quiet and the focus moves to the next one
  for screen readers, but without a ring there (`data-quiet`, until a key is pressed, or a screen reader's activation:
  a click with no pointer behind it), so no other animal looks chosen.
- **5-7, Tellen en voeren.** "Geef de kip 3 korrels." A pile of the animal's food with another food mixed in, and a
  sign on the trough's front with the number as a die's dots (so a child who cannot read sees it too). A tap (or a drag) puts
  one in the trough; a tap on the trough (or bowl) takes the last one put in out again: the trough is one button, at
  least 48 px, reaching up over the heap, and what lies in it is only a drawing (the review of #627, as Eieren rapen's
  basket: things resting on each other are too close together for a 48 px button each). Klaar checks: exactly that many of its food and nothing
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
  covers the food. At 5-7 every animal stands on the grass behind its trough (no longer on the fence line), and flat
  things (a fish, a bone, a hay bale) lie side by side at their full width so none lies over another and each is easy to
  count (`heapLayout`, art.js `footWide`): fewer rows first (three fish lie in one row on every phone), so for one, then
  two, then `HEAP_ROWS` (3) rows the widest pitch from their full width down to `PITCH_MIN` (1.15 squares, tails just
  touching); never closer than 48 px, and when even that needs more than three rows (everything from the pile in it) a
  square apart with the drawings smaller. Each thing above the front row lies on the highest drawing under it
  (`heapBottoms`, art.js `footBox`), so it rests there, never in the air (the review of #627: a fish hung 25 px over the
  cat), and its button, a whole 48 px square on top, never lies over a drawing below it. **The dog and the cat eat from their own bowl** (Mark's accept test of 27 Dec 2026; `BOWLS` in
  `data.js`, `dishOf` in `rules.js`), at every age: a round bowl in Bazibo's farm style, the dog's blue with a white bone
  on its front, the cat's pink with a white fish (so they differ by colour and by mark). It is drawn in the trough's own
  box and layers (`bowlBackSvg` under the food: its wall and dark opening; `bowlFrontSvg` over its foot: the wall with its
  light lip), so what lies in it lies inside it as in the trough; 4-5's buttons show it whole (`bowlSvg`). At 5-7 the big
  bowl's rim spans `BOWL_FIT.rim` (0.9) of the trough's box and its floor, where the front row's feet stand, `BOWL_FIT.floor`
  (0.84): `perRowIn` puts as many 48 px squares in the front row as fit on that floor, and `heapSpots` lays the rest on
  them (tested from 160 to 380 px: never past the rim, never floating, no square on another); it has no bone or fish
  on its front (a fish there beside the fish to count got in the way, the re-score reviews of 27 Dec 2026), only its
  colour and the die sign. The big bowl is 84% of the pen (on a low sideways farm the whole pen, and the farm wider for counting, so a full heap
  stays in three rows and under the animal's eye) and the dog and the cat stand
  bigger beside it (the reviews found the bowl twice the cat); what lies in a bowl lies a little deeper in its round
  basin (the dog's biscuit inside it, not on its rim), and a soft shadow under the bowl hides the meadow's tufts there.
  The lines about the trough have bowl versions ("In de bak", "In the bowl", "Im Napf").
  Sideways phones: the bar is a column on the left, the farm on the left of the stage, the line, the
  choices and Klaar beside it (the pile in 56 px buttons, 48 px below 360 px height).
  Every animal's outline is as heavy as every other's on the buttons (`animalSvg` multiplies an animal's stroke widths by
  its box height over the cow's, `LINE_REF`; Boerderijgeluiden draws its animals with it too). The pen's big animal and
  Boerderijgeluiden's shadow take `{ lines: false }`: their stylesheet sets one 3 px line (non-scaling stroke).
- **One size table** (Mark's mail of 28 Dec 2026: "animal sizes bit weird: a sheep is smaller than a rabbit or hen"):
  `ANIMAL_SIZE` in `art.js` says how tall each farm animal stands beside the others (horse 100, cow 92, sheep 80, dog 74,
  cat 64, hen 62, rabbit 60, duck 58; closer together than in life, so a hen keeps its face on a small button).
  `animalSvg` / `animalBox` / `faceSvg` take `among`: the animals shown together get one box shape as big as the biggest
  of them, so in boxes of the same size each one stands at its size, feet on the bottom. The 4-5 buttons draw by the
  question's animals; the pen's animal at 3-4 and 4-5's big animal by the whole farm (`FARM_SET`), so a hen in the
  pen stands smaller beside the trough than the cow. 5-7 keeps each animal as big as its pen lets it (`penSet`): at its
  size a rabbit or hen hid behind a full heap in the long trough, and the heap must never cover its eye (#627; the
  review of #647). The end card's single animal fills its box as before.
  Boerderijgeluiden's buttons use the same table. Wie hoort bij wie? (live) keeps its cards: one animal per card,
  a young one smaller than its mother.
- The barn behind the pen: the hayloft's window sits inside the gable, clear of the roof's inner line (Mark's mail of
  28 Dec 2026: "the inner window ... crossed the roof"; tested).
- Desktops and tall screens, 3-4 (Mark's mail of 28 Dec 2026: "ages 3-4 has a large space between header and game"): the
  pen grows with the room (`container-type: size` on the scene: as wide as 0.76 of its height, 380 px at least, the
  scene's width at most; the scene never taller than its width / 0.7, so a tall tablet gets no pen of mostly sky), so
  there is no empty band above it; 5-7's scene is no taller than its pen (500 px), the room
  left over under Klaar.
- Six rounds of six questions per age; the dots under the line count them. Stars count mistakes only (once per
  question): three without, two with one or two, one with more. The end card offers the next round, again and the
  rounds; never a new round by itself.
- Nobody is ever hungry and nothing waits to be fed (AGENTS.md: no care mechanics). At 3-4 and 5-7 the food goes into
  the trough (or bowl) and the animal is glad; at 4-5 the animal eats its food, glad, on Mark's word after his accept
  test of 27 Dec 2026 (no animal is ever eaten).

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
doen"); at 5-7 the trough is a button named for what it holds and that a tap takes one out ("In de bak: 3. Tik erop om
er een uit te halen.", Enter or Space too; disabled while empty), and what lies in it is hidden from screen readers; the sign says its number; the line (`#vo-say`) is a live region
and Voorlezen reads it when a grown-up turned that on: it carries what the faces show ("De koe smult ervan", "Nee, dank
je, zegt de kat"); the faces and the flying food are `aria-hidden`. Reduced motion: nothing hops, flies, chews or shakes.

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
(a wrong animal by a real tap: the `bah` class, its face, the big "nee, dank je" animal in the farm, the line, and no
focus ring on another animal; then the right one by a real drag: the `eat` class, the big animal eating with its chewing
face, the food flying, the glad face held after the bites; Tab brings the ring back; the bowls on the dog's and the
cat's buttons), the bowls in t1-1 (the dog's and
the cat's question) and t3-4 (the dog's, counting), t2 again with reduced motion (the big glad animal at once, no flying
food) and t3-1 (counting by taps, one Klaar too early, one taken out again by a tap on the trough, its button then disabled) in the full version, axe on
each kind, and 320x568 with every button on screen and 44 px or more. `voeren_layouts` (the review of #615): 390x844,
320x568, 568x320 and 844x390, each age, and 5-7 with the trough empty, with 6 and with all 11 in it: every button on
screen with a whole 48 px square that `elementFromPoint` hits (nothing over it), and nothing over the line; the cat's
bowl with its 3 fish (one row) and the dog's bowl with all 11 in it, each heap through `vo_heap`: nothing in the air (a
thing above the front row within 4 px of a drawing under it), none over another in its row, nothing past a bowl's rim,
nothing above the animal's eye, at most three rows, every thing in it only a drawing, and the trough's button on screen,
48 px or more, over the heap, enabled only with something in it (and in the full dog's bowl a real tap and Enter on it
each take the last one out); and on 4-5 every animal
big in the farm keeps its mouth left of the food card. The how-to cards and the end card say "trough or bowl" (in Dutch
"bak" is both).
