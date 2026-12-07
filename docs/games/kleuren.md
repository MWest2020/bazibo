# Kleurplaten

Colouring pages in `web/games/kleuren/`: pick a colour, tap a part, and it is coloured. Everything
is drawn in code as SVG, one closed path per part ("region"), so colouring is just a fill and no
flood fill is needed. Parts are layered (later ones on top), so no shape is cut out of another.

- **Pictures** (`pictures.js`, ages 3-6): 13 friendly pictures from a sun (9 parts) to a gazebo
  (15 parts); eyes and smiles are details on top that taps ignore. The first 6 are free.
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

**Release flag:** `'kleuren-foto': false` in `web/js/release.js`. Players see nothing of it (no
section, no screen, the privacy pages' paragraph hidden), on bazibo.nl, in the apps and on the
acceptance site, until Mark checks it and says "live". To try it before then: the preview of the
pull request that turns the flag on (its link is in that PR's comment "Preview of this PR"; a test
build, everything unlocked).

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

### Open questions (each with the default that holds until Mark decides)

1. Is this level of abstraction what Mark wants? It is very abstract: people are unrecognisable,
   but objects on a busy background are hard to recognise too. Default: keep it (privacy first).
2. Should "Meest" give more detail for objects only (a teddy, a house)? That needs telling a person
   from an object, so face detection. Default: no.
3. A generic cartoon face (happy, surprised, neutral) on a detected face, with a bundled on-device
   model? Default: no; no model in the app.
4. Print and download in the apps (a native print and share plugin)? Default: no new native plugin;
   in the apps colouring and copying only.
5. When it goes live, the privacy pages' date line ("Laatst bijgewerkt") gets the new paragraph,
   and the iOS camera text (`NSCameraUsageDescription`, now only about the QR codes) names the photo
   too. Default: both with the "live" PR.
