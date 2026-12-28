# Rusttafel (Calm Table)

Calm play where every touch answers, in `web/games/rusttafel/` (id `rusttafel`, one tile in Creatief right after
Speelplek). Built from the designs of 22 Dec 2026 ([part 3](../plans/designs-2026-12.md#3-rusttafel-calm-play-where-every-touch-answers),
mockups r0-r4), with the defaults of #513 (Mark did not answer, the defaults hold: build in the plan's order; the
Rusttafel is one tile inside Creatief; the Zandtafel keeps its lit, grainy sand), the Zandtest's falling sand
(`tools/lab/zand.*`) and Mark's ideas after it (mail of 22 Dec 2026, 13:13: "Zandtafel ook een top down variant? En
kasteel met water of zo."). The magic sand of his mail of 11 Dec 2026 ("Een magic sand game. geef zand een kleur, drop
het meng het.") is its Strooien. Behind the release flag `rusttafel`: `'test'` (acceptance only) from 23 Dec 2026, `true` (live) since 26 Dec 2026 with version 5 (Mark's mail of 25 Dec 2026, 23:37: "Dat verwerken als het kan en mag live.").
Concepts only: no projection-table product's name or look; our own names, art and models.

**Version 2 (24 Dec 2026)**, from Mark's mail of 24 Dec 2026 after trying it on acceptance: "Rusttafel: Heeft
potentie, maar mogelijk moet dit los worden voor NAH en gehandicapten. Denk sowieso een goede. Voor bazibo:
Zandkasteel is niet scherp. en valt buiten de bazibo stijl. Vijver reageren de vissen niet, wat ik wel verwacht. Zand
strooien ook niet helemaal in de stijl, wel leuk. Winden ok, maar kleurtjes kiezen, iets van blaadjes of zo." The look
of all five was redone in Bazibo's flat cut-paper style (direction and a polish pass by the Fable model): a crisp
castle picture over flat sand bands, flat strooi-sand with a surface line, fish that answer a touch within a second,
and colours and leaves or petals in Kleurenwind. A separate calm app for people with NAH is a note for Mark only, not
built.

