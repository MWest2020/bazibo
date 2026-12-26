# Large screens: classroom displays

Mark's mail of 10 Dec 2026, on the partner's school touch displays: "hebben we al gedacht aan 24
inch en 36 inch displaying? we krijgen die vraag. Zou cool zijn als we dat volgende week hebben. We
werken met svg toch? dus kunnen schalen?"

Yes: almost all of Bazibo's art is SVG and its layouts are fluid, so nothing breaks on a big screen.
But the app was drawn for a phone or a laptop at arm's length. On a 1080p or 4K classroom display,
seen from 2 to 3 metres by several children at once, everything was small: 14 px text, 150 px
cards, a menu 560 px wide in the middle of 1920. The large-screen tier draws the whole app larger.

## What the audit found (before)

`tools/large_screens.py` opens the home screen, Settings, the parental gate and every game's menu
and play screen at 1920x1080 (1x and 2x), 3840x2160 and 1080x1920 portrait, and measures each screen.
At 1920x1080, on `main` of 10 Dec 2026:

| | before | after |
|---|---|---|
| sideways scroll or anything past the edge | none | none |
| smallest text a child reads (menus, rounds) | 13-14 px | 19.5-21 px |
| smallest text anywhere (board coordinates, card captions) | 11.5 px | 17.3 px |
| shell targets (back, settings, menu choices, level cells) | 44-60 px | 66-90 px |
| home tiles | 140 px | 210 px |
| a menu's width | 560 px | 840 px |
| canvases (Bubbels, Tekenen, Slangetje, Egeltje, Legpuzzel) | crisp | crisp, also the tile and stamp icons |
| canvases soft by design (`data-soft`: the Rusttafel's sand and still picture, the Flipperkast's table) | capped | capped for speed (the sand at 3 pixels a cell, the still picture at `TOP_PIXELS`, the table at 1.2 million pixels), so a cheap tablet keeps 57-60 frames a second; the crisp check skips them |
| raster pictures shown larger than their pixels | none | none |

- **No overflow, no blur.** The layouts already fill or centre; every game picture is SVG; the few
  canvases size their pixels from their CSS size and `devicePixelRatio` (capped at 2, which a 4K
  panel at density 2 needs exactly).
- **Everything small.** Fixed px sizes (tokens, buttons, cards) stayed phone-sized, so a 1080p panel
  showed a phone's app with a lot of empty paper around it.
- **A few sizes set from JavaScript** with a px cap (Paartjes' cards at most 150 px, Dogudoku's and
  Woordzoeker's boards at most 640, Tekenen's page and the colouring page at most 720, Vier op een
  rij, Tijgers en geitjes, Limonade, Zweedse puzzel, Kaartpuzzel's pictures, DJ-set's pads): they
  would not have grown with the rest.
- **Android:** no orientation or density lock. `AndroidManifest.xml` has no `screenOrientation`,
  `resizeableActivity` is the default (true), and `configChanges` includes `orientation`,
  `screenSize`, `smallestScreenSize`, `screenLayout` and `density`, so a turned or resized panel never
  restarts the app. The partner flavour's manifest only removes the billing permission. The web
  manifest (bazibo.nl installed as a PWA) asks for `portrait`; on a fixed landscape panel Android
  would letterbox it. Not changed here, because it would also let installed phones turn: a proposal
  for Mark (`any`, as the app has always done). The partner's devices run the APK, which is not
  affected.

## The tier

`web/css/groot.css`, made by `tools/gen-groot-css.mjs` from `style.css` and every game's stylesheet
(`npm run stamp` runs it; `tests/groot.test.js` fails when it is stale). Every px length comes again
as `calc(<px> * var(--bz-ui))` and the root font size grows by the same factor, so rem and em follow:
the app looks exactly as on a 1280x720 laptop, only larger.

| screen (CSS px) | `--bz-ui` | as if |
|---|---|---|
| 1600x880 and up (1080p, also in a browser with its bars), portrait 1000x1600 and up | 1.5 | 1280x720 |
| 2400x1300 and up (1440p), portrait 1400x2400 | 2 | 1280x720 |
| 3200x1750 and up (4K at 1x), portrait 2000x3200 | 3 | 1280x720 |

