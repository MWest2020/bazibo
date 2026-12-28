# Moestuin (Vegetable Garden)

A farm game in `web/games/moestuin/` (id `moestuin`, in Wereld with the sections plan, `learning` without it, ages 4 to
7): the rounds and a choice pure in `rules.js` (tested), the drawings in `art.js` (the vegetables are Speelplek's farm
art, `speelplek/farm-art.js`), the screens in `moestuin.js`. Mark's mail of 26 Dec 2026: "Verder boerderij
spelletjes.", and after the proposal "Bouw alle spellen, achter preview per spel." Never wrong, no timers, nothing
spoken.

Behind the release flag `moestuin`: `true` since 28 Dec 2026 (Mark's mail of 28 Dec 2026, 19:53 CET: "I love the games now. After fixing feedback, they can go live."); `'test'` (acceptance only, its home tile
with the red mark) from 26 Dec 2026 ([release flags](../reference/release-flags.md)). Off (a kill): no tile, no way in.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Nature knowledge: how a vegetable grows from seed to harvest.
- **Secondary:** Planning and problem solving (EF): sow, water and harvest in the right order; put the growth pictures in order (three, four at 6-7).

## Playing

A bed goes bare → sown → grown → harvested: the seeds sow it, the watering can makes the vegetable grow, the basket
harvests it (`TOOL_FOR`). Three kinds of step:

- **tool:** one bed and three tools (seeds, the watering can, the basket). Which does the bed need now? Drag the tool to
  the bed, or tap it.
- **bed:** two or three beds at different stages and one tool: which bed needs it? Drag the tool there, or tap the bed.
  Exactly one bed needs it (tested).
- **order:** a vegetable's pictures from seed to harvest, shuffled (never in order): tap them in order into the numbered
  places (three cards, or four with the sprout).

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

### Round 2: rounds and layout

