# Bubbels schieten

- Glossy bubbles that look like soap or glass, each colour with its own symbol (circle, star,
  triangle, diamond, heart, square), so colour-blind children can play too.
- Drag to aim and release to fire. A dotted guide line shows one bounce off the wall and a ghost
  circle where the bubble will land; the shot always lands exactly there. Tap the small bubble
  next to the launcher to swap it with the loaded one. Level 1 shows an animated hand ("Sleep
  omhoog en laat los!") until the first shot, and any level shows it again after 9 idle seconds.
- Three or more of the same colour pop, with a pop sound made by the Web Audio API (no sound
  files). Bubbles that lose their hold fall, bounce and pop.
- The ceiling drops a row after a number of misses (the dots next to the launcher, with a small
  ceiling-and-arrow picture that blinks red when one or two are left). Clear the
  board to win, with 1 to 3 stars depending on the number of shots.
- 30 levels as data in `web/games/bubbels/levels.json`. Levels 1-10 are free; 11-30 are part of
  the "volledige versie" (see [Full version](../reference/full-version.md)).
- Dutch and English UI, portrait phone and desktop, works offline (service worker) and makes
  zero network requests to anywhere but its own origin (a Content Security Policy enforces it).

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Visual-motor aiming: aim and bank a shot off the walls.
- **Secondary:** Planning and problem solving (EF): pick the shot that frees the most bubbles; the next bubble waits beside the launcher and can be swapped in.

## House style (`bubbels-stijl`)

Issue #278, Mark's "Als het kan, graag" (reply to the digest of 14 Dec 2026); behind the release flag
`'bubbels-stijl'`, `'test'` (the acceptance site and previews only) until Mark's "alles mag live" (15 Dec 2026), `true` since.

- **Bubbles**: flat circles with one soft inner edge and an outline (`drawFlatBubble`, `FLAT_COLORS` in
  `web/js/bubble-art.js`): no gradient, gloss, rainbow or sparkles; the same six colours by name and order,
  tuned to the house palette, each with its symbol. `tests/bubbels-stijl.test.js`: the closest pair is at
  least as far apart (CIE76 ΔE) as the glossy set for normal vision and simulated protanopia, deuteranopia and
  tritanopia; the outline 3:1 on the cream paper, the bubble 3:1 on the dark paper, the symbol 3:1 on its bubble.
- **Board**: cream paper (`#fbf7f0`) with three cut-paper scraps in the groups' tints and a flat paper hill
  behind the launcher (`makeFlatBackground`); the ceiling plate, shooter, aim dots, swap arrow and miss dots
  in ink; the warning keeps its red. In the dark look (`data-theme="dark"`) the board has its own deep paper
  and light ink (`FLAT_DARK`); the board reads the flag and the theme each time it is drawn.
- **Unchanged**: the levels, random play, the rules, the sounds, the saves, the free part, the menu and HUD
  (already the shell's). Slangetje and the home screen keep the glossy bubbles; the home tile is not redrawn.
- **Off**: `GLOSS` in `game.js` holds every colour of before, so the board is drawn exactly as it was.
- Smoke part `bubbels-stijl`: on and off, light and dark, 390x844 and 320x568, the paper under the board and
  a shot, `shots/bubbels-stijl-*`.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Grid rules go in `web/games/bubbels/grid.js` with a test.

The flying bubble follows the path planned by `planShot` in `grid.js` (the same trace as the
aiming guide), so it always lands in the ghost cell; keep it that way.