Only on a touch screen (`any-pointer: coarse` in every tier): a 1080p monitor or a MacBook Pro 16"
(1728x1117) with a mouse keeps its layout. A 4K panel under Android usually runs at density 2: 1920x1080 CSS px at 2x, the first tier, with
canvases at the panel's real pixels. A PC browser on a 4K panel without scaling gets the third.

Why not CSS `zoom`: it would have been one line, but `getBoundingClientRect`, `clientWidth` and
pointer coordinates disagree inside a zoomed element in WebViews before Chromium 128, and devices
without Google Play (the partner APK) keep the WebView they shipped with. The generated sheet keeps
the layout in real CSS pixels, so every game's measuring and hit-testing stays as it is.

Lengths inside an SVG are the drawing's own units (its viewBox), and the drawing already grows with
its box, so those are not scaled twice: a rule whose subject is an SVG element or a part of a drawing
(`USER_UNITS` in the generator: Disco's friends' pivots, Verstoppertje's cover and creature,
Planeten's Sun rays) comes again unscaled; `tests/groot.test.js` fails on a new class that the games
put on an SVG element and that is in neither list.

What it does not do: media and container queries stay at the real screen's size (a 1080p panel picks
the layouts of a tall screen, with content 1.5x), and `@keyframes` keep their own px (a hop is a
little smaller). The smoke parts check the result at 1920x1080 and 3840x2160.

How the sheet keeps the cascade: every selector is wrapped in `:where(html.groot-scherm)`, so it
keeps its own specificity; for every property family that has a px length somewhere (`padding` with
`padding-left`, `font` with `font-size`, `top`/`left` with `inset`...), every rule that sets that
family comes again in its own order, px scaled and the rest as it was. Media and container queries
come along unchanged; `@keyframes` keep their own px.

The size caps a game sets from JavaScript use `uiScale()` from `web/js/groot.js` (1 outside the
tier, read from the screen itself, so it is right in a resize handler too): the caps above, the
board games' cells, and the pixels of the Bubbels tile and Tekenen's thumbnails and stamp icons. A few
small px offsets in JavaScript (a count badge, a label's offset) stay as they were.

## Phones and tablets unchanged

The class `groot-scherm` is set only by `web/js/groot.js`, only while the release flag is on and the
screen matches the first tier's query; only then does it add `css/groot.css` to the page (after the
games' sheets), so a phone never loads it (the service worker keeps a copy for offline classrooms). No phone, no tablet (the largest, an iPad Pro at 1024x1366, is neither 1600 wide nor 1600
high) and no 1280x800 or 1440x900 laptop matches; `tests/groot.test.js` checks the sizes and the smoke part `groot_scherm_unchanged` checks them in a
browser (no class, root font 16 px, the sheet not applied).

## The flag