**Rounds (Mark's test of 27 Dec 2026:** "de volgorde van zaadjes, water en plukken is leuk, maar werkt maar voor
elke groente 1x. Geen 6 rondes."**).** Three rounds per age, six steps each, the kinds mixed; no step comes twice in a
round, every vegetable is in every round, and every round harvests something (all tested, `stepKey`):

- **4-5, Zaaien, water, oogsten (`m1`).** Round n sows, waters and harvests `VEGGIES[n-1]` (so each vegetable's sequence
  comes up once in the menu), then two beds twice (the other two vegetables, two different tools), then that vegetable's
  three pictures in order.
- **5-6, Klusjes in de tuin (`m2`).** Two of each kind in a shuffled order, never the same kind twice in a row: one bed at
  a single stage (two different vegetables and stages, so never a sequence), three beds, three pictures.
- **6-7, Van zaadje tot groente (`m3`).** Three beds three times (each tool once) and four pictures three times (each
  vegetable once), taking turns.

Each kind's how-to card shows the first time a round reaches it (`HOW_KEY`), also in the middle of a round. Harder by age:
two beds, then three; three pictures, then four; the sequence only at 4-5.

**The bed step uses the screen** (the same test: "De 'welke fase nu' is leuk, maar scherm wordt niet goed benut. Figuurtje
mag groter of als het kan de kaarten."). On an upright screen the beds stand above each other beside the farmer, each card
as wide as the garden lets it and its drawing as big as the card (about 2.3 times as wide as in the row at 390x844); the
farmer is bigger (`--ms-fw`), and on screens over 700 px high so are the tools, the tool to drag and the pictures. On
screens up to 700 px high a bed card puts its name beside the drawing, so the drawing keeps the card's height. Short
landscape screens (as Dieren voeren) put the bar on the left and the garden beside the line, the dots and the tools, so
nothing runs off the screen (before, the tools ran off at 568x320); the beds stand above each other there too, and an order
step's numbered places stand two by two.

**After the reviews of round 2** (agy 6/10 and an Opus reviewer 6/10, then 6 and 7, on the screenshots; an Opus code
review): the bed cards are opaque (no fence or sun through them); an order step's numbered places stand two by two above
the sky's fence and chicken, as big as the garden lets them (container units); in short landscape the beds get three fifths
of the width (the tool beside them is a picture) and every bed is drawn the same size (on shorter upright phones the name
has a column of its own width); the tool of a bed step is flat, a picture to drag, never a button look; the Zaadjes tool is
a plain packet with seeds (a vegetable on it pointed non-readers at that vegetable's bed); the 4-5 tool step's bare bed
shows its plant label (the vegetable on a stake, as a sown bed has, `bedSvg(…, { label: true })`), so a child who does
not read sees what the bed is for; after a placed card the line asks for the next place by its number ("Wat komt op plek
2?", `moestuin.askOrderNext`, so a screen reader hears each one); a round's bed steps never show the same garden twice
(the same vegetables at the same stages, `gardenKey`, tested); the harvest lifts the vegetable less high (it comes out of
the soil and goes into the basket).

**Mark's mail of 28 Dec 2026** ("should be below each other with sets of three, four is ok; otherwise the empty spot
looks off"): an order step's three numbered places stand one under the other (`.ms-row[data-n="3"]`), beside the
farmer with the garden's whole height as a bed step's beds (the review of #647: below the farmer's room they were 37 px
on a 320x568 phone), four stay two by two; on short landscape screens three pictures to tap stand in one row of three
(four two by two).

## Screen readers and keyboard

The bed is a picture named for its vegetable and stage ("Bedje met kool: gezaaid"), every tool, bed and card a real
button, the numbered places say what is in them. The line (`#ms-say`) is a live region; Voorlezen reads it when a
grown-up turned it on. The farmer and the pulled-up vegetable are pictures only (`aria-hidden`); the line names the
harvest. Focus: after a tap or a drag nothing gets the focus (no choice may look picked); after a key, or a screen
reader's click (a click with `detail` 0, which NVDA and JAWS send without a keydown), a choice that went takes the focus to
the next step's first choice, and so does a how-to or end card closed that way; a key with the focus nowhere on the screen
brings it to the first choice. Reduced motion: nothing glows in a loop, the harvest and the farmer stand still (the basket full at once, the
farmer's poses without a hop).

## Free part

Every round for 4-5 (`m1`). 5-6 and 6-7 with the full version (`meta.isLocked`), folded under the free rounds.

## Saved

Under `games.moestuin`: stars per round (`recordStars`, only up), `howSeen` per kind of step, `lastTier`. The plant's step
is Groeiend plantje of diertje's own (`settings.growPlants.moestuin`).

**Ids (AGENTS.md: ids keep their meaning).** Round 2 (27 Dec 2026) changed what a round is, so its rounds have new ids:
`m1-1` … `m3-3` (tiers `m1`, `m2`, `m3`). The first version's `t1-1` … `t3-6` (tiers `t1`-`t3`, six rounds each) are
retired (`RETIRED_TIERS`): never a menu round again, `fixedRound` gives null for them, and their stars stay in a save as
they were. `howSeen` keeps its keys `t1`, `t2`, `t3`, which now mean the card of a kind (`HOW_KEY`: tool, bed, order), the
cards the first version's tiers showed. `lastTier` is now `m1`-`m3` (an old `t1`-`t3` value is only overwritten).

## Completability

`tests/moestuin.solvable.test.js`: every menu round and 400 generated rounds per age (at 4-5 with each vegetable),
finished by a child who tries the choices in turn.

## Smoke parts

`moestuin` (`tests/smoke.py moestuin`) runs two parts. `moestuin_flow`: off no tile; the tile, the menu (three rounds
per age) with the locked ages offering only OK, m1-1 with its how-to card (a wrong tool by a real tap with the farmer's
puzzled tilt, the right one by a real drag, the rest by taps, 2 stars; the beds' and the pictures' how-to cards on the way;
at each harvest the pulled-up vegetable, the full basket, the line and the farmer's cheer; the end card's farmer and
basket), m2-1 (the kinds mixed, a drag to a bed, left in the moment before its end card) and m3-2 (a card too early, then
in order) in the full version, axe on each kind; at 390x844 the bed step big (each bed drawn 200 px wide or more, the beds
over half the garden, the tools 130 px high or more); every kind (tool, two beds, three beds, three and four pictures) at
320x568, 568x320, 844x390 and 320x480: every bed whole inside the garden, apart from the tools and each other, every
target on screen and 44 px or more, no sideways scroll, the farmer never over a target, every numbered place inside the
garden, the pictures on screen and 44 px or more (`ms_fit`, `ms_order_fit`), the bare bed of a tool step with its plant
label; French at 568x320; reduced motion (nothing moves, the basket
full at once), then a step by the keyboard and the focus on the next step's first choice, a how-to card closed by a key
(the focus on the first choice), a tap (no focus) and a screen reader's click (the focus on the next picture). `ms_end_cards`: the end card
at 360x640, 320x480, 568x320 and 844x390, with and without the plant, never taller than before the farmer
(`MS_END_BEFORE`, measured on main), not scrolling where it did not, and with the plant `grow_card_layout`. Screenshots
`moestuin-menu-`, `-m1-`, `-bed-`, `-bed2-`, `-order-` (the line after a placed card, no focus after a tap), `moestuin-fr-{tool,bed3,order}-568x320.png`, `-t1-grown-`, `-t1-harvest-`, `-t1-puzzled-`, `-t2-harvest-`,
`-t1-harvest-calm-390x844.png`, `moestuin-{tool,bed2,bed3,order-3,order-4}-<size>.png`, `moestuin-end-<size>[-grow].png`.
