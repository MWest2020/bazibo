# Verstoppertje (Hide and Seek)

A looking game for the youngest, in `web/games/verstop/` (id `verstop`, ages 3-7; the rounds and
what a tap means in `rules.js`, pure and tested; the drawings in `art.js`; the screens in
`verstop.js`). Mark's idea (20 Nov 2026): "find a little animal and where it can be; lift a little
stone or look behind a little tree; if it is not there, another little figure waves", a
seek-and-find crossed with an advent calendar. The name is the generic Dutch word for hide and
seek; nothing of any picture-book franchise (no striped figure, no franchise names), all art our
own, drawn in code.

- The animal to find is shown big at the top ("Zoek de egel!"). The scene (garden, forest, beach,
  farm) has hiding spots drawn as part of it: stones, bushes, little trees, upside-down flowerpots
  and buckets, a haystack, shells, a sandcastle, a log, a little red door in a tree stump and
  numbered advent-calendar windows. A tap lifts the spot, pushes it aside or swings its door open.
- Behind every other spot lives a friendly creature (a snail, ladybird, mouse, frog, bird, bee,
  butterfly or mole) that peeks out and waves ("Hoi van de kikker!"). Then the spot settles back
  ajar with the creature peeking out of the crack, so the child sees where they already looked:
  clearer for a three-year-old than a spot that closes all the way and looks untouched. Never
  "wrong": no buzzer, no losing, no timers, no voice; the sounds are the shell's plink and chime.
- Found: a chime, sparkles and a little hop; the animal stays in sight, then the end card with
  stars and the next round. Stars count only extra looks, each spot once, gently: up to half of
  the other spots is still 3 stars (`starsFor`).
- Harder by what the child must do, never by speed: tier 1 (3-4) 4-5 big spots and one animal;
  tier 2 (4-6) 6-7 spots and two animals in one round; tier 3 (5-7) 7-8 spots, the animal with a
  red scarf, a yellow bow or a pink flower (never one close to the animal's own colour, such as a
  pink flower on the piglet: `NOT_WORN`) among two look-alikes of the same animal (another
  feature or none: "Ook een egel, maar zonder rode sjaal."), and every second round a memory
  question: once the animal is found every spot closes, "Waar was de kikker?", the first creature
  the child met.
- Rounds are seeded per id (`garden-t1-3`), each tested over 200 seeds per scene and tier: the
  animal behind exactly one spot, nobody twice, look-alikes differ by their feature, every round
  ends. The spots stand in a scattered grid (`spotLayout`): 64 px or more and on screen from a
  320 x 568 phone to a desktop, upright and sideways, never overlapping.
- Free: tier 1 in the garden (6 rounds). The full version adds the forest, the beach and the
  farm, tiers 2 and 3 and random rounds (a new place every time).
