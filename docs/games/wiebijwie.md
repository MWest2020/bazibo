# Wie hoort bij wie? (Who Belongs to Whom?)

A farm game in `web/games/wiebijwie/` (id `wiebijwie`, in Puzzels, ages 3 to 5): the families, the rounds and a turn
pure in `rules.js` (tested), the drawings in `art.js` (Speelplek's farm art, `speelplek/farm-art.js`, and Mijn
tuintje's duck), the screens in `wiebijwie.js`. Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes.", and after
the proposal "Bouw alle spellen, achter preview per spel." Alone, never wrong, no clock, nothing spoken; the word
"Memory" never appears (AGENTS.md).

Behind the release flag `wiebijwie`: `'test'` (acceptance only) since 26 Dec 2026, its home tile with the red mark
([release flags](../reference/release-flags.md)). Off: no tile, no way in.

## Playing

- Cards lie face down (a straw back with a little barn). A tap turns one over; a second tap another. A mother and her
  own young (koe and kalf, kip and kuiken, schaap and lammetje, varken and biggetje, paard and veulen, eend and
  eendje) belong together: they stay up and the line says so ("Ja! De koe en het kalf horen bij elkaar."). Any other
  two stay up for 1.5 s (or until the next tap) and turn back, with a kind line.
- The young are drawn with a baby's proportions (a bigger head and eye, a short body; the calf and the foal long legs)
  and smaller on their card than their mother, so a child tells them apart by shape and size, not only colour
  (`farm-art.js`; reviewed side by side for the farm place).
- Three pairs at 3 (two cards across, three down), four at 4 (two by four), six at 5 (three by four), as big as the
  screen allows, on sky over grass; six fixed rounds per age, the families and
  places from the round's seed. The dots count the pairs found. Stars count the turns, never time: three in at most
  twice the pairs, two in three times, else one. The end card offers the next round, again and the rounds.

- After the review of #604: mother and young share their colours (the lamb's dark face, the calf's black spots, the foal
  a lighter brown, farm-art.js); a card's animal is sized by the average of its width and height (the tall foal keeps its
  weight); the faces have the navy frame of the menu's cards, the backs a softer straw.
- After Mark's mail of 26 Dec 2026 ("Niet helemaal zeker of ik de art consistent vind"), a strict consistency pass: one
  line weight on screen (`faceSvg` multiplies a drawing's stroke widths by its card scale over `LINE_REF`, so a chick's
  outline is as thick as a cow's; before, outlines ran from about 3.5 to 9 px on one board), one eye, cheek and light
  rule for every animal, no mouths, the duckling with its mother's beak and feet, the foal with a bigger head, the cat in
  profile, every animal's feet on the card's grass line, and frames measured with the outline (the hen's comb was cut
  off). The rules are at the top of `farm-art.js`; the before/after sheets and the scores are in the PR. A miss names the second card in
  the live line ("Kalf. Die horen niet bij elkaar…"), and the line clears when the cards turn back.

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
