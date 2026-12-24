# Rusttafel (Calm Table)

Calm play where every touch answers, in `web/games/rusttafel/` (id `rusttafel`, one tile in Creatief right after
Speelplek). Built from the designs of 22 Dec 2026 ([part 3](../plans/designs-2026-12.md#3-rusttafel-calm-play-where-every-touch-answers),
mockups r0-r4), with the defaults of #513 (Mark did not answer, the defaults hold: build in the plan's order; the
Rusttafel is one tile inside Creatief; the Zandtafel keeps its lit, grainy sand), the Zandtest's falling sand
(`tools/lab/zand.*`) and Mark's ideas after it (mail of 22 Dec 2026, 13:13: "Zandtafel ook een top down variant? En
kasteel met water of zo."). The magic sand of his mail of 11 Dec 2026 ("Een magic sand game. geef zand een kleur, drop
het meng het.") is its Strooien. Behind the release flag `rusttafel`: `'test'` (acceptance only) since 23 Dec 2026.
Concepts only: no projection-table product's name or look; our own names, art and models.

**Version 2 (24 Dec 2026)**, from Mark's mail of 24 Dec 2026 after trying it on acceptance: "Rusttafel: Heeft
potentie, maar mogelijk moet dit los worden voor NAH en gehandicapten. Denk sowieso een goede. Voor bazibo:
Zandkasteel is niet scherp. en valt buiten de bazibo stijl. Vijver reageren de vissen niet, wat ik wel verwacht. Zand
strooien ook niet helemaal in de stijl, wel leuk. Winden ok, maar kleurtjes kiezen, iets van blaadjes of zo." The look
of all five was redone in Bazibo's flat cut-paper style (direction and a polish pass by the Fable model): a crisp
castle picture over flat sand bands, flat strooi-sand with a surface line, fish that answer a touch within a second,
and colours and leaves or petals in Kleurenwind. A separate calm app for people with NAH is a note for Mark only, not
built.

For children from 3, and for adults and children who play best with cause and effect (the day care that asked for
Voorlezen). No text is needed to play; the names are for the grown-up and for screen readers.

## The same for every activity

- **Every touch answers** at once, anywhere, with colour, a little motion and a soft sound. Nothing to find, nothing
  right or wrong, nothing to finish: no score, no stars, no timer, no end. Rustig stoppen's zandlopertje stops it when a
  parent set a play time.
