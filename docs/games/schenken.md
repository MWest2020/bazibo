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