- Saved under `games.verstop`: stars per round, random rounds per tier, the how-to cards seen,
  the last place and the last tier. A round in progress is kept while the app stays open ("keep
  playing").

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Visual search: find the little animal behind a stone, a bush or a door.
- **Secondary:** Working memory (EF): at 5-7, every second round asks "Waar was de kikker?" once every spot has closed.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Verstoppertje (Hide and Seek, id `verstop`): Mark's search game (20 Nov 2026: "find a little animal
and where it can be, lift a little stone or look behind a little tree; if it is not there another
little figure waves"). "Verstoppertje" / "Hide and Seek" are generic words; never use "Waar is
Wally", "Where's Waldo/Wally", "Kiekeboe" or any other franchise name (code, strings, store texts),
and never draw a striped red-and-white figure with glasses and a bobble hat or anything like that
franchise. All art is ours, in `art.js`: every animal, creature and spot differs by shape and colour
(`COLORS`, tested), no ids or `url(#)` in the drawings; a figure's `vz-arm` group is drawn from the
shoulder up and to the right (CSS waves it round that corner); a door's or flap's figure is shrunk
into its doorway (`figureFit`) and grows back to full size once found. The rounds and what a tap
means are pure in `rules.js` (tested in `tests/verstop.test.js`, 200 seeds per scene and tier: the
animal behind exactly one spot, no occupant twice in a round, look-alikes the same animal with
another feature or none, never a feature close to the animal's own colour (`NOT_WORN`; every
feature an animal may wear 90 or more apart in RGB, at least two per animal), every round ends when every spot is opened in any order, straight to the
animal is 3 stars). The animal moves on (Mark's playtest, 20 Nov 2026: the hedgehog 5 times in the
same spot, because every round was seeded alone and "again" replayed it exactly): `placeAnimals`
never hides an animal behind the kind of spot or in the place on screen (`samePlace`, judged in
`PLACE_BOXES`) of an animal of the round before, and no kind or cell more than `MAX_SAME_SPOT` (2)
times in a tier's 6 rounds (tested over the menu's rounds and 200 seeded runs per scene and tier,
the centres apart in every measured box); a round played again (`fixedRound(id, after)`, the same
friends) and a random round avoid the round just played too. A round id keeps its number and
animal, so saved stars stay with it. Tiers are harder by what the child must do, never by speed: t1 4-5 spots and
one animal, t2 6-7 spots and two animals, t3 7-8 spots with two look-alikes and on even rounds the
memory question (`memoryAsk`: the first creature met; none met, no question). Never "wrong": a
look is a hello ('friend' or 'lookalike'), the spot settles back ajar so the child sees where they
looked, the memory question closes every spot. Hints (Mark's playtest, 23 Nov 2026: "otherwise it is
just guessing"): a bit of the animal peeks out over the top of its own spot (`clueFor`/`cluesOf` in
`rules.js`, tested over the same 200 seeds per scene and tier: every animal's spot gives its own
clue, never a friend's spot; the peeks are `PEEKS` in `art.js`, the head-top that tells it apart
(spines, long ears, floppy ears, tufts, eye stalks...), all about as high, drawn behind the cover at
the spot's `PEEK_AT` (for a door out of the stump's hollow, under the stump's `front`, which every
door draws with or without a hint), in its own colours; a whole peek stays inside its spot's box, and
`vz-clue` holds nothing but the peek, so between two peeks a spot with a hint draws exactly the same
pixels as one without). The sandcastle's flag is `CASTLE_FLAG` (sky blue): never a feature's colour
(a red flag read as the red scarf) and far from every animal's (tested). Harder by tier (`TIERS[t].clue`), never by speed: t1 `always` (a
little of it from the start, still), t2 `sometimes` (each animal's head comes up now and then and
goes back, each clue spot on its own beat), t3 `rarely` (less often, only a little) and the
look-alikes peek too, each with a glimpse of its own feature's colour (or none), so "a hedgehog is
here" is not enough and the colour tells the real one apart (the glimpses in `PEEK_FEATURES` sit as
high as the head, so they show over every kind of spot). Slow CSS slides only, no flash, no arrow or
glow; gone once the spot is opened, in the memory question and at the end; with
`prefers-reduced-motion` every clue stands still and in sight, as far out as at its peak. Seen is
measured in pixels, not CSS state (`verstop_hint_pixels`, `tests/smoke.py verstop-pixels`): every
animal over every kind of spot with every feature, still, at the peak and with reduced motion, adds
at least `VZ_HINT_MIN` pixels to a spot drawn 200 px wide (t1 400, t2 600, t3 200), a feature at
least `VZ_FEATURE_MIN` (150) in its colour, and nothing outside the spot; with the peek slid away,
every kind of spot with a hint draws 0 pixels different from one without (a hint must never give
the spot away by itself); a new animal, spot or feature must pass it. `starsFor` counts extra looks only, each spot once
in a round (a second look at a spot counts nothing, also in the memory question), never time; a hint changes nothing there. No timers, no voice; sounds are the shell's
`plink` and `chime`. Spots are buttons placed by `spotLayout` (pure, tested over every box from 260 x
290 up and the measured smoke-test boxes: `MIN_SPOT` 64 px or more, inside the box, never
overlapping); only CSS transforms move the cover and the figure inside them. Free: tier 1 in the
garden (`meta.freeScenes`, `meta.freeTiers`); the full version adds the forest, beach and farm,
tiers 2-3 and random rounds. Saved: stars per round (`<scene>-<tier>-<n>`), random rounds per tier,
`howSeen`, `lastScene` and `lastTier` (all shapes `sanitizePayload` already knows). New animals or
creatures need a drawing, a unique colour and `verstop.the.<id>` (animals also `verstop.an.<id>`)
in both languages.

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the ladybug's legs, the frog's feet and the mole's paw join their bodies, the log's mushroom stands right way up, the lamb has two cheeks, the advent window's handle is a round knob (the bar read as a 1), and the how-to card's bush is inside its picture.

## Willekeurig per age (`verstop-willekeurig`)

Behind the release flag `'verstop-willekeurig'` (`true` since 23 Dec 2026, Mark's mail of 23 Dec 2026, 13:47, on the digest: "bazibo alles live."; `'test'` from 22 Dec 2026; the design round of 22 Dec 2026, [puzzles for the
youngest](../plans/designs-2026-12.md#4-puzzles-for-the-youngest); Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook
voor de jongste, nu zijn ze alleen 8+"), as Kralenketting's `'kralen-willekeurig'`: a Willekeurig card at the end of every age's rounds ("Willekeurig · 3-4", 4-6, 5-7), each press a new round of that age in a new place; 3-4's is free like its rounds and, without the full version, always in the free garden (`randomScenes`), the rest with the full version. Off: exactly as before.
Tests `tests/willekeurig.test.js`; smoke part `willekeurig`.
