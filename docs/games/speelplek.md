# Speelplek / Play Spot

A calm open place to play in, without a goal, in `web/games/speelplek/` (id `speelplek`, in Creatief, ages 3 to 8).
From the competitor analysis of 12 Dec 2026 (lesson 4: "een open speelplek zonder doel", #369); Mark's "ja, laat
maar een preview zien" (14 Dec 2026) and his "Hoe staat het met het idee van een vrije speelplek?" (16 Dec 2026).
Only the concept was taken (free play in one world); the places, the art, the names and the way things work are
our own. Free play: nothing to win, nothing wrong, no score, no timer, nothing spoken, no text needed to play.

Behind the release flag `speelplek`: `true` (live on bazibo.nl and in the apps) since 16 Dec 2026, on Mark's "Zeker
goed voor nu … Mag live." (mail of 16 Dec 2026, 18:01); `'test'` (acceptance only) before
([release flags](../reference/release-flags.md)).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Pretend play: move the friends and things in a house, a garden and a street.
- **Secondary:** Language and story: children make up what happens.
- **EF:** not trained (free play): pretend play may well support EF (the Harvard guide lists it), but the game itself gives no task; we keep it without a goal.

## Playing

- **The places:** a house (free) with a kitchen, a living room and a bedroom upstairs; a garden and a street (the
  full version). A row of three buttons with a picture of each switches between them; a locked one has a padlock and
  offers the full version (on the website: only OK).
- **The friends:** Blokje, Bol and Punt (Disco's and Aankleden's, drawn by `friendSvg`, so they look the same
  everywhere) live in every place. Each place keeps its own things where they were left.
- **Moving:** a finger drags a friend or a thing anywhere; let go, it lands on the floor, the table, the bed or the
  windowsill below it (`land` in `rules.js`: the nearest surface at or below the finger). Or one finger, two taps: tap a
  thing (it is picked: a dashed ring, a friend hops), then tap where it should go. Tap it again to let go. This also
  works on the digibord and with a mouse.
- **Putting things where they belong:** food on the plate or in the basket, a flower in a pot, a hat on a friend, food
  or a cup in the open fridge, a hat or a toy in the open wardrobe, a friend in the car, the letter in the open
  letterbox. A holder that would take the thing in hand glows while the finger is over it. What a holder holds moves
  with it (the apple stays on the plate, the hat on Blokje). A hat on a friend can be pulled off again by its own button
  on the friend's head.
- **Opening and switching:** a tap opens or closes the fridge, the wardrobe, the front door, the curtains, the shed, the
  letterbox and the car's doors, rolls the awning out or in, turns the lamps, the street lamp, the tap and the sprinkler
  on and off. A closed fridge, wardrobe, shed or letterbox hides what is in it until it is opened again; the car does not
  (the friends sit behind its body). Nothing opens or moves by itself.
- **Day and night:** the sun-or-moon button in the bar, or a tap on the sun in the sky (release flag `'speelplek-zon'`,
  `true` since 17 Dec 2026, Mark's mail of 17 Dec 2026, 13:04: "I think it would be nice if we click on the sun in the
  garden for it to turn night?"): in every place (the house, the garden, the street) the sun is a clear round button
  (`SUN_AT` in `art.js`, at least 44 px); by night it is the moon, and a tap on it turns day. It does exactly what the
  bar's button does (`setNight`: saved, the bar's button follows, the live line says it); nothing moves. Off: the sky
  is only a drawing. By night the sky and the windows are dark with stars and a moon, the things a little darker, and
  a lamp that is on glows. Saved.
- **Fijner (release flag `'speelplek-fijn'`, `'test'`; Mark's mail of 17 Dec 2026, 19:49):** the bar's day-and-night
  button is as big as the back button (60 px, a 40 px sun or moon). By night what opens (the fridge, the wardrobe, the
  door, the shed, the car) is as dark as the room and the things; what gives light keeps it: the open fridge is white
  and lit inside (its little lamp on; no longer sky blue, which read as a window), a lamp or a street lamp that is on
  (drawn again over the darker layer, `lightArt` into `#sp-light`). The car's doors swing open on their hinges at their
  front edge (the car faces right): the openings are cut out of the body (so the seats and a friend's legs show), each door
  stands out beside its hinge, its inside lighter, its window above; closed, the car is as before. Off: all of it as before.
- **Alles terugzetten:** the arrow button in the bar, after a card that asks first, puts the place shown back as it
  started. The other places stay as they are.
- **Sounds:** soft only, and only on a tap or a drop (a bell note when something lands, a lid for a door, a click for a
  lamp, a hop); they follow the sound setting. No music, nothing by itself.
- **Calm motion:** a picked friend or animal hops once, a picked thing wiggles once, running water flows. All are CSS
  and still with reduced motion.

## The farm

Behind the release flag `'speelplek-boerderij'`: `true` since 27 Dec 2026 (Mark's mail of 27 Dec 2026, 22:46 CET, answering "mogen Speelplek › Boerderij en 'Spelletjes kiezen' voor ouders ook live?": "Ja, die mogen live"); `'test'` (acceptance only) from 26 Dec 2026, on Mark's mail of 26 Dec 2026
("Vrije speelplek: boerderij. Verder boerderij spelletjes." and, after the proposal, "Bouw alle spellen, achter preview
per spel."). A fourth place, in the full version like the garden and the street; its button carries the red mark on
acceptance. Off: the three places exactly as before; a farm saved while it was on stays in the save.

- **What is there:** a red barn (its doors open; inside, hay on the floor with the pig, and a loft with a hay bale and
  Punt), the meadow behind the fence with the sheep and the cow, the tractor with Blokje in a sun hat at the wheel, a vegetable patch
  (its soil is a surface) with a carrot and a cabbage, a basket with a pumpkin, a watering can, Bol, a hen and the
  henhouse on its legs with a chick and two eggs in its nests. A small mill on the hills far off (its sails still).
- **What a child does:** opens the barn and the henhouse (a closed one hides what is in it), lets the watering can pour
  over the patch, puts the animals, the hay or a friend in the barn, a hen, a chick or an egg in the henhouse, eggs and
  vegetables in the basket, a friend on the tractor, and taps the tractor: it drives to the other side of the meadow
  (`moves` in `rules.js`, `boxOf`: the box and what it holds stand that far over while it is "open") and back with
  the next tap, whoever sits in it riding along. With motion allowed it rolls there in 1.4 s (a FLIP animation of its
  drawing and its riders, one drive per tap); with reduced motion it is simply there. Nothing moves by itself.
- **The animals** are drawn in `farm-art.js` in Mijn tuintje's style (side view, facing right, an eye with a light, a
  pink cheek, the ink outline at 2 units); the farm games draw them too. One house style for all of them since the
  consistency pass of 26 Dec 2026 (the rules are at the top of `farm-art.js`: one outline, one face (eye and cheek), no shine,
  no mouths, feet on one ground line, frames measured with the outline). Since the second pass (round 3, 27 Dec 2026)
  every four-legged animal (the cow, the pig, the horse, their young, and Dieren voeren's dog and cat) is built the same
  way by `quad()` (the sheep and the lamb by `sheepLegs()` under their fleece, with the same legs and caps): the body
  and its legs one soft silhouette, two legs with the belly between, as a picture book draws them (no far legs since
  27 Dec 2026: a darker far leg beside each near one read as a double outline at card size), one leg that tapers in a
  soft curve to an ankle and a round foot, standing at a very slight angle (the hind foot a little back, the front foot
  a little forward; since 27 Dec 2026, no more straight tubes), with a hoof cap below the ankle on the hoofed ones (the
  horse and the foal on a slimmer cannon) and a small round paw on the dog and the cat, a round head joined to the
  body, tails as colour in the ink outline; the cheek is solid pink (a deeper pink on the pigs, so it shows), the birds have the eye
  only (as Mijn tuintje's birds) and legs and feet as one orange shape. The cow, the sheep, the pig and the hen keep
  their colours and place in the farm; the cow, the sheep and the hen their size within a few units, the pig is about
  11% wider and 16% taller (its round head and tail). Every frame is measured again. A picked animal hops like a friend.

## Screen readers and keyboard

Every thing is a real button named after it ("Appel, op het bord"), `aria-pressed` while picked; every fixed thing is a
button with its name and `aria-pressed` while open or on. The place is a group whose name says how to play. A live line
(`#sp-say`) says each change ("Appel op het bord.", "De koelkast is open."). Keyboard: Enter or Space picks a thing,
then Enter on a plate, a pot, a friend or an open fridge puts it there; the arrow keys move a focused thing left and
right on its surface, up and down to the next surface; Escape lets go. The sun in the sky is a button named for what a
tap does ("De zon. Tik en het wordt nacht.", by night "De maan. Tik en het wordt dag."); Enter or Space on it turns
day into night or back, and the focus stays on it. No Voorlezen line (`NO_PLAY_LINE`): there is no
text to play.

## Rules and internals

The rules are pure in `rules.js` (tested in `tests/speelplek.test.js`): a place is `W` x `H` units (400 x 440, the
viewBox of its drawing). Each place lists its `surfaces` (`[y, x0, x1]`), its `fixed` things (`box`, and `holds`:
the kinds it takes, its slots, and `hides` when it only shows them while open) and its `things` (a kind from `KINDS`,
where it starts, maybe `on` a holder in a `slot`). `resolve` says where everything is now (a thing in a holder stands in
its slot and moves with it; it is hidden while a holder that hides is closed); `targetAt` finds the holder a thing let
go at a point goes into (one that takes its kind, is open, has room, is not the thing itself or inside it; a thing that
moves before a fixed one, then the nearest); `dropAt` puts it there or on the surface below; `putInto` is the second
tap; `step` the arrow keys; `toggle` opens and closes; `drawOrder` draws lower things in front and a thing in a holder
just in front of its holder. The car's body is drawn in a layer in front of the things (`frontArt`), so a friend in it
shows only through the windows.

The drawings are in `art.js` (and the farm's animals and things in `farm-art.js`): the places by day and by night (`sceneSvg`), what opens (`fixedArt`, one svg over
the whole place, under clear buttons of at least 44 px), the things (`thingSvg`: the food is Keukentje's
`ingredientSvg`, the flowers and animals Mijn tuintje's `GARDEN_ART`, the hats Aankleden's `pieceSvg` and, on a friend,
`accessoryOn` at the friend's head), the home tile and the how-to card. No ids, `url(#)`, styles or text (tested).

## Free part

The house, with everything in it. The full version adds the garden and the street, and the farm (`meta.isLocked`). A place locked
after a refund keeps its save; the game opens on the house.

## Saved

Under `games.speelplek`, through `saveGameOption`: per place its things (`huis`, `tuin`, `straat`, `boerderij`: `{ id: 'x:y' }` or
`'x:y:holder:slot'`, one option of at most 32 small values, so it travels through Voortgang overzetten as it is),
what is open or on (`open-huis`, `open-tuin`, `open-straat`, `open-boerderij`: `{ id: true }`), `scene` (the place played last), `night`,
`howSeen`. A save is read with `decode`: every thing of the place, where it was kept when that is sound (a holder that
is unknown, takes another kind, has no such slot or whose slot is taken leaves it on the surface under its kept spot),
else where it starts. What a newer version saved that this one does not know (another thing, another fixed thing) is
written back as it was (`unknownEntries`, `unknownOpen`), so a rollback never takes it away.

## Completability

No levels: `tests/completability.json` lists it as free play. `tests/speelplek.test.js` proves that every thing starts on
a surface or in a holder that takes it, can be dropped on every surface, goes into every holder that takes it and comes
out again, that random children (many seeds, many drops, taps and toggles) never reach a state that breaks a rule, and
that every state survives the save and a transfer unchanged.

## Smoke parts

`speelplek` (`tests/smoke.py speelplek`): hidden while its flag is off; the tile in Creatief, the how-to card, a real
finger dragging Bol and the apple onto the plate, the tap-tap way into the fridge, opening and closing, a hat on a
friend and off again, night, the reload that keeps everything, the locked places offering only OK, Alles terugzetten,
the Android back button, axe, and the layouts (320x568, sideways, a tablet, the digibord at 1920x1080). `speelplek_full`
also taps the sun and the moon in every place by a real finger, Enter on the focused sun, and checks the night is
kept after a reload (`'speelplek-zon'`; shots `speelplek-tuin-sun-*`). `speelplek_fijn` (`tests/smoke.py speelplek-fijn`): with the flag off the
button as before; on, the 60 px button and its 40 px icon, the closed fridge darker by night and the open fridge's inside
as light by night as by day and not sky blue (pixels), a lamp's light in `#sp-light`, the car's doors open and closed
with Bol and Punt staying in it (open doors only while open, the seat or a friend showing through, a door at the front hinge),
axe, and the HUD at 320x568, 568x320 and 1920x1080 (shots `speelplek-fijn-*`). `speelplek_boerderij`
(`tests/smoke.py speelplek-boerderij`): off, three places; on without the full version a padlock and the offer with only
OK; on with it the farm by day (axe), every fixed thing opened by a real tap, the tractor driven over and back with
Blokje and the hat riding along, the cow dragged into the barn and an egg into the basket by a real finger, by night, and
kept after a reload (shots `speelplek-boerderij-*`).
