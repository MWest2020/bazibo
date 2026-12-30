# Brand assets: logo, icons, store art

How the logo, the icons, the feature graphics, the link preview image and the store screenshots are made.

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

## Brand, icons and store art

**The brand** (round 3, `design/brand/`, CC0; Mark 24 Nov 2026): the cut-paper b on five coloured
scraps and the drawn name "bazibo". `web/js/logo.js` draws them inline from the same paths as
`design/brand/logo/` (`markSvg(group)`, the b on that group's scrap; `wordmarkSvg()`, the letters in
`currentColor`): presentation attributes only, no ids, `url(#)` or `<use>`, aria-hidden;
`tests/brand.test.js` fails if a path drifts from the SVG files. The home header is the mark beside
the wordmark, with the name as visually hidden words in `#brand-text` (from `brand.js`). Change the
art in `design/brand/` first, then `logo.js`. Every icon and launch screen comes from
`design/brand/icon/`, `adaptive/` and `logo/mark.svg` through `tools/make_icons.py --native`
(favicon, apple-touch-icon, web and maskable icons, Android legacy, round, adaptive foreground and
monochrome on an ink background, iOS AppIcon, launch screens on paper, `store/play-icon-512.png`);
the feature graphics are the brand's own SVGs (`design/brand/store/feature-graphic{,-en}.svg`, the
English one assembled from the English screenshot frame's outlines, the Dutch line likewise from the
Dutch frame: "Spelen en leren, zonder reclame", never a game count that goes stale) through
`tools/feature.html` (`tools/store_shots.py --feature`), which also writes `web/img/share.png`, the
link-preview image of bazibo.nl (the Dutch feature graphic centred on 1200x630); `--share` remakes
only that one. After either, `npm run stamp`; never edit `share.png` by hand. The store
screenshots (`store/screenshots/<nl|en|de|fr|es>/<size>/`, the same 8 per size: home, Planeten, Gevoelens, Kaartpuzzel, Dieren voeren, a Verhaalreis picture book (since 1.23.0), Woordzoeker, Aankleden; in German, French and Spanish Mijn tuintje instead of Woordzoeker and Kaartpuzzel on Europe, each in its own frame `screenshot-frame-<lang>.svg` from `tools/store_captions.py --frames`) are the real app in the full version, shot by
`tools/store_shots.py --from <a worktree at origin/production>` on a real device's shape (360x640, the Play tablets 600x960 and 800x1280, 430x932, 768x1024) scaled into the frame's screen area and set in the brand's screenshot
frame of that language (`design/brand/store/screenshot-frame-{nl,en}.svg`: the mark and the caption
on top, the trust row below, on paper); every shot after the first has its own caption naming the game as the app does
(`tools/store_captions.py` sets them in Fredoka as outlines into `design/brand/store/captions.json`; run it before
`store_shots.py` when a caption or a scene changes); for the App Store sizes the frame's top and trust row are
scaled as one and the screen takes the rest. Never put a locked choice in a shot.

Google Play promotional-content events (Play Console › Grow users › Store presence › Promotional content)
need a primary image of 1920x1080 and a square image without any text, logo or app name, the key content
inside a safe zone (15% top, 20% bottom, 10% sides). `tools/event_shots.py` makes them from
`origin/production`: only the game's own drawings (no screen with words), each on a flat brand tint, into
`store/events/<version>/` with a README per event; `tests/store-events.test.js` checks size, 24-bit, 1 MB and
the safe zone. The first: [1.19.0](../../store/events/1.19.0/README.md).
