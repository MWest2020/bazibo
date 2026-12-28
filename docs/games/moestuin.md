# Moestuin (Vegetable Garden)

A farm game in `web/games/moestuin/` (id `moestuin`, in Wereld with the sections plan, `learning` without it, ages 4 to
7): the rounds and a choice pure in `rules.js` (tested), the drawings in `art.js` (the vegetables are Speelplek's farm
art, `speelplek/farm-art.js`), the screens in `moestuin.js`. Mark's mail of 26 Dec 2026: "Verder boerderij
spelletjes.", and after the proposal "Bouw alle spellen, achter preview per spel." Never wrong, no timers, nothing
spoken.

Behind the release flag `moestuin`: `'test'` (acceptance only) since 26 Dec 2026, its home tile with the red mark
([release flags](../reference/release-flags.md)). Off: no tile, no way in.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Nature knowledge: how a vegetable grows from seed to harvest.
- **Secondary:** Planning and problem solving (EF): sow, water and harvest in the right order; at 6-7 put the pictures in order.

## Playing

A bed goes bare → sown → grown → harvested: the seeds sow it, the watering can makes the vegetable grow, the basket
harvests it (`TOOL_FOR`).

- **4-5, Zaaien, water, oogsten.** One bed and three tools (seeds, the watering can, the basket). Which does the bed
  need now? Drag the tool to the bed, or tap it. Two vegetables a round, three steps each.
- **5-6, Welk bedje?** Three beds at three different stages and one tool: which bed needs it? Drag the tool there, or
  tap the bed. Exactly one bed needs it (tested).
- **6-7, Op volgorde.** A vegetable's pictures from seed to harvest, shuffled (never in order): tap them in order into
  the numbered places (three cards, later four with the sprout).
- **The harvest shows the vegetable** (Mark's mail of 26 Dec 2026: "Oogsten kan duidelijker en de groente laten zien. Nu is
  wortel oogsten klikken op het loof."). A grown bed shows what will be harvested: the carrots' fronds and a little orange
  shoulder (the carrots stand in the soil, drawn before it; a taller top read as a flower pot in the art review), the cabbage, the pumpkin on its vine. The basket on a grown bed pulls
  the vegetable up out of the soil: the carrots rise and show their whole orange root, the cabbage and the pumpkin lift
  off; held up a moment, then into the basket at the bed's end, which then shows them (0.9 s of CSS on `ms-pull` groups
  in `bedSvg(veg, 'harvested', { pull: true })`, drawn once; drawn again, after a language change, the basket is simply
  full). The line names it ("Ja! De wortels komen uit de grond, in het mandje.", `moestuin.yesHarvest.*`). Reduced
  motion: nothing moves, the basket is full at once. `harvestOf(step)` (rules.js) says which step harvests what.
- **The happy farmer** (Mark: "Ook een blije boer kan mooi werken."): Blokje in a sun hat and boots, as on Speelplek's
  tractor (Aankleden's `friendSvg`, so the friends look the same everywhere), stands in the garden's bottom corner. A
  right step: both arms up with a little hop; a choice that does not fit: a puzzled tilt with a hand at the hat, a
  small round mouth and a question mark (never sad or cross); the end card: arms up and a happy hop beside the round's harvest in its basket (`endBasket`: what was
  harvested, at most five, or the round's vegetables when nothing was). On screens up to 700 px high both are small, so
  the card is never taller than before them; with the growing plant on an upright phone they stand beside the stars; on
  a short landscape screen beside the stars, or left out with the plant (it stands beside the words there). A picture only (`aria-hidden`,
  `pointer-events: none`); the line says what happened. The garden keeps room for him below the beds (beside them on
  short screens, where 6-7's numbered places stand in the middle of the garden), so he never covers a bed, a tool, a
  card or a place. Reduced motion: the poses without the hop.
- A choice that does not fit changes nothing, with a kind line; it is quiet for that step, and after two tries the
  right one glows. Six steps a round; stars count mistakes only (once per step).
- **Groeiend plantje of diertje** (`'ouders-groeien'`): Moestuin is in `GAMES` of `web/js/groeibeloning.js` and uses
  only its handle: `grow.start()` when a round begins and the end card through `grow.endCard`, where a finished round
  grows the plant a step. Off (or the parent switched it off): nothing of it.

## Screen readers and keyboard

The bed is a picture named for its vegetable and stage ("Bedje met kool: gezaaid"), every tool, bed and card a real
button, the numbered places say what is in them. The line (`#ms-say`) is a live region; Voorlezen reads it when a
grown-up turned it on. The farmer and the pulled-up vegetable are pictures only (`aria-hidden`); the line names the
harvest. Reduced motion: nothing glows in a loop, the harvest and the farmer stand still (the basket full at once, the
farmer's poses without a hop).

## Free part

Every round for 4-5. 5-6 and 6-7 with the full version (`meta.isLocked`), folded under the free rounds.

## Saved

Under `games.moestuin`: stars per round (`recordStars`, only up), `howSeen` per age, `lastTier`. The plant's step is
Groeiend plantje of diertje's own (`settings.growPlants.moestuin`).

## Completability

`tests/moestuin.solvable.test.js`: every menu round and 400 generated rounds per age, finished by a child who tries the
choices in turn.

## Smoke parts

`moestuin` (`tests/smoke.py moestuin`) runs two parts. `moestuin_flow`: off no tile; the tile, the menu with the locked
ages offering only OK, t1-1 with its how-to card (a wrong tool by a real tap with the farmer's puzzled tilt, the right
one by a real drag, the rest by taps, 2 stars; at each harvest the pulled-up vegetable, the full basket, the line and the
farmer's cheer; the end card's farmer and basket), t2-1 (a drag to a bed, the harvests the same) and t3-1 (a card too
early, then in order) in the full version, axe on each kind; the farmer never over a target at 390x844 (t1, t2, t3),
320x568 (t1-2, t2-2, t3-2), and at 568x320, 844x390 and 320x480 (t1-2, t2-2, and t3-1 with three cards and with four,
every numbered place inside the garden); reduced motion (nothing moves, the basket full at once). `ms_end_cards`: the
end card at 360x640, 320x480, 568x320 and 844x390, with and without the plant, never taller than before the farmer
(`MS_END_BEFORE`, measured on main), not scrolling where it did not, and with the plant `grow_card_layout`. Screenshots
`moestuin-t1-grown-`, `-t1-harvest-`, `-t1-puzzled-`, `-t2-harvest-`, `-t1-harvest-calm-390x844.png`,
`moestuin-t3-1-{3,4}-<size>.png`, `moestuin-end-<size>[-grow].png`.
