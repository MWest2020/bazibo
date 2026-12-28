# Kleurplaten

Colouring pages in `web/games/kleuren/`: pick a colour, tap a part, and it is coloured. Everything
is drawn in code as SVG, one closed path per part ("region"), so colouring is just a fill and no
flood fill is needed. Parts are layered (later ones on top), so no shape is cut out of another.

- **Pictures** (`pictures.js`, ages 3-6): 13 friendly pictures from a sun (9 parts) to a gazebo
  (15 parts); eyes and smiles are details on top that taps ignore. The first 6 are free. Ten more
  behind `'kleuren-meer'`, and a colourable background behind `'kleuren-achtergrond'`, both live
  since 11 Dec 2026 ([below](#achtergrond-en-meer-kleurplaten)).
- **Mandalas** (`mandala.js`, ages 7-10): made from a seed (the same seed always gives the same
  mandala), 6- to 12-fold, rings of petals, drops, scallops, dots and chequered bands around a
  centre. Every shape knows its group (its copies around the circle), and the mirror button colours
  the whole group at once (on by default for 7-8). Three fixed mandalas are free; the full version
  makes endless new ones ("New (7+)", "New (9+)").
- **Saving:** every page is saved while it is coloured (`saveArt` in `storage.js`: colour per
  region, when it last changed, and whether it is done). "Mijn kleurplaten" lists them, newest
  first. Pictures and the free mandalas are always kept; of the generated mandalas the newest 30.
  A page cleared to blank is kept as a small "gone" marker, so after a failed read the merge
  carries the clear over; otherwise the newer version wins per region and the other regions are
  kept. A new mandala counts as "done" once, however often it is finished.
- Tools: undo, start over (with a question first; undo brings the colours back), mirror
  (mandalas), zoom (opens on the middle), and done (only once something is coloured: a little
  sparkle and a chime, then the page is in "my pictures"). A page without colour is never saved.
- **Big enough to tap:** after a mandala is built, `raster.js` fills it into a grid (no canvas, so
  it runs in node too) and `prune()` takes out whole symmetry groups that would show less than the
  tier's minimum (a shape that is small itself, or the shapes covering a background left as a
  sliver). `npm test` checks over 200 seeds per tier that every part shows at least 12×12 px:
  7-8 at phone size, 9-10 zoomed in 2.2×.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Creativity: colouring pictures and mandalas.
- **Secondary:** Fine motor control: tapping regions to colour.
- **EF:** not trained (creative): free colouring, nothing to hold or hold back.

## Achtergrond en meer kleurplaten

A parent's mail Mark forwarded on 11 Dec 2026: "Super leuke app, dochter heeft er net voor het eerst dus
heel fijn mee gespeeld. Ze vond het alleen jammer dat de achtergronden bij de kleurplaten niet
meegekleurd konden worden. Die blijft wit." Mark: "Kunnen we die achtergronden ook inkleuren?" and "En
misschien al wat meer kleurplaten nu doen?"

**Why the background stayed white:** a page is only its regions (`pageSvg` draws one path per
region); the white around and behind the drawing, and every gap between its parts (between the
sun's rays, under the elephant, the corners of a mandala), was the page's own white CSS background,
not a path, so a tap there hit nothing.

**Live:** both flags `true` since Mark's "ja, meenemen - mooi om te tonen: we listen." (mail of 11 Dec 2026, to
"Zullen ze vannacht om 23:07 mee live gaan, met 4 van de 10 nieuwe gratis?"), so four of the ten new pictures
are free, 13 of the 26 pages (#345). A kill (promote.yml) writes `false` over either; then the pages are
exactly as before.

**Release flag `'kleuren-achtergrond'`** (`'test'` before, acceptance site and previews only). On, `pageFor`
(`pages.js`) puts one extra region first, under everything: `bg`, a closed rectangle over the whole
viewBox (`bgRegion`), drawn with `stroke="none"` (`line: false`), so a blank page looks exactly as
before and the line art stays on top. Every white spot of a page is then either one of its own parts
or the background; the gaps between parts are part of the background (one tap colours them all,
like a sky behind the drawing), so no gap is left uncolourable (`tests/kleuren-meer.test.js` rasters
every page: every cell is some part, the background shows exactly where the page was white, and
every own part shows as much as before). A tap on the background colours only the background, also
with a mandala's mirror on (`targets`). It is saved as the part `bg` like any other (`saveArt`,
the merge per part, Voortgang overzetten's `cleanArt`); undo, start over and Done treat it like any
part. Old saves have no `bg`: the background opens white. Off: no background part, the pages, the
SVG and the saves exactly as before; a `bg` colour already in a save (from the acceptance site) is
then not drawn but stays in the save. The home tile (`tile.js`) and Letters' pictures draw the
picture's own regions only, so they never change. `raster.js` now also reads elliptical arcs
(pictures' `E`); circular arcs (every mandala) give exactly the same numbers as before, so every
mandala stays byte for byte the same.

**Release flag `'kleuren-meer'`** (`'test'` before): ten more pictures in `pictures-meer.js`, after the
thirteen, from few parts to more: luchtballon / hot-air balloon / Heißluftballon (9 parts), planeet
(9, a tie-in with Planeten), walvis / whale (10), sneeuwpop / snowman (11), tractor (11, farm and
vehicles), verjaardagstaart / birthday cake (12), kasteel / castle (12), dinosaurus (14, a friendly
long neck, no teeth), uil / owl (14), koe / cow (16, with Kwartet's farm set). Our own drawings in
the house style (the same 200-unit canvas, 3-unit ink line, eyes and smiles as details on top),
nothing taken from another product. **Free:** the first four of them (`FREE_MORE`: balloon, planet,
whale, snowman, the simplest), the other six in the full version, as the first six of the thirteen
are free: 13 of the 26 pages free with the flag on (the offer says so), 9 of 16 off. The thirteen
keep their place and their free or locked state; saves are keyed by id (`p:ballon`...), so nothing
moves. Off: the thirteen as before and no way in to a new one (a saved new page is not listed).
Every part of a new picture shows at least 12×12 px on a phone (the mandalas' rule).

A page counts as coloured (Done, "done", Mijn kleurplaten) only with a colour on a part it draws other
than the background: a page with only its background is not done, and a new mandala finished that way
is not counted; with the flag off a background colour in a save is not drawn, not listed and kept.
Thumbnails leave a blank background out, so they look as before (also in the dark look). Start over
clears only what the page draws.

Gone live (the "live" PR, 11 Dec 2026): `meta.free` is 13 (6 + 4 pictures and 3 mandalas; it stays 13 after a
kill, when the offer, counted by `freePictureCount`, says 9 of 16); the offer needed no change, it counts
(`kleur.lockedLead`: "13 kleurplaten en mandala's zijn gratis ... alle 26"). The store texts
(`store/listing-nl.md`, `-en`, `-de` and `forms.md`) name 23 pictures, in `store/` only: they reach Google Play
with the store version of 13 Dec 2026, not before.

Tests: `tests/kleuren-meer.test.js` (both flags off = before, the background on every page and
every generated mandala, the pixels, the new pictures' parts and strings, saves and transfer); smoke
parts `kleuren-achtergrond` (off: a tap beside the sun does nothing; on at 360x640 by real touch:
the background light blue in the corner and between the rays by its screen pixel, the outline still
on top, undo, Done, the thumbnail, kept after a reload, a mandala with the mirror, an old save, axe,
and a 1920x1080 classroom display) and `kleuren-meer` (off, forced with `KLEUR_OFF` as after a kill: 13 pictures and 9 of 16;
as shipped without `?test`: 23 or 13 pictures and the background part as release.js says; on at 360x640:
23 pictures, the four new free ones open, the six others in the fold with only OK and 13 of 26, the
snowman coloured by a real tap, axe on the list and the page; every new picture on a 1920x1080
display in the full version).

## Van een foto

A colouring page from a photo (Mark's assignment of 4 December 2026, "Foto → kleurplaat / puzzel"):
a grown-up passes the parental gate, the child takes a photo of a cuddly toy, a house, a car or a
person, and Bazibo turns it into a very simple colouring page with thick lines and big parts. The
child colours it on the screen, prints it on A4, prints it as a puzzle of 6, 12 or 24 pieces with
dashed cut lines and "Knippen samen met een volwassene.", or copies or downloads it (PNG or SVG). It
is part of the full version (the card is locked otherwise) and sits in the Kleurplaten list under
"Van een foto". Code: `foto.js` (camera, screen, print and files), `foto-lijnen.js` (the pipeline,
pure), `foto-puzzel.js` (the puzzle layer, pure); tests in `tests/foto.test.js` and the smoke parts
`tests/smoke.py kfoto`.

**Release flag:** `'kleuren-foto': 'test'` in `web/js/release.js`: on on the acceptance site
https://bazibo-accept.pages.dev and the PR previews (test builds, everything unlocked), off for
players (no section, no screen, the privacy pages' paragraph hidden) on bazibo.nl and in the apps,
until Mark checks it on acceptance and says "live" (then `true`, #234).

### The pipeline

1. **Camera:** a live stream (`getUserMedia`, the back camera, no sound), never a file: nothing
   lands on disk or in the gallery, and a video frame has no EXIF or location. The camera opens only
   after the gate, is off whenever the app goes to the background, and goes off the moment the
   photo is taken.
2. **One frame** is drawn into a canvas of at most 800 px on the long side that is never in the
   page; the camera is stopped, the pixels are read once, the canvas is cleared and set to 0 x 0.
3. **Averaged down** to a tiny grid (48, 64 or 80 cells on the long side, per detail level) in Lab
   colour, then a soft blur. This is the strong blur: a face a fifth of the picture wide becomes
   about 12 cells, an eye one or two.
4. **k-means** (3, 4 or 5 colours, a fixed seed, so a photo always gives the same page).
5. **A 5x5 majority filter, twice:** lines thinner than about 3 cells go (eyebrows, lips, hair
   strands, glasses).
6. **Dissolving and merging parts:** every part away from the picture's edge under 10, 7 or 5 % of
   the picture (eyes, a mouth, glasses, a highlight in hair, also a window in a wall) is dissolved
   into the parts around it, each cell to the nearest, whatever surrounds it (one face, or a lit and
   a shaded half of a face, or skin and hair), so it leaves no bump; two parts of one colour that it
   kept apart become one. Then every part under the level's minimum (6 %, 4 % or 2.5 % of the
   picture), every bigger part lying (almost) inside one other part that is small next to it (under
   35/30/25 % of it), and the smallest until at most 7, 10 or 14 parts are left.
7. **The photo is wiped:** the pixels and every grid are overwritten with zeros and dropped. Only
   then is the drawing made, and all three detail levels are made at once, so the slider never needs
   the photo again.
8. **Lines:** the border between two parts is traced once and shared by both (so neighbours always
   meet and every part is closed), simplified (Douglas-Peucker) and rounded off (Chaikin, three
   rounds; a border along the picture's edge stays straight), on a page of 1000 units with lines of
   10 units (about 2 mm on A4), black on white. Every part is white: no colour of the photo is used.

The slider "Hoeveel vlakken" has three steps (Weinig, Meer, Meest). The table is frozen and the
highest step is still abstract: no setting brings a face back (`tests/foto.test.js`). There is no
face detection and no model: it is not needed for the abstraction, and a bundled model would add a
licence and megabytes (open question 3 below).

**Libraries and models:** none. The pipeline is our own code (MIT, like the rest of the app); no
library, no model, no font or image is added, so `CREDITS.md` does not change. The test images are
generated (`tests/fixtures/foto/PROVENANCE.md`), test-only and never shipped.

### Privacy

- Nothing in `foto*.js` touches the network, `storage.js`, localStorage, sessionStorage,
  IndexedDB, the Cache API, a file reader, a log or a worker (`tests/foto.test.js` reads the code);
  the CSP keeps `connect-src 'self'` (one address for the web code, as before) and no external
  `img-src` or `script-src`.
- The drawings live in memory while the screen is open; leaving it (the back arrow, the Android back
  button, another screen) drops them, the print sheet too. Nothing is saved: no gallery (out of
  scope), not even the drawing.
- Only the drawing (white parts, the child's palette colours, black lines) can be printed, copied
  or downloaded; a download's object URL is revoked a second after its click.
- **The text for parents** (on the card before the gate, at most five sentences; NL and EN in
  `strings.js`, and a paragraph on the privacy pages that shows with the flag):
  "De foto blijft op dit apparaat, wordt meteen weer gewist en wordt nergens naartoe gestuurd.
  Bazibo maakt er alleen een simpele lijntekening van, zonder ogen, neus of mond. Alleen die
  tekening kun je printen of bewaren. De camera staat alleen aan tot je de foto maakt. Vraag het
  eerst als je iemand anders fotografeert."

### Acceptance, 7 December 2026

| Criterion | Result | Evidence |
| --- | --- | --- |
| 1. Network | 0 requests outside the site in the whole flow (743 requests, one host: the local copy of the acceptance site), under the real CSP | `tests/smoke.py kfoto`: `shots/kfoto.har`, `shots/kfoto-network.json`; `tools/foto-evidence.py`: 0 |
| 2. Storage | after a photo, colouring, printing and downloading: localStorage, sessionStorage and IndexedDB empty, no new keys; Cache Storage holds only the service worker's own app files | `shots/kfoto-storage.json` |
| 3. Memory | the canvas is cleared and set to 0 x 0, the camera stopped before the pixels are read, the pixels overwritten with zeros (also when making the drawing fails), every grid zeroed; every camera track `ended` and `srcObject` null after the photo, in the background and after leaving; no `ImageBitmap` or object URL is made of the photo | `tests/foto.test.js` (captureFrame with a stand-in canvas), the smoke part, code review |
| 4. Recognisability | 11 generated images, 6 with people (7 people): at the highest level no eyes, nose, mouth or hair texture in any; faces drawn in code (head-and-shoulders and selfie size, also lit from one side, with dark glasses joined to the hair and a big laugh): no eye, brow, nose, glasses or mouth part, at every level | `tests/foto.test.js`; before/after in `docs/design/shots/foto/` and `tools/foto-evidence.py` |
| 5. Flood fill | on the printed lines (10 units thick), a 4-connected bucket from the middle of every part stays in that part: 2 portraits and 12 scenes, every level | `tests/foto.test.js`; a tap colours a part by real touch in the smoke part |
| 6. Print | A4 portrait and landscape (a named page where the browser knows it), the puzzle of 6, 12 and 24 with the cut line text, one page each; Chromium (print media and its own PDF, A4) and WebKit (print media at A4 size) | `shots/kfoto-print-*.pdf`, `shots/foto-print-{chromium,webkit}-*.png`, `docs/design/shots/foto/print-*.jpg` |
| 7. Performance | from the frame to all three drawings: 78 ms on the dev host, 155 ms and 223 ms with Chromium's CPU throttled 4x and 6x (the whole camera path in the smoke part); the pipeline alone (three levels) per image 40-89 ms, 158-263 ms at 4x, 231-276 ms at 6x | `shots/kfoto-timing.json`, `shots/foto-evidence.json` |

The `shots/` files are written by the smoke test and the tool on every run (not committed); copies
of the run of 7 December 2026 (the network, storage and timing summaries, the before/after and print
pictures) are in `docs/design/shots/foto/`.

Not measured: a real mid-range Android phone (none on the test host). CPU throttling slows
JavaScript but not the camera, the GPU or memory, so the 4x and 6x numbers are a stand-in; with
roughly ten times room under the 3 seconds, a phone should be fine, but Mark's own phone on the
preview is the real check. Safari's real print dialog was not run either (WebKit's print media is
not Safari's print preview); `@page` sizes and named pages are ignored by older Safari, which then
fits a landscape drawing on a portrait page.

### Choices, and why

- **A live camera stream, no file picker:** a file (`<input capture>`) can land on disk or in the
  gallery and carries EXIF; a stream frame does not. So there is no "choose a photo" either.
- **A tiny grid instead of an 800 px blur:** the same strong blur, deterministic in every browser,
  and fast (well under a second on a slow phone).
- **All three levels at once, then the photo goes:** the slider never needs the photo again.
- **Dissolving parts away from the edge:** this is what removes eyes, glasses and a mouth without
  face detection (the independent review found the first rule, "inside one other part", missed a
  mouth between a lit and a shaded half of a face; now any small part away from the edge goes).
  The price: small windows in a wall and a teddy's eyes go too, and a person photographed from far
  away (a small part of the picture) disappears into the background. The camera line says "Ga
  dichtbij" for that.
- **Nothing saved, not even the drawing:** the assignment puts a gallery out of scope, and a saved
  drawing would be the first thing to explain. Printing, copying and downloading are the way to keep it.
- **Colour on screen, then print what is on screen:** a blank page prints as a colouring page; a
  coloured one as the child coloured it (also as a puzzle). Files hold the drawing with the
  child's palette colours, never the photo's.
- **The gate every visit, not once per device** (unlike Papegaai's microphone): the assignment asks
  for the gate before the camera opens; within one visit "Nieuwe foto" and "Camera aan" do not ask
  again.
- **In the apps:** the Android WebView cannot print or download, so there Printen of bewaren shows
  only Kopiëren (open question 4).

### Second attempt, 7 December 2026

Mark, 7 Dec 2026, after looking at the acceptance site: "De foto's zijn op elk niveau veel te
abstract. Niets is te herkennen. Kan zijn dat het gewoon niet gaat werken - nog 1 x proberen." One
more serious attempt was made to make objects recognisable while faces stay empty. **Verdict: it
does not work this way.** Objects get somewhat more recognisable, but only at a detail where the
faces of the test people show eyes, glasses, a beard, lips or hair strands, unless a face detector
finds the face first, and the face detector we can build without a model misses faces on our own
test set. So nothing changed in what ships: `foto-lijnen.js` is as it was, the flag stays `'test'`,
and the proposal is to park Van een foto (open question 6).

**What was tried** (`tools/foto-proef/foto-lijnen-proef.js`, never imported from `web/`):

- a finer grid (160, 200, 240 cells instead of 48-80), texture flattened and edges kept (two
  Kuwahara and two bilateral rounds);
- first a graph segmentation (Felzenszwalb-Huttenlocher) into parts along real edges, merged by how
  sharp their border is: cleaner parts, but a brown teddy on a warm bed and a ginger cat on a wooden
  floor ran into their background;
- then edge-based line art: Sobel, thinned to one cell, hysteresis, short bits dropped, the edges one
  cell thicker cut the picture into parts (so a bucket still stays inside), and the edges that are
  no border drawn as open lines; this is the version in the pictures;
- "subject first": the smallest part and the shortest line kept are three times bigger in the
  corners than in the middle (a crop was not tried: it changes the page's shape and cuts off what a
  child framed on purpose);
- faces without a model: skin colour (YCbCr), closed, holes filled (eyes, mouth, lenses), and a
  blob counts as a face when it is compact, not too big, not cut off at the top and not touching
  both sides; a face zone becomes one empty oval with no lines in it, and a zone around it (hair, a
  beard, ears) gets no lines either; in skin-coloured areas that are no face, small closed shapes
  (an eye, a mouth) are dropped as a second guard.

**What was measured** (`tools/foto-proef/contact-sheet.py`; the 11 generated test images, all three
levels; pictures in `docs/design/shots/foto/`):

- [proef-voorwerpen.jpg](../design/shots/foto/proef-voorwerpen.jpg) and
  [proef-mensen.jpg](../design/shots/foto/proef-mensen.jpg): before (what ships) and after (the
  experiment with the face zones) side by side;
  [proef-zonder.jpg](../design/shots/foto/proef-zonder.jpg): the experiment without the face zones,
  with only the small-shape rule everywhere.
- A blind review by agy (Gemini): 33 pages at the highest level, shuffled, two questions per page
  ("what is this?", "can you see facial features?"); answers in
  [proef-review.txt](../design/shots/foto/proef-review.txt).

| At "Meest" | Objects named (of 5: teddy, house, car, cat, fruit) | People with facial features (of 6) |
| --- | --- | --- |
| Before (ships) | 0 | 0 |
| After, with skin-colour face zones | 1 (the cat, medium; the house "low") | 2 (the man with glasses: eye, nose line, beard and mouth; the man in the park: an eye and hair lines) |
| After, without face zones | 2 (the car high, the cat medium) | 6 of 6 (eyes, brows, nose, lips, glasses, beard, hair strands) |

My own look agrees. The skin-colour test marks warm rooms, brick and wood as skin, so it both misses
faces (the man with glasses in a warm room is one blob with the wall: not face-like, so not blanked)
and blanks what is no face (brick houses behind the car were taken for faces, which wiped the car;
the woman close-up and the selfie become one empty blob). The teddy and the fruit bowl stay hard to
recognise in every variant: on a busy background without a subject mask the lines are mostly
background. It is also slower: 0.5-1.3 s for the three levels on the dev host (now 40-130 ms), so
with a 4x slower phone it would pass the 3 seconds of criterion 7 only just, or not.

**Conclusion:** without a model there is no reliable way to tell a face from a warm wall or a teddy,
so the global cap has to stay where it is, and at that cap objects are not recognisable. The honest
options are to park Van een foto, or to allow a bundled on-device face detector (the assignment
allows one "met een lokaal gebundeld model"; for example MediaPipe's BlazeFace, Apache-2.0, a few
hundred KB plus its runtime) and try again. Even with a detector the teddy and the fruit bowl would
need a subject mask (a second, bigger model) to come out clearly.

### Decision, 8 December 2026: parked

Mark's mail of 8 Dec 2026 on the second attempt: "Ik denk dat wat nu meest is, minst moet zijn en
vanuit daar verder. Anders werkt het gewoon niet. En schrijven we het naar plannen/roadmap." So:

- **Parked.** Nothing changes in what ships: the flag `kleuren-foto` stays `'test'` (on the
  acceptance site only), `foto-lijnen.js` and its frozen `DETAIL` table stay as they are, and no more
  is built on it for now (issue #248 closed with this decision).
- **On Plannen / Roadmap** for every parent, as a planned later feature (not behind a flag): a
  simple colouring page from a photo, made on the device, the photo never kept; more detail than
  the first try, faces stay empty.
- **The next attempt** starts where this one stops: today's "Meest" becomes the lowest level ("Minst")
  and the levels go up in detail from there. That is only safe for faces with a bundled on-device face
  model (the assignment allows one "met een lokaal gebundeld model"; for example MediaPipe's
  BlazeFace, Apache-2.0), so the faces it finds stay one empty shape at every level; the privacy
  rules above (nothing stored or sent, the photo wiped) stay as they are. Objects on a busy background
  may still need a subject mask; that is for the next attempt to measure.

### Open questions (each with the default that holds until Mark decides)

1. Is this level of abstraction what Mark wants? It is very abstract: people are unrecognisable,
   but objects on a busy background are hard to recognise too. Mark, 7 Dec 2026: too abstract,
   "nog 1 x proberen"; the second attempt (above) did not get objects recognisable with faces safe.
   Default: keep it (privacy first), see question 6.
2. Should "Meest" give more detail for objects only (a teddy, a house)? That needs telling a person
   from an object, so face detection. Default: no.
3. A generic cartoon face (happy, surprised, neutral) on a detected face, with a bundled on-device
   model? Default: no; no model in the app.
4. Print and download in the apps (a native print and share plugin)? Default: no new native plugin;
   in the apps colouring and copying only.
5. When it goes live, the privacy pages' date line ("Laatst bijgewerkt") gets the new paragraph,
   and the iOS camera text (`NSCameraUsageDescription`, now only about the QR codes) names the photo
   too. Default: both with the "live" PR.
6. After the second attempt (above): park Van een foto, or allow a bundled on-device face
   detection model and try a third time? Decided by Mark on 8 Dec 2026: parked for now, and the
   next attempt starts at today's Meest with an on-device face model
   ([decision](#decision-8-december-2026-parked)).

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Kleurplaten: every region must be one closed path with a unique id (`npm test` checks every
picture and hundreds of mandala seeds); a mandala region's `g` is its symmetry group. New pictures
go in `PICTURES` in difficulty order (few large parts first) with a name in `strings.js`. Pages are
saved through `saveArt`/`loadArt` only (never `saveGameOption`). A page in "my pictures" has a bin
(below); `deleteArt` in storage.js throws its colours away as a `{t, gone}` marker newer than the
page (unknown fields kept), so a merge never brings it back; a picture or free mandala goes back to
its section blank, a new mandala is gone; a locked page there (after a refund) has no bin.
The palette, a tap on a part and undo for colouring one picture are shared in `web/games/kleuren/colour-in.js`
(`renderPalette`, `markPalette`, `paintPart`, `undoPart`, `cleanFills`), which Kleurplaten, Aankleden's own clothes and Mijn tuintje's own flowers use;
a game that lets a child colour something reuses it and `pageSvg`, never a palette of its own.

The bin in the list of the child's own pictures: [throwing away a picture](../reference/shell-ui.md#throwing-away-a-picture).

## Art polish ('kunst-polish')

Behind the release flag `'kunst-polish'` ([art audit](../design/art-audit.md), Mark's mail of 11 Dec 2026): the fish's and the bird's tails, and the little fish's on the whale page, now join their bodies along their base instead of by one point (`POLISHED` in `pictures.js`, same region ids, so saved colourings keep their colours); `tests/kunst-attached.test.js` checks every page's tails, fins, legs and ears.
