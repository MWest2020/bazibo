# Wie hoort bij wie? (Who Belongs to Whom?)

A farm game in `web/games/wiebijwie/` (id `wiebijwie`, in Puzzels, ages 3 to 5): the families, the rounds and a turn
pure in `rules.js` (tested), the drawings in `art.js` (Speelplek's farm art, `speelplek/farm-art.js`, and Mijn
tuintje's duck), the screens in `wiebijwie.js`. Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes.", and after
the proposal "Bouw alle spellen, achter preview per spel." Alone, never wrong, no clock, nothing spoken; the word
"Memory" never appears (AGENTS.md).

Behind the release flag `wiebijwie`: `true` since 27 Dec 2026 (Mark's mail of 27 Dec 2026, 22:32 CET, on the farm feedback mail: "De rest is leuk en mag live.", with the farm animals' two-leg art of #620 and #621); `'test'` (acceptance only, its home tile
with the red mark) from 26 Dec 2026 ([release flags](../reference/release-flags.md)). Off (a kill): no tile, no way in.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Working memory (EF): remember where each mother and young lay and find who belongs to whom.
- **Secondary:** World knowledge: farm mothers and their young.

## Playing

- Cards lie face down (a straw back with a little barn). A tap turns one over; a second tap another. A mother and her
  own young (koe and kalf, kip and kuiken, schaap and lammetje, varken and biggetje, paard and veulen, eend and
  eendje) belong together: they stay up and the line says so ("Ja! De koe en het kalf horen bij elkaar."). Any other
  two stay up for 1.5 s (or until the next tap) and turn back, with a kind line.
- The young are drawn with a baby's proportions (a bigger head and eye, a short body, shorter legs than their mother)
  and a little smaller on their card than their mother (`YOUNG_SIZE` in `art.js`: 0.86 of her size on her card), so a
  child tells them apart by shape and size, not only colour (`farm-art.js`; reviewed side by side for the farm place).
- Three pairs at 3 (two cards across, three down), four at 4 (two by four), six at 5 (three by four), as big as the
  screen allows, on sky over grass; six fixed rounds per age, the families and
  places from the round's seed. The dots count the pairs found. Stars count the turns, never time: three in at most
  twice the pairs, two in three times, else one. The end card offers the next round, again and the rounds.

- After the review of #604: mother and young share their colours (the lamb's dark face, the calf's black spots,
  farm-art.js); a card's animal is sized by the average of its width and height (the tall foal keeps its
  weight); the faces have the navy frame of the menu's cards, the backs a softer straw. A miss names the second card in
  the live line ("Kalf. Die horen niet bij elkaar…"), and the line clears when the cards turn back.
- After Mark's mail of 26 Dec 2026 ("Niet helemaal zeker of ik de art consistent vind"), a strict consistency pass: one
  line weight on screen (`faceSvg` multiplies a drawing's stroke widths by its card scale over `LINE_REF`, so a chick's
  outline is as thick as a cow's, and as thick as the barn on the card backs; before, outlines ran from about 3.5 to 9
  px on one board), one face (`face()`: one eye and one cheek, the ducks the eye only), no shine and no mouths on any
  animal, mother and young in exactly the same colours (only the chick and the duckling yellow), the young with shorter
  legs and bigger heads, the duckling with its mother's beak and feet, the cat in profile, every animal's feet on the
  card's grass line, and frames measured with the outline (the hen's comb and the pig's snout were cut off).
  The rules are at the top of `farm-art.js`; the before/after sheets and the scores are in the PR.
- Round 3 (27 Dec 2026), after the reviews of that pass (the mothers built from geometric parts next to Mijn tuintje's
  soft animals, four leg styles, the foal on stilts, the cheeks lost on the pigs, the calf's small eye): one shape
  language for every four-legged animal (`quad()` in `farm-art.js`: body and near legs one soft silhouette, far legs a
  shade darker one step in front, so the belly shows between two leg columns (dropped since, below); one tapering leg
  with a round foot and a hoof cap on the hoofed ones; a round head joined to the body with only a tuck under the chin;
  the horse's and the foal's neck in the silhouette), the eye sized by one rule (`eyeR()`: 0.13 of the head, 0.155 for a young one), a solid
  cheek on the four-legged animals (deeper on the pigs) and none on the birds (as Mijn tuintje's birds), tails as colour
  inside the ink outline, the birds' legs and feet one orange shape as the ducks', and the young redrawn on their
  mothers' bodies with a baby's proportions: a big head, a short round body, short thick legs (the foal's too), two
  thirds to three quarters of their mother's height; the chick is a small round hen with a soft yellow tuft, the
  duckling a round baby with its mother's beak, feet and belly band. Scores and sheets are in the PR.
- The far legs (27 Dec 2026): both art reviews of round 3 named the darker far leg beside each near leg the top
  weakness (it read as a double outline on a 107 px card), so every four-legged animal now stands on two legs, as a
  picture book draws them; frames unchanged. Scores and sheets are in the PR.
- The young fill their cards, and natural legs (27 Dec 2026, after agy's art review of #620): the young stood small at
  the bottom of their cards under almost half a card of sky (their square was 1.75 times their size against the
  mothers' 1.2). Now a young one's square follows its mother's: it is drawn at `YOUNG_SIZE` (0.86) of her size on her
  card (the square root of width x height, as a share of the card), never closer than a twentieth of the card to its
  sides and with the same top margin; the outline keeps its width (stroke times s / `LINE_REF`), and
  `tests/wiebijwie.test.js` holds every young one between 0.8 and 0.9 of its mother. The legs lost their straight-tube
  look: a gentle taper to an ankle, a very slight stance (hind foot a little back, front foot a little forward), a
  slimmer cannon on the horse and the foal, small round paws on the dog and the cat (`farm-art.js`); frames unchanged.
  Scores and sheets are in the PR.

## Screen readers and keyboard

Every card is a real button ("Kaart 3, dicht", "Kaart 3: Kalf", "Kaart 3: Kalf, gevonden"); found cards are
`aria-disabled`. The line (`#wb-say`) is a live region; Voorlezen reads it when a grown-up turned that on. Reduced
motion: the cards turn without the flip.

## Free part

Every round for age 3. Ages 4 and 5 with the full version (`meta.isLocked`), folded under the free rounds.

## Saved

Under `games.wiebijwie`: stars per round (`recordStars`, only up), `howSeen`, `lastTier`.

## Completability

`tests/wiebijwie.solvable.test.js`: every menu round finished by a child who remembers what it saw, within three stars,
and 300 generated rounds per age finished by a child turning cards at random (nothing can be lost).

## Smoke parts

`wiebijwie` (`tests/smoke.py wiebijwie`): off no tile; the tile in Puzzels, the locked ages offering only OK, t1-1 after
its how-to card by real taps (a miss that turns back by itself, then every pair, three stars), t3-1 in the full version
(a second tap on an open card does nothing), axe, 320x568 with every card on screen and 48 px or more.