**Version 3 (24 Dec 2026)**, from Mark's mail of 24 Dec 2026, 18:57, on version 2: "leuker, maar de stijl is nog niet
bazibo? Zandharkje werkte niet goed. Voor rusttafel wel leuk, voor bazibo meer in de bazibo stijl, anders raar." (The
calm adult version for NAH and care is the separate app Luwte; this one must look like the rest of Bazibo.) The play
screen now has the shared header (back, the scene's name, Weer rustig), the scene as a rounded card on the paper and
the tools as the shared white rounded buttons with the group's chosen look, as Mijn tuintje and Disco. Every scene has a
Bazibo friend (Bol at the window, Blokje with a spade, Punt on the bank, Bol asleep under the moon), Mijn tuintje's
pond and night colours, smooth outlined sand instead of pixel grains, and a rake that leaves four even grooves at any
speed (version 2 dug a little per call, so a normal stroke left nothing to see). Direction, and the pond, lights and
wind scenes, by the Fable model; reviewed side by side with six other games by agy and a Claude reviewer. The two sand
activities are now called **Strooien** and **Zandbak**.

**Version 4 (25 Dec 2026)**, from Mark's mail of 25 Dec 2026, 10:30, on version 3: "Rusttafel mag gewoon de terug toets
hebben en niet indrukken. Verder is enkel het zandkasteeltje in het zand niet ok. Lijkt alsof het kasteeltje gilt of
zo. Die iets meer anders of beter enkel een torentje of andere figuurtjes en een schepje en dan is alles helemaal
geweldig!" The back button is now every game's back button (one tap), and the castle with a face is gone: the Zandbak
has four calm sand shapes to press (a tower, a sand pie, a shell, a starfish), things without a face, beside the spade,
the rake and the bucket.

**Version 5 (26 Dec 2026)**, from Mark's mail of 25 Dec 2026, 23:37, on version 4: "Sprinkle fles een optie maken, maar
niet zo, want wist een bestaande tekening. Vegen is leuk. Zandkasteel een schepje moet echt een schepje zijn. Nu is het
meer een vinger. De figuurtjes zouden helemaal geweldig zijn als het echt zand lijkt. Nu is het echt een getekend iets.
Sterren tof als Bol lacht of zo als je over haar heen beweegt. In elk geval iets van visuele feedback. Dat verwerken als
het kan en mag live." The bottle stays a choice but never wipes a sand picture any more: the open tray and each bottle
keep their own sand. The spade is a real spade: a tap digs a hole the blade's shape and throws its sand in a heap beside
it, a toy spade over the finger goes in and throws. The four sand shapes are moulded sand (grain, soft light and shade,
crumbly edges, the tray's colours) instead of drawn stickers. Every scene's friend laughs when a finger passes over it
(Bol at the window, Blokje waves, Punt on the bank, Bol asleep under the stars wakes for a moment), with three little
stars; a sand shape wiggles. The rake ("vegen") is as it was.

For children from 3, and for adults and children who play best with cause and effect (the day care that asked for
Voorlezen). No text is needed to play; the names are for the grown-up and for screen readers.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Calming down: every touch answers softly: sand, a pond, little lights.
- **Secondary:** Sensory exploration: touch, colour and soft sound.
- **EF:** not trained (calm): a rest game on purpose: no task, nothing to win or remember.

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
- **The back button** is the shared one (`common.back`): one tap leaves to the Rusttafel's menu, as in every game
  (version 3 had to be held; Mark, 25 Dec 2026: "mag gewoon de terug toets hebben en niet indrukken"). It answers on its
  finger's pointerup like the tools, so a tap while another finger is still in the sand leaves too, and the click that
  follows is eaten so it never presses the menu's back under the finger; Enter, Space or a screen reader's double tap
  leave the same way, and so does the device's back button.
- **Voor begeleiders** (the menu, a padlock, behind `askParent`): "Geluid: aan / uit" and "Zachter licht: aan / uit"
  (a dim layer over the play screen for someone sensitive to light), each saying aan or uit. Those two are all that is
  saved (`games.rusttafel.sound`, `.soft`; they travel with Voortgang overzetten).
- **Reduced motion**: nothing travels. A ring appears and fades where it is, the fish stay where they are, the lights
  only glow round a finger, the tray does not wiggle; the sand still falls and a ribbon still follows the finger (that
  is the child's own motion).
- **The friend answers** (Mark, 25 Dec 2026: "Sterren tof als Bol lacht of zo als je over haar heen beweegt. In elk geval
  iets van visuele feedback."): every scene but Kleurenwind has a Bazibo friend, a picture of its own over the scene
  (`scenes.js friendPlace`): Bol peeking in at Strooien's window (seen through the glass), Blokje in the Zandbak's corner,
  Punt on the pond's bank, Bol asleep on the lawn under the stars. A finger (or a mouse) passing over it: it laughs for
  1.5 s (eyes shut with joy, an open kind smile with a tongue, its hands up: Blokje waves, Bol asleep is awake for a
  moment), bobs gently round its foot (two slow bobs), three little yellow stars twinkle up round its head, one soft note. Then it rests
  and laughs again only after a pause. A finger on the friend greets it and does nothing else there: no sand poured over
  Bol at the window, no tool on Blokje (the tool starts where the finger leaves it); in Lichtjes the lights gather round
  Bol's head as a halo, its face kept clear. With reduced motion only its face changes and the stars fade where they are.
- **Colour is never the only cue**: each sand colour has its own pattern in the grains and on its button (plain, dots,
  stripes across, stripes down, diagonal, checks, rings, crosses; a mix is speckled); each Kleurenwind colour has its
  own pattern in its ribbon.

## The activities

- **Strooien** (free with four colours): the Zandtest's falling sand, seen from the side, in a sand box with a back wall
  (a window with Bol looking in, a shelf), standing on a wooden plank. A finger pours
  sand of the chosen colour (any number of fingers at once); grains fall and slide into heaps. Eight colours, Verf
  mengen's pots (geel, rood, blauw, wit free; oranje, groen, paars, zwart in the full version). **Schudden** lifts loose
  grains a little and sideways over 24 frames, so peaks slump (a small wiggle of the tray). The **toverlepel** (full
  version): the grains under it are stirred into one colour, mixed as Verf mengen mixes paint (subtractive, `mix`,
  never an RGB average), with Verf's name in a small bubble and the live line ("Gemengd: groen"). The **flesjes** (full
  version): one button goes through a tall bottle, a round flask, a jar and back to the open tray; in a bottle the sand
  runs in through its neck wherever the finger is (a funnel), so it fills in layers; the glass is one smooth ink line.
  The button never wipes anything (Mark, 25 Dec 2026: "niet zo, want wist een bestaande tekening"): the open tray and
  each bottle keep their own sand, so the sand picture in the tray waits exactly as it was while a bottle stands there
  and comes back when the tray does, and a bottle filled before comes back filled. Only Weer rustig empties (what it
  emptied stays empty); a turned or resized screen scales every one of them (`resize`), never wipes. Pouring only fills empty places, never a grain that is there.
- **Zandbak** (full version; v2 "Graven en bouwen"), Mark's top-down tray: a height field seen from above, drawn as
  four flat bands (a ridge, flat sand, a furrow and the deep, darker second sand) with a contour line where a furrow
  meets flat sand, no grain; Blokje with a toy spade stands in a corner. **Graven** is a real spade (Mark, 25 Dec 2026: "een schepje moet echt een
  schepje zijn. Nu is het meer een vinger"): a tap is one scoop (it waits for the way the finger goes: the first move, a short hold or the lift, so its heap never
  lands in its own trench), a hole the shape of the blade (a shield, square at the handle's end and narrowing to a
  rounded point ahead, steep damp walls, down into the darker deep sand at its middle; scooped again it goes deeper, down to the floor) with all its
  sand thrown right against its edge as four lumps of a heap (to the right; near the edge to the left). The
  spade's holes and heaps are drawn as moulded sand like the shapes, not as bands with a contour: one colour along the
  height, lit from the upper left by the slope (smooth across cells), with fine grain (`dug` in tray.js, the `DUG` table in
  sand-draw.js); the rake's grooves and the old furrows keep their look. A finger that goes on scoops again every blade's width (give or take a quarter) along its way, so the holes run into a trench with the
  heaps along one side. A toy spade (the tool's picture) stands over the finger: each scoop it goes in, levers and throws
  towards the heap (quicker than the calm fades: it is the finger's own motion, as a ribbon follows it), and it fades
  slowly when the finger lifts (with reduced motion it only stands there). Each scoop a soft
  "shhh". The whole tray has a fine, still grain (a layer of sparse specks drawn once per size), so the shapes and the
  holes stand in the same sand. **Harken**: four even, parallel grooves with ridges between
  them, the same at any speed, slow or fast, straight, diagonal or curved, on every screen (tested by real touch at
  320x568, 390x844, 768x1024 and 1180x820); Weer rustig smooths them away. **The sand shapes** (a row of their own
  under the tools): **Torentje** (one tower of wet sand, three merlons and a pennant in one of six colours), **Zandtaartje**
  (a sand pie out of the bucket), **Schelp** (a pink scallop shell) and **Zeester** (an orange starfish). A tap presses the
  chosen shape: the tower and the sand pie on a small heap of wet sand under their foot (water runs round it), the shell
  and the starfish lying on the sand, each standing upright (it grows in, and fades when the spade or a tine of the
  rake goes through its middle or Weer rustig's wave passes it); pressed on another shape it takes its place, at most 12.
  On the sand they are **moulded sand**, not drawn pictures (Mark, 25 Dec 2026: "De figuurtjes zouden helemaal geweldig
  zijn als het echt zand lijkt"): the shape's silhouette with a crumbly edge and a few crumbs at its foot, lit from the
  upper left as a form (the tower and the pie round like a cylinder, the shell and the starfish domed), the mould's
  rings and ribs pressed in, the starfish's dots as little bumps, fine grain and a soft mottling, in wet sand's colours,
  a soft darker rim where the sand turns away instead of an ink line, a soft shadow; only the tower's pennant is a thing
  with ink round it. Made once per kind and size at the device's pixels (`shapes.js sandSprite`, made ahead while nothing
  happens) and stamped. A finger passing over a shape makes it wiggle a little round its foot (one and a half slow swings in a second; not with
  reduced motion).
  The tool buttons keep the drawn pictures (`shapeSvg`). Things have no face (no eyes, cheeks or mouth; faces are for the
  friends). **Water**: a finger pours
  from a little bucket; the water runs downhill over the sand and fills the low places, so a dug moat fills and a
  furrow becomes a stream; it soaks slowly into the sand, which darkens. Water is three flat pond blues. Wet sand holds
  a steeper slope (a tower's heap stands), dry sand slides flatter.
- **Vijver** (free): a pond from above with lily pads, stones and seven round fish, flat with ink outlines. A touch
  makes rings that spread and cross (at most 10 at once), each a soft note by where on the pond; a ring rocks the
  flowers on the lily pads and the frog it passes. **The fish answer at once** (Mark: "Vijver reageren de vissen niet, wat ik wel verwacht"): a gentle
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
  shape; the grid of the tray and of each bottle kept in `kept`, so switching never loses sand), `calm` (the bottom row runs out a third of a row a step; a bottle from its lowest grains), `fill` (tests and
  the speed measurement), `patternOf` (a pot's pattern, or the speckle of a mix).
- `tray.js` (pure): heights `h`, water `w` and wetness `wet` per cell (about 24,000 cells, `TRAY_CELLS`); `dig` (taken sand goes to a
  ring round the brush, weighted to the sides of the stroke; the old finger furrow, kept for the tests and the moat),
  `scoop` (the spade: a rounded oblong hole along the blade, `SCOOP_R`, `SCOOP_DEPTH`, damp `SCOOP_DAMP`; its sand to
  one side as lumps and crumbs by `mound`, placed by the count of scoops, never by a clock or a random; knocks a shape
  down), `rake` (`RAKE_TINES` grooves `gap` cells apart across the
  stroke, each pressed to `RAKE_DEPTH` under flat sand and never deeper, so a point raked once or ten times, slowly or
  fast, looks the same; the sand goes on the ridges beside it; raked sand holds a steeper step, `RAKE_HOLD`; rusttafel.js
  smooths the finger's direction and turns the rake gradually, so a curve has no gaps), `shape` (one of `SHAPES`), `pourWater`, `step` (slopes steeper than
  `DRY_SLOPE`, or `WET_SLOPE` where wet, slide a quarter of the excess; water moves a quarter of the surface difference
  per neighbour pair; soaking and slow drying), `calm` (Weer rustig: a wave `WAVE` columns wide runs from left to right in 90 steps and leaves the tray flat, the
  water and the shapes it passes gone; only its band changes in a step), `shapes` (the pictures' places and kinds, `knock`). Digging, sliding and smoothing never
  make or lose sand (tested); water is never made.
- `sand-draw.js` (pure): the side view (`smoothLook`, `drawSand`) at 3 pixels per cell: a pixel is sand where the
  settled sand of its four cells (bilinear) is half or more, so a heap's steps become smooth slopes, its colour the one
  with the most weight there; flat colours with each colour's pattern at about 12 CSS px, fixed to the canvas (`markAt`);
  an ink line of about 2.5 CSS px round the heap's outside (the settled sand grown by a cell, taken at the threshold
  `lam`), never between colours; a cell that changed in the last `LOOSE` frames holds a loose grain, a small round grain
  outside the heap; open air is clear (the back wall shows), a bottle's inside lightly tinted. Only the cells round a
  change are drawn again. The tray (`drawTray`) at 3 or 4 pixels per cell (`traySc`): the height and water softened a
  little, interpolated per pixel and put in its flat band (ridge, flat, furrow, deep; wet sand darker; water in three
  pond blues), with a contour line about 2 CSS px wide where a furrow meets flat sand (and a lighter one round a ridge),
  so grooves and channels read as drawn shapes. Only the `TILE` x `TILE` cell tiles whose look changed are drawn again,
  one span of tiles per column of them (one `putImageData` a column).
- `shapes.js`: the four sand shapes without a face standing on their heaps: one drawing each, as moulded sand on the
  canvas (`sandSprite`: the silhouette broken by noise at its edge, a height field (a cylinder row by row, or a dome,
  minus the mould's grooves, plus bumps) lit from the upper left onto a five-step ramp of wet sand, grain from a fixed
  table of random values, a radial shadow; no filters, so every engine draws the same) and as pictures (`shapeSvg`: the
  tools, the menu card, the tile).
- `scenes.js` and `scene-art.js` (its path data and colours): the models of the Vijver, Lichtjes and Kleurenwind
  (`pondTouch`, `pondStep`, `lightsStep`, `windStart`/`windMove`/`windStep`, pure) and their drawing (Canvas 2D and
  Path2D; the still parts, with the friends, on a canvas of their own at device pixels, drawn once per size; what moves
  from cached sprites). The fish called by a tap each take a place on a ring round it and keep a little apart. Lichtjes:
  `LIGHTS` flat lights, one halo and a rimmed core each, in three hues. Kleurenwind: opaque paper strips with an edge
  and bold marks in their own colour, multiplied where they cross; at most `MAX_BITS` leaves or petals. Strooien's back
  wall (`drawSandBackdrop`) is drawn here too. The friends are not in the still pictures: `friendPlace` says where each
  scene's friend is and `friendSprite` draws it (calm, or laughing: `friendArt(kind, 'blij')`, the same box);
  rusttafel.js shows it as a small canvas of its own over the scene and animates its laugh with the Web Animations API
  (no frame loop). A ribbon is one stroke with round joins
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
  layers); the toverlepel's mix is Verf's; the patterns; the tray (sand kept, banks, a tower stands, a dry heap
  slides, water fills a moat and soaks in, the furrow's dark and light edge); the shape pictures (one per place,
  knocked down by digging and by the rake, washed away by Weer rustig, at most `MAX_SHAPES`; no face on a shape); the
  spade's scoop (a deep hole, its heap beside it and not round it, none made or lost, holding its shape, deeper again,
  thrown to the other side at the edge, across the blade, knocking a shape down); the bottle never wiping (the tray and
  each bottle come back grain for grain, Weer rustig's emptying kept, pouring never overwrites); every friend inside its
  scene, laughing in the same box; the pond, the lights and the ribbons
  (caps, fades, reduced motion, a quick back-and-forth swipe turns on a corner, not a cusp); the fish answering within a second (a gentle tap calls them, a fast one scatters
  them, a ring makes them flick; reduced motion: they only turn); Kleurenwind's chosen colour, the leaves and petals
  (drift, cap, fade, still with reduced motion); the calm scale's voice cap; the free part; the pictures; the strings
  in eight languages; only the two switches saved, no network.
- Smoke (`tests/smoke.py rusttafel`, the flag forced on): `rusttafel_hidden`, `rusttafel_flow` (390x844, the free
  version, real touches: the menu and its fold, Voor begeleiders behind the gate, two fingers pouring at once, a locked
  colour, Schudden, Weer rustig, one tap on back (also with a finger in the sand), the Vijver's rings, a tap that calls the fish within
  a second and two quick taps that scatter them, a held finger, axe), `rusttafel_full` (the toverlepel, the bottles,
  Graven en bouwen by real drags with the four sand shapes and the rake knocking two down, Lichtjes with two fingers, Kleurenwind's ribbons, a chosen
  colour, leaves and petals that fade, Enter on the back button, reduced motion) and `rusttafel_layouts` (every activity at 390x844, 320x568, 768x1024 and 1180x820).

## Art

Our own, drawn in code. Version 3 follows the Fable model's direction of 24 Dec 2026 (one ink `#28245c` on things you
touch, flat pastel backdrops without outlines, one white shine per object, one flat shadow, Bazibo's friends Blokje,
Bol and Punt with their own darker edge, ink eyes with a glint and pink cheeks, as in Disco; Mijn tuintje's pond and
night colours). `art.js`: the tile, the menu's pictures (loose cut-paper objects, no frames), the tools (spade, rake,
bucket, the sand shapes, spoon, sand box, bottle) and the swatches; `shapes.js` the sand shapes; `scene-art.js` and
`scenes.js` the pond, lights, wind, the back wall and the friends; `sand-draw.js` the sand. The sand colours are Verf
mengen's pots; Tuintje's frog is redrawn from our own garden art.