`'groot-scherm': true` in `web/js/release.js`: on for players since Mark's "Alles goed zo. Mag live allemaal." (mail of 11 Dec 2026, 11:04); before
that `'test'` (on the acceptance site and the PR previews only). It is a flag because it changes how the app looks on every large
touch screen (a touch PC or an all-in-one too), not only on the partner's displays. The kill switch
(`kill=groot-scherm`) turns it off; the partner APK follows the store releases (the store build's production commit), so
it has the tier since 1.19.0, the first store release after that "live".

## Wider: no paper on both sides (`groot-breed`)

Mark's answer to #310 (reply to the digest of 14 Dec 2026): "Ja, stuur maar previews. Ook zie ik soms dat er
teveel ruimte aan weerszijden zit." The tier draws the app as on a 1280x720 laptop, and a laptop's app is a
column in the middle: at 1920x1080 the home's sections were about 1035 px wide and a menu 840, the rest paper.

Behind the release flag `'groot-breed'` (live since Mark's "alles mag live" (15 Dec 2026); `'test'` before), which acts only
together with `'groot-scherm'` on a screen of the tier (`web/js/groot.js` sets `html.groot-breed` with
`html.groot-scherm`; phones, tablets and laptops never get either):

- **Larger in landscape.** `--bz-ui` is 1.75 on 1080p, 2.33 on 1440p and 3.5 on 4K at 1x (TIERS' `breed`,
  the landscape half of each query, `wide`): as if the screen were about 1100x620 instead of 1280x720.
  `uiScale()` says the same, so the caps games set from JavaScript follow. Portrait (1080x1920) keeps 1.5:
  it is already a tall phone's width.
- **The home fills the width.** The tiles grow from `--tile-min` up to 210 px (scaled) until the sections fill
  the screen (`homeLayout`'s `grow`), the same columns and rows as before; main.js sets `--art-k` (how much
  larger than `--tile-min`) and the drawing and the name grow with it. In portrait too.
- **Wider menus.** In landscape `.menu`, the level grid (6 a row), the fold, Over Bazibo's sheet, Bubbels'
  random heading and Dierenweetjes' grid are 820 px (scaled) instead of 560.
- **Off**: the tier exactly as before (the rules sit behind `html.groot-breed`, its `--bz-ui` lines behind
  `:root.groot-breed`). The kill switch (`kill=groot-breed`) turns it off.

Smoke parts `groot-breed`: `groot_breed_1080p` (1920x1080), `groot_breed_4k` (3840x2160 at 1x) and
`groot_breed_portrait` (1080x1920), every check of the tier on every screen plus the home's sections at 85% of
the width or more and, in landscape, every `.menu` at 70% or more; `groot_scherm_unchanged` with both flags on
for phones, tablets and laptops. Previews for Mark: `shots/groot-breed-*.png`.

## Tests

`tests/smoke.py groot` (in the full run):

- `groot_scherm_1080p` (1920x1080 at 1x), `groot_scherm_4k_2x` (1920x1080 at 2x, a 4K panel at
  density 2) and `groot_scherm_4k` (3840x2160 at 1x): the home screen (top and end), Settings, the
  gate and every game's menu and play screen (entered by its first open choice). On each: nothing
  past the screen's edge and no sideways scroll; the main targets (tiles, back and settings,
  option cards, level cells, the Play bar, the card's buttons) at least 64 CSS px on 1080p (128 on
  4K at 1x); no text under 17 px on 1080p (34 on 4K at 1x); every canvas at least its CSS size times
  `devicePixelRatio`. Screenshots in `shots/groot-<size>-*.png`.
- `groot_scherm_unchanged`: phones, tablets and laptops with the flag on, a 1080p monitor and a
  MacBook Pro 16" without touch with the flag on, and a 1080p touch screen with it off.

The audit itself, for a report like this one: `tools/large_screens.py` (its header has the command;
one browser at a time under a 3000 MB memory cap, 4K pages are heavy).

## Before and after

1920x1080, the home screen:

![before: home at 1920x1080](large-screens/1080p-home-before.jpg)
![after: home at 1920x1080](large-screens/1080p-home-after.jpg)

1920x1080, Paartjes' menu and a game:

![before: Paartjes menu](large-screens/1080p-memory-menu-before.jpg)
![after: Paartjes menu](large-screens/1080p-memory-menu-after.jpg)
![before: Paartjes in play](large-screens/1080p-memory-play-before.jpg)
![after: Paartjes in play](large-screens/1080p-memory-play-after.jpg)

3840x2160 at 1x, the home screen and Schaken:

![before: home at 4K](large-screens/4k-home-before.jpg)
![after: home at 4K](large-screens/4k-home-after.jpg)
![after: Schaken at 4K](large-screens/4k-schaak-after.jpg)

1080x1920, portrait:

![before: home in portrait](large-screens/portrait-home-before.jpg)
![after: home in portrait](large-screens/portrait-home-after.jpg)

## Open

- The partner's exact display models and resolutions (asked; until then 1080p and 4K, landscape
  and portrait).
- Several children at one screen: the board games already have two-player modes; nothing here
  changes how many can play.
- Ganzenbord on a display standing up (1080x1920): the invisible tap circles round the stones at the board's
  edge reach 7 px past the screen, and the square numbers are 15 px (under the 17 the checks ask). It is so
  with or without `groot-breed` (found by `groot_breed_portrait`, 14 Dec 2026, the first portrait run of every
  game); that one screen's check is skipped there until it is fixed.
