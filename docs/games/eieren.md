# Eieren rapen (Collect the Eggs)

A farm game in `web/games/eieren/` (id `eieren`, in Rekenen with the sections plan, `learning` without it, ages 3 to
5): the rounds and a move pure in `rules.js` (tested), the drawings in `art.js` (the eggs and the hen are Speelplek's
farm art, `speelplek/farm-art.js`), the screens in `eieren.js`. Mark's mail of 26 Dec 2026: "Verder boerderij
spelletjes.", and after the proposal "Bouw alle spellen, achter preview per spel." Never wrong, no timers, nothing
spoken.

Behind the release flag `eieren`: `true` since 27 Dec 2026 (Mark's mail of 27 Dec 2026, 22:32 CET, on the farm feedback mail: "De rest is leuk en mag live."); `'test'` (acceptance only, its home tile
with the red mark) from 26 Dec 2026 ([release flags](../reference/release-flags.md)). Off (a kill): no tile, no way in.
Wissel, the fourth row of rounds, has its own flag `eieren-wissel` (`'test'` since 28 Dec 2026, its menu line and rounds
with the red mark): off, the menu is as before, so players have the three rows they had.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Sorting and counting: eggs to the basket with the same colour and pattern; count eggs into a basket.
- **Secondary:** Cognitive flexibility (EF): in Wissel (flag `eieren-wissel`, 'test') the eggs go by their colour first, then the hen shows a card and the same baskets take them by their number of dots; one announced switch per round, the first try after it costs no star. The other rounds keep one rule, shown on every basket.

## Playing

- **3, Twee mandjes.** The hen has laid six eggs in the nest; two baskets each show a colour and a pattern (a band and
  an egg on a label). Every egg goes into the basket that looks like it: dragged there, or tapped (a dashed ring) and
  then the basket tapped. In its own basket it stays and the basket fills; in the other one it goes back to the nest
  with a kind line ("Kijk naar de kleur en het patroontje."), and after two tries its basket glows.
- **4, Drie mandjes.** The same with three baskets.
- **4-5, Eieren tellen.** One basket at a time with a sign of 2 to 5 dots (a die's) and six plain eggs in the nest:
  the child taps (or drags) that many into the basket, taps one in the basket to take it out again, and says Klaar.
  Not yet: a line says how many lie there and how many are wanted.
- **3-5, Wissel** (flag `eieren-wissel`; the [executive function guideline](../reference/executive-function.md#rule-switch),
  proposal 1, issue #630). Two baskets, yellow (a zigzag band) and blue (two stripes): every egg is one of the two
  colours with 1, 2 or 3 ink dots, so colour is never the only cue. First four eggs go by colour. Then the hen shows a
  card with dots ("De kip heeft een kaartje!", read by Voorlezen when a grown-up turned it on), and with OK the same two
  places get new baskets whose labels show dots (fewer on the left), and four new eggs go by their number of dots. Two
  of those four go where their colour would not, so the switch is real (tested). The first drop by the old rule after
  the switch (an egg taken where its colour went) costs no star, makes no sound and keeps its progress dot a good one,
  only the hen's line "De kip zegt: nu tellen we de stippen. Kijk naar de stippen op het mandje."; a later drop by the
  old rule gets the same line and counts, and one that follows neither rule counts with "Tel de stippen", once per
  egg, as in every round. After the card the focus goes to the first egg. Six rounds (`makeSwitchRound`, `t4-1` to `t4-6`), the
  dots per round 1 and 2, 1 and 3, or 2 and 3. The how-to card says the switch is coming and how to move an egg. Nothing is timed.
- The baskets are seen a little from above (Mark's mail of 26 Dec 2026: "Eieren liggen niet lekker in de mand. Boven 3
  zweven ze."): an opening with straw, and the eggs lie in it at `EGG_SPOTS` for 0 to 6 eggs: a front row whose feet are
  behind the front wall and its band, and from 4 eggs a back row a little higher on the straw, in the gaps between the
  front eggs; never above the rim or the handle (tested in `tests/eieren.test.js`). The fewer eggs, the bigger they are
  drawn. The home tile's basket is the same drawing. The counting basket takes the room the yard leaves above the nest (at most 280 px) and its drawing
  fits into it, so a 3-line German line, a short phone or a classroom screen never pushes it under the yard's top. The
  basket cards are nearly opaque, so their names read easily over the farm. Sideways phones: the bar is a column on the
  left, the yard on the left of the stage, the line and Klaar beside it.
- The yard stands in a farm (`yardSvg`, Dieren voeren's `farmBackdropSvg` with `yard`, on the same "empty background"
  complaint): sky, hills, the henhouse's side behind the fence and the hen on the grass in front of it, the meadow's edge
  in the middle so the baskets stand on the grass. Nothing in it moves; it is drawn once.
- The kinds of egg (`KINDS`): yellow with dots, blue with stripes, pink with a zigzag, green with hearts. Each differs
  by colour and by an ink pattern, so colour is never the only cue (tested).
- Six rounds per age: six eggs, or six baskets to count. Stars count mistakes only (once per egg, or per basket). The
  end card offers the next round, again and the rounds; never a new round by itself.

## Screen readers and keyboard

Every egg and basket is a real button ("Ei met streepjes", "Mandje met stippen. Er zitten 2 eieren in."), the egg in
hand `aria-pressed`, Escape puts it down; in counting the eggs say whether a tap puts them in or takes them out, and the
sign says its number. The line (`#eg-say`) is a live region; Voorlezen reads it when a grown-up turned that on. In Wissel
the eggs say their colour and dots ("Geel ei met 2 stippen"), the baskets what they take ("Mandje voor 1 stip. Er zitten
2 eieren in."), and the hen's card is a card like the how-to card (focus on OK).

## Free part

Every round for age 3. Age 4, counting and Wissel with the full version (`meta.isLocked`), folded under the free rounds.

## Saved

Under `games.eieren`: stars per round (`recordStars`, only up), `howSeen` per age, `lastTier`.

## Completability

`tests/eieren.solvable.test.js`: every menu round and 400 generated rounds per age; every egg has its basket among the
baskets, and a counting basket never asks more eggs than the nest holds. Wissel: every menu round and 400 generated ones
sorted to the end, before and after the switch.

## Smoke parts

`eieren` (`tests/smoke.py eieren`): off no tile; the tile, the menu with the locked ages offering only OK, t1-1 after its
how-to card (a wrong basket by tap-tap, the right one by a real drag, the rest by tap-tap, 2 stars), t2-1 and t3-1 (one
Klaar too early, one egg taken out) in the full version, axe on each kind, 320x568. `eieren_layouts` (the review of
#615): 390x844, 320x568, 568x320 and 844x390, sorting with two and three baskets and counting with none and all six
eggs in: every egg, basket and Klaar on screen with a whole 48 px square to tap, nothing over the line, the counting
sign inside the yard. `eieren_wissel` (flag forced on and off): off no Wissel row; on its row after the other three, t4-1
after its how-to card by real taps and a drag: one wrong egg before the switch (counted), the hen's card, one egg by
the old rule after it (not counted, the hen's line), the rest to the end card (2 stars); axe on both halves and the
card; 390x844 and 320x568 with every egg and basket on screen.
