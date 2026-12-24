# Rusttafel (Calm Table)

Calm play where every touch answers, in `web/games/rusttafel/` (id `rusttafel`, one tile in Creatief right after
Speelplek). Built from the designs of 22 Dec 2026 ([part 3](../plans/designs-2026-12.md#3-rusttafel-calm-play-where-every-touch-answers),
mockups r0-r4), with the defaults of #513 (Mark did not answer, the defaults hold: build in the plan's order; the
Rusttafel is one tile inside Creatief; the Zandtafel keeps its lit, grainy sand), the Zandtest's falling sand
(`tools/lab/zand.*`) and Mark's ideas after it (mail of 22 Dec 2026, 13:13: "Zandtafel ook een top down variant? En
kasteel met water of zo."). The magic sand of his mail of 11 Dec 2026 ("Een magic sand game. geef zand een kleur, drop
het meng het.") is its Strooien. Behind the release flag `rusttafel`: `'test'` (acceptance only) since 23 Dec 2026.
Concepts only: no projection-table product's name or look; our own names, art and models.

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
- **Zandtafel: graven en bouwen** (full version), Mark's top-down tray: a height field seen from above, lit from the
  top left (a furrow gets a dark and a light edge), with fine grain. **Graven**: a finger digs a furrow, the sand heaped
  on its banks (sideways, not ahead of the finger); deep down a second, darker sand shows. **Harken**: four small
  furrows at once. **Kasteel**: a tap presses a round tower with battlements of wet sand. **Water**: a finger pours
  from a little bucket; the water runs downhill over the sand and fills the low places, so a dug moat fills and a
  furrow becomes a stream; it soaks slowly into the sand, which darkens. Wet sand holds a steeper slope (the castle
  stands), dry sand slides flatter.
- **Vijver** (free): a pond from above with lily pads, stones and round fish. A touch makes rings that spread and cross
  (at most 10 at once), each a soft note by where on the pond; a ring rocks the lily pads it passes; the fish drift
  slowly towards the nearest finger and, close by, turn away again for a while.
- **Lichtjes** (full version): a friendly evening sky. Hold a finger still and warm lights gather round it on a calm
  spiral (each light to its nearest finger, so two fingers share them); lift it and they drift apart slowly while a
  soft chord sounds.
- **Kleurenwind** (full version): a swipe leaves a broad ribbon that fades three seconds after the finger lifts (at most
  ten at once: older ones fade sooner, never cut off). Each swipe takes the next of six light colours, each with its own
  note and pattern. Where ribbons cross they multiply, like pigment (light is taken away: yellow and blue make green;
  never an RGB average).

## Rules and internals

- `sand.js` (pure): the falling sand of the Zandtest (a `Uint8Array` grid of about 38,400 square cells, bottom row up,
  the scan direction swapped every step), palette entries 1-8 the pots and 9 up the spoon's mixes (`entryFor`, at most
  `MAX_ENTRIES`, then the nearest), `stir`, `mixDrops`, `setBottle` (walls `WALL` round the inside, `bottleHalf` per
  shape), `calm` (the bottom row runs out a third of a row a step; a bottle from its lowest grains), `fill` (tests and
  the speed measurement), `patternAt` (fixed to the cell, so falling grains do not flicker).
- `tray.js` (pure): heights `h`, water `w` and wetness `wet` per cell (about 16,000 cells); `dig` (taken sand goes to a
  ring round the brush, weighted to the sides of the stroke), `rake`, `castle`, `pourWater`, `step` (slopes steeper than
  `DRY_SLOPE`, or `WET_SLOPE` where wet, slide a quarter of the excess; water moves a quarter of the surface difference
  per neighbour pair; soaking and slow drying), `calm` (90 steps towards flat). Digging, sliding and smoothing never
  make or lose sand (tested); water is never made.
- `sand-draw.js` (pure): both drawn into pixels at the grid's size (one cell, one pixel; CSS scales the canvas, the
  side view `pixelated`, the tray smooth), only the changed rows of the side view (`takeDirty`); a still grain layer
  over both is drawn once per size.
- `scenes.js`: the models of the Vijver, Lichtjes and Kleurenwind (`pondStep`, `lightsStep`, `windStep`, pure) and their
  drawing (Canvas 2D; the still parts on a canvas of their own, drawn once per size; Kleurenwind at half the CSS
  pixels, smoothed up). A ribbon is one stroke with round joins through `ribbonPath`: a smooth quadratic curve through
  the midpoints, but where the finger turns back sharply (more than a right angle) that point is a corner, never a
  curve with a cusp; a cusp left a small white wedge in the turn on some renderers (24 Dec 2026, guarded by
  `tests/rusttafel.test.js`).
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
  slides, water fills a moat and soaks in, the lighting); the pond, the lights and the ribbons (caps, fades, reduced
  motion, a quick back-and-forth swipe turns on a corner, not a cusp); the calm scale's voice cap; the free part; the pictures; the strings in eight languages; only the two
  switches saved, no network.
- Smoke (`tests/smoke.py rusttafel`, the flag forced on): `rusttafel_hidden`, `rusttafel_flow` (390x844, the free
  version, real touches: the menu and its fold, Voor begeleiders behind the gate, two fingers pouring at once, a locked
  colour, Schudden, Weer rustig, the held back button, the Vijver's rings and fish, axe), `rusttafel_full` (the
  toverlepel, the bottles, Graven en bouwen by real drags, Lichtjes with two fingers, Kleurenwind, Enter on the back
  button, reduced motion) and `rusttafel_layouts` (every activity at 390x844, 320x568, 768x1024 and 1180x820).

## Art

Our own, drawn in code after the Fable mockups r0-r4 (`art.js` for the tile, the cards, the tools and the swatches;
the scenes on canvases in `sand-draw.js` and `scenes.js`). The sand colours are Verf mengen's pots.