- **Many hands**: every finger is followed at once (Pointer Events; the Aanraaktest's numbers), so two or three people
  can play on one tablet. A tool button answers on its own finger's pointerup, also while another finger is still in
  the sand (the browser makes no click for a second finger).
- **Soft**: slow fades (a second or more), nothing faster than three changes a second, sounds from one calm scale
  (`CALM_SCALE` in `web/js/audio.js`, low C major pentatonic: any order sounds fine) with a slow attack, at most
  `CALM_VOICES` (6) at once and `CALM_GAP` between two (the design's soft limiter when many hands play); the sand's
  "shhh" is quiet filtered noise. Sounds follow the app's sound setting and the carer's switch.
- **Weer rustig** (top right, three slow waves): slowly brings the scene back to its start: the sand runs out from the
  bottom, the tray smooths flat with a slow wave, the rings fade, the lights let go, the ribbons fade.
- **The back button is held** (`HOLD_MS`, 0.9 s, a ring fills round it), so a whole-hand player does not leave by
  accident; a short press shows "Even vasthouden". From the keyboard or a screen reader (a click without a pointer) it
  leaves at once; so does the device's back button (a grown-up's).
- **Voor begeleiders** (the menu, a padlock, behind `askParent`): "Geluid: aan / uit" and "Zachter licht: aan / uit"
  (a dim layer over the play screen for someone sensitive to light), each saying aan or uit. Those two are all that is
  saved (`games.rusttafel.sound`, `.soft`; they travel with Voortgang overzetten).
- **Reduced motion**: nothing travels. A ring appears and fades where it is, the fish stay where they are, the lights
  only glow round a finger, the tray does not wiggle; the sand still falls and a ribbon still follows the finger (that
  is the child's own motion).
- **Colour is never the only cue**: each sand colour has its own pattern in the grains and on its button (plain, dots,
  stripes across, stripes down, diagonal, checks, rings, crosses; a mix is speckled); each Kleurenwind colour has its
  own pattern in its ribbon.

## The activities

- **Zandtafel: strooien** (free with four colours): the Zandtest's falling sand, seen from the side. A finger pours
  sand of the chosen colour (any number of fingers at once); grains fall and slide into heaps. Eight colours, Verf
  mengen's pots (geel, rood, blauw, wit free; oranje, groen, paars, zwart in the full version). **Schudden** lifts loose
  grains a little and sideways over 24 frames, so peaks slump (a small wiggle of the tray). The **toverlepel** (full
  version): the grains under it are stirred into one colour, mixed as Verf mengen mixes paint (subtractive, `mix`,
  never an RGB average), with Verf's name in a small bubble and the live line ("Gemengd: groen"). The **flesjes** (full
  version): one button goes through a tall bottle, a round flask, a jar and back to the open tray; in a bottle the sand
  runs in through its neck wherever the finger is (a funnel), so it fills in layers.
- **Zandtafel: graven en bouwen** (full version), Mark's top-down tray: a height field seen from above, drawn as four
  flat bands (a ridge, flat sand, a furrow and the deep, darker second sand) with a one-cell cut-paper edge on the lower
  right of every step, no grain. **Graven**: a finger digs a furrow, the sand heaped on its banks (sideways, not ahead
  of the finger). **Harken**: four small furrows at once. **Kasteel**: a tap presses a castle: a mound of wet sand in
  the field (water runs round it) with a crisp picture of a castle from above over it (drawn at the device's pixels,
  ink outline, a pennant in one of six colours, a small turn of its own; it grows in, and fades when a finger digs
  into its middle or Weer rustig's wave passes it); pressed on another castle it takes its place, at most 12.
  **Water**: a finger pours from a little bucket; the water runs downhill over the sand and fills the low places, so a
  dug moat fills and a furrow becomes a stream; it soaks slowly into the sand, which darkens. Water is three flat
  tones (shallow, water, deep). Wet sand holds a steeper slope (the castle's mound stands), dry sand slides flatter.
- **Vijver** (free): a pond from above with lily pads, stones and seven round fish, flat with ink outlines. A touch
  makes rings that spread and cross (at most 10 at once), each a soft note by where on the pond; a ring rocks the lily
  pads it passes. **The fish answer at once** (Mark: "Vijver reageren de vissen niet, wat ik wel verwacht"): a gentle
  tap calls every fish within `NOTICE_R` (260 px, more on a big screen): three small bubbles rise from its mouth, it
  turns and swims to the touch quickly, nibbles round it (a small ring at its nose) and, after `LURE_TIME`, turns away
  for a while; a finger held there keeps them nibbling. A fast touch (a quick swipe, or a second tap within 450 ms
  close to the first) scatters them: each darts away with a small V of a wake and slows down over `FLEE_TIME`. A ring
  passing a fish makes its body rock once. Within one second the fish in reach are visibly closer, or further
  (tested). With reduced motion they only turn where they are.
- **Lichtjes** (full version): a friendly evening sky. Hold a finger still and warm lights gather round it on a calm
  spiral (each light to its nearest finger, so two fingers share them); lift it and they drift apart slowly while a
  soft chord sounds.
- **Kleurenwind** (full version): a swipe leaves a broad ribbon that fades three seconds after the finger lifts (at most
  ten at once: older ones fade sooner, never cut off). Where ribbons cross they multiply, like pigment (light is taken
  away: yellow and blue make green; never an RGB average). **Choosing** (Mark: "kleurtjes kiezen, iets van blaadjes of
  zo"): a row of three buttons for what rides the wind, **Linten** (ribbons), **Blaadjes** (leaves) and
  **Bloemblaadjes** (petals), and a row of seven colour buttons: "alles" (six wedges: each swipe the next colour, the
  default) and the six colours, each with its own pattern, the brand's night shades (a light tint for the ribbons, the
  solid for leaves and petals). Leaves and petals: a tap blows a little puff, a swipe drops one every `BIT_EVERY` px;
  they ride a calm breeze to the right, swaying and turning slowly, and fade after about `BIT_LIFE` s (at most
  `MAX_BITS`, the oldest fade sooner). With "alles" the leaves take autumn's colours and the petals blossom's. Three
  leaf shapes and two petal shapes, flat with an ink outline. With reduced motion they stay where they fell and fade.
  The palette is a paint tool like Strooien's sand pots, not colouring-in (so not `colour-in.js`). The choice lasts
  while the app is open; nothing is saved.

## Rules and internals

- `sand.js` (pure): the falling sand of the Zandtest (a `Uint8Array` grid of about 38,400 square cells, bottom row up,
  the scan direction swapped every step), palette entries 1-8 the pots and 9 up the spoon's mixes (`entryFor`, at most
  `MAX_ENTRIES`, then the nearest), `stir`, `mixDrops`, `setBottle` (walls `WALL` round the inside, `bottleHalf` per
  shape), `calm` (the bottom row runs out a third of a row a step; a bottle from its lowest grains), `fill` (tests and
  the speed measurement), `patternAt` (fixed to the cell, so falling grains do not flicker).
- `tray.js` (pure): heights `h`, water `w` and wetness `wet` per cell (about 16,000 cells); `dig` (taken sand goes to a
  ring round the brush, weighted to the sides of the stroke), `rake`, `castle`, `pourWater`, `step` (slopes steeper than
  `DRY_SLOPE`, or `WET_SLOPE` where wet, slide a quarter of the excess; water moves a quarter of the surface difference
  per neighbour pair; soaking and slow drying), `calm` (Weer rustig: a wave `WAVE` columns wide runs from left to right in 90 steps and leaves the tray flat, the
  water and the castles it passes gone; only its band changes in a step), `castles` (the pictures' places, `knock`). Digging, sliding and smoothing never
  make or lose sand (tested); water is never made.
- `sand-draw.js` (pure): the side view one cell, one pixel (CSS scales it up, `pixelated`), only the changed rows
  (`takeDirty`): a flat paper background, two grain shades, the pattern marks, and a settled grain with nothing above
  it drawn `SURFACE_MIX` (0.3) towards ink (the heap's surface line; a falling stream stays light). The tray at 2 or 3 pixels
  per cell (`traySc`): the height and water softened by a 3 x 3 tent, then per pixel interpolated between its four
  cells and put in its flat band, so a band's edge is a smooth line at the pixel's size; a cell whose 3 x 3 is all one
  band, dry and all wet or all dry takes its colour without that work (most of the tray). Only the `TILE` x `TILE`
  cell tiles whose look changed are drawn again (`markTiles`, `takeTiles`; a cell's look is its water tone, wet or
  dry, and band, `t.look`).
- `scenes.js`: the models of the Vijver, Lichtjes and Kleurenwind (`pondTouch`, `pondStep`, `lightsStep`,
  `windStart`/`windMove`/`windStep`, pure) and their drawing (Canvas 2D; the still parts on a canvas of their own,
  drawn once per size; the rings and the ribbons on a softer canvas; the pads, fish and their marks, the leaves and
  petals and the castles on a sharp top canvas (`#rt-top`) from cached sprites: CSS pixels for what moves every
  frame, device pixels (up to 2) for the castles, which are drawn only when they change). Lichtjes: three flat stacked
  discs a light (a stepped glow, no gradient), one in six coral or pink. A ribbon is one stroke with round joins
  through `ribbonPath`: a smooth quadratic curve through the midpoints, but where the finger turns back sharply (more
  than a right angle) that point is a corner, never a curve with a cusp; a cusp left a small white wedge in the turn on
  some renderers (24 Dec 2026, guarded by `tests/rusttafel.test.js`).
- `rusttafel.js`: the loop runs only while the play screen shows with no card over it and the page is visible; a still
  scene sleeps (the sand at rest, the tray still, no ribbons). Each activity gets a fresh canvas (a canvas keeps the kind
  of its first context). Nothing of a scene is kept: leaving and coming back starts it fresh.

## Speed (4x CPU slowing)

Measured with `tools/rusttafel-fps.py` (headless Chromium, `Emulation.setCPUThrottlingRate` 4, touch emulated, phone
390x844 at dpr 3 and tablet 1180x820 at dpr 2; the frame rate is the page's own count over 2 s, work per frame is the
script's time in each frame). The goal: 55 frames a second or more in every activity. See the table in the PR and in
[the plan](../plans/designs-2026-12.md#rusttafel-speed).

## Tests

- `tests/rusttafel.test.js`: falling, Schudden and Weer rustig keep or empty the sand; the bottles (inside only,
  layers); the toverlepel's mix is Verf's; the patterns; the tray (sand kept, banks, the castle stands, a dry heap
  slides, water fills a moat and soaks in, the furrow's dark and light edge); the castle pictures (one per place,
  knocked down by digging, washed away by Weer rustig, at most `MAX_CASTLES`); the pond, the lights and the ribbons
  (caps, fades, reduced motion, a quick back-and-forth swipe turns on a corner, not a cusp); the fish answering within a second (a gentle tap calls them, a fast one scatters
  them, a ring makes them flick; reduced motion: they only turn); Kleurenwind's chosen colour, the leaves and petals
  (drift, cap, fade, still with reduced motion); the calm scale's voice cap; the free part; the pictures; the strings
  in eight languages; only the two switches saved, no network.
- Smoke (`tests/smoke.py rusttafel`, the flag forced on): `rusttafel_hidden`, `rusttafel_flow` (390x844, the free
  version, real touches: the menu and its fold, Voor begeleiders behind the gate, two fingers pouring at once, a locked
  colour, Schudden, Weer rustig, the held back button, the Vijver's rings, a tap that calls the fish within
  a second and two quick taps that scatter them, a held finger, axe), `rusttafel_full` (the toverlepel, the bottles,
  Graven en bouwen by real drags with the castle picture, Lichtjes with two fingers, Kleurenwind's ribbons, a chosen
  colour, leaves and petals that fade, Enter on the back button, reduced motion) and `rusttafel_layouts` (every activity at 390x844, 320x568, 768x1024 and 1180x820).

## Art

Our own, drawn in code after the Fable mockups r0-r4 (`art.js` for the tile, the cards, the tools and the swatches;
the scenes on canvases in `sand-draw.js` and `scenes.js`). The sand colours are Verf mengen's pots. Version 2 follows
a visual direction by the Fable model (24 Dec 2026): one ink `#2e2a5a` for every outline, flat fills, one flat offset
shadow, no gradients; the castle from above (`castleSvg` in `art.js`, the same drawing as `castleSprite` in
`scenes.js`), the leaves and petals (`LEAVES`, `PETALS`), the three wind buttons (`modeSvg`) and the wind swatches
(`windSwatchSvg`).
