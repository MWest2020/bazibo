# Limonade (Lemonade)

A colour-sort pouring puzzle with lemonade glasses, in `web/games/schenken/` (id `schenken`; the
rules, the solver and the levels in `rules.js`, pure and tested; the glasses in `art.js`; the screens
in `schenken.js`). Mark, 1 Dec 2026: "Pouring glasses" (issue #136). Never wrong, no timers, nothing
spoken.

- Tap a glass (it lifts up), then another: the lemonade on top pours in when the same kind is on top
  there or the glass is empty, as much as fits. A pour that cannot happen just does not, with a short
  line why. Done when every glass holds one kind; a finished glass gets a straw and a lemon slice.
- "Terug" takes back the last pour, always, back to the start; "Opnieuw" goes back to the start at
  once.
- Every kind of lemonade has a colour and a sign on each layer (circle, square, triangle, diamond,
  star, heart, drop, leaf), so colour-blind children can play too.
- Levels: 12 per age, each proven solvable by a search (`solve`), never with a glass already done at
  the start. Always two empty glasses. They get harder from level 1 to 12 (Mark, 2 Dec 2026: "van
  level 1 en 11 in dezelfde categorie iets moeilijker worden, anders net zo goed randomizer"): more
  kinds (3-5: two, then three, then four kinds in glasses of three; 6-7: four to six kinds in glasses
  of four; 8-10: six to eight), and within the same number of kinds a longer shortest way (`minMoves`,
  a breadth-first search; never shorter than the level before). The fewest pours now run 4 to 10
  (3-5), 9 to 20 (6-7) and 14 to 27 (8-10); `tests/schenken.test.js` checks the curve.
- Every level has its own kinds of lemonade ("kleurveranderingen"): `palette` maps the level's
  colours to `FLAVOURS`, as different from the level before as can be (in 3-5 never more than one kind
  the same as the level before), and every age shows all eight. A set must look apart for colour-blind
  children (`tools/colour-vision.mjs`: the closest pair as seen normally, with deuteranopia and with
  protanopia, at least `APART` for its size): up to four kinds never red with green or blue with
  purple; with five or more of our eight some pair is close, and the sign on every layer tells them
  apart.
- The seed and the kinds of every menu level are picked by `node tools/gen-schenken.mjs` (about a
  minute, the same output every run) and kept in `levels.js`; run it after changing `TIERS` or the
  generator. `levelFor` makes the level from that seed on the device and proves it solvable. Stars
  stay saved by level id (no format change), so stars earned before 2 Dec 2026 carry over to the new
  level with the same number.
- Animals at a table above the glasses (Mark, 2 Dec 2026: "mag ook een diertje of diertjes aan een
  tafel die de limonade opdrinken"): one for every kind in the level, each with a napkin in its
  favourite colour with that kind's sign: Vosje (fox, strawberry), Poes (cat, orange), Kuiken (chick,
  lemon), Kikker (frog, apple), Olifant (elephant, blueberry), Uil (owl, grape), Big (pig, raspberry),
  Schildpad (turtle, mint); drawn in code (`seatSvg` in `art.js`). When a pour fills a glass with one
  kind, a copy of the glass flies to that animal's place and the glass fills up again; the animal
  drinks it (eyes shut, a straw; the elephant with its trunk), then mmm with a heart, and keeps the
  empty glass. A pour that cannot happen makes them all curious (round eyes, a brow up, never sad); a
  level done, the last animal says mmm, then they all cheer (paws up, sparkles) on the board and on
  the win card, which comes about 2.7 s after the last pour (a tap on the board brings it at once). Only a picture
  (`table.js`, pure): who has had a drink is read from the glasses, so undo and "Opnieuw" put an
  animal back to waiting, and the glasses, the win check and the solver never see the table. With
  reduced motion nothing flies or moves, the faces and poses still change. Decoration: `aria-hidden`.
- **Never lost without knowing** (Mark, 3 Dec 2026: "limonade op latere leeftijden is ook niet uit te
  spelen"). Every level can be finished, but with six to eight kinds and two empty glasses a pour
  that is allowed can leave no way to the end (in 8-10 more than half of the children pouring at
  random get there; 8-10 level 8: pour glass 4 into 9, 7 into 10, 2 into 4 and nothing can be poured
  any more, while the game only said "Daar zit een andere limonade bovenop"). After every pour, undo
  and restart, `stepsBack` (the same `solve` that proves the levels, from each earlier position)
  says how many undos lead back to a position that can be finished; while that is 1 or more the undo
  button glows orange and the line says "Zo lukt het niet meer. Tik {n} keer op de oranje knop."
  (more than 5 undos: the restart button glows instead and the line says to start again)
  Under a millisecond. `tests/schenken.solvable.test.js` lets random children play every menu level
  and checks the count is exactly right (one undo fewer has no way, by the breadth-first
  `minMoves`); the smoke test (`schenken_lost`) plays the 8-10 level 8 case by real taps.
- Stars by the number of pours against the level's `par` (the length of the way the solver found;
  not always the shortest, so a child can beat it): at par or better 3, up to half as many again 2,
  else 1. Undone pours still count. Never time.
- Free: the 12 levels for 3-5 (`meta.freeTiers`). The full version adds 6-7 and 8-10.
- Saved under `games.schenken`: stars per level, the how-to card seen and the last tier.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Planning and problem solving (EF): plan the pours so every glass ends with one kind.
- **Secondary:** Cognitive flexibility (EF): when a way gets stuck, take back and try another (Terug, always to the start).

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Limonade's menu levels (seed and kinds) come from `tools/gen-schenken.mjs` into `web/games/schenken/levels.js`, never by hand; the curve and the colour-blind check are in `tests/schenken.test.js`.

Limonade (Lemonade, id `schenken`; Mark: "Pouring glasses"): our own lemonade glasses (`art.js`; every
flavour a colour 60+ apart in RGB and its own sign on every layer, tested). The rules, the solver and
the levels are pure in `rules.js`: a pour moves the whole top colour as far as it fits, onto the same
colour or into an empty glass; done when every glass is empty or full of one kind; `solve` is a
depth-first search over positions with pruning (a one-colour glass into an empty one, a second empty
glass) and a node budget; `makeLevel` shuffles, refuses a glass done at the start or too many equal
neighbours, and keeps only solvable ones (tested: every menu level and 200 seeds per tier solvable
without a budget, in time). `TIERS`: 3-5 three kinds in glasses of three, 6-7 four and five, 8-10 six
to eight, always two empty glasses, 12 levels each. A tap picks up, puts down or pours (`tapGlass`;
a pour that cannot happen says why); undo by history, always; after every pour `stepsBack` says how
many undos lead back to a position that can still be finished, and while that is 1 or more the undo
button glows and the line says how often to tap it (Mark, 3 Dec 2026: "games moeten altijd
uitspeelbaar zijn"; tested in `tests/schenken.solvable.test.js` from positions random children reach); `starsFor` by pours against the
solver's `par` (undone pours count), never time. Free: t1. Saved: stars per level, `howSeen`, `lastTier`.

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): while drinking, the straw bends over the glass's rim into the drink (it went in through the side).

## Willekeurig per age (`schenken-willekeurig`)

Behind the release flag `'schenken-willekeurig'` (`true` since 23 Dec 2026, Mark's mail of 23 Dec 2026, 13:47, on the digest: "bazibo alles live."; `'test'` from 22 Dec 2026; the design round of 22 Dec 2026, [puzzles for the
youngest](../plans/designs-2026-12.md#4-puzzles-for-the-youngest); Mark's mail of 21 Dec 2026: "Willekeurige puzzels, ook
voor de jongste, nu zijn ze alleen 8+"), as Kralenketting's `'kralen-willekeurig'`: a Willekeurig card at the end of every age's levels ("Willekeurig · 3-5", 6-7, 8-10), each press a new level of that age (`randomLevel` in `rules.js`): the number of kinds and the kinds of one of the age's menu levels (3-5: one of its first nine, 2 or 3 kinds, so the kinds stay apart for a colour-blind child as the menu's do), the glasses from a new seed, proven solvable, and for 3-5 never longer than the longest of those nine levels (`RANDOM_EASY`). 3-5's card is free like its levels, the rest with the full version. A random level saves no stars, only the count per age (`games.schenken.random`); its end card offers "Nog een" (`random.new`) and the levels. Off: exactly as before.
Tests `tests/willekeurig.test.js`; smoke part `willekeurig`.
