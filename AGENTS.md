# AGENTS.md

**What this is:** Bazibo (repo and package still called bubbels), one app of play-and-learn
games for children of 3 to 10, with one €1 purchase for everything. Static web app in `web/` (plain HTML/CSS/JS, canvas, ES modules): the
shell in `web/js/` (home tiles in sections, settings with Over Bazibo, offer, parental gate, save data), each game in
`web/games/<id>/` (the bubble shooter `bubbels`, the puppy puzzle `dogudoku`, the picture sudoku `picturedoku`, finding pairs `memory` (shown as Paartjes / Pairs), the jigsaw `legpuzzel`, hide and seek `verstop` (shown as Verstoppertje / Hide and Seek), the railway path puzzle `treintje` (shown as Treintje / Train Tracks), four in a row `vier`, checkers `dammen`, tigers and goats `baghchal` (shown as Tijgers en geitjes (Bagh-Chal) / Tigers and Goats (Bagh-Chal)), chess `schaak` (shown as Schaken / Chess), the game of the goose `ganzen`, the race game `pachisi` (shown as Ludo with the line "met één dobbelsteen" / "with one die" under it; Ludo is the default mode, Pachisi, the original from India, the second), the quartets card game `kwartet`, the learning snake `slang`, colouring pages and mandalas `kleuren`, free drawing with a mirror mode `tekenen`, how paint colours mix `verf` (shown as Verf mengen / Mixing Paint), the toy piano `piano`, the drum kit `drums` (shown as Drumstel / Drums), telling time `klok`, learning the letters by sight `letters`, the garden maze `doolhof` (shown as Egeltje / Little Hedgehog), adding and taking away on a number line `kangoeroe` (shown as Kangoeroe op de getallenlijn / Kangaroo Hops), what goes into bread and other dishes `keuken` (shown as Keukentje / Little Kitchen), counting money in a little shop `winkel` (shown as Winkeltje / Little Shop), a colour game about the Stroop effect with an optional race `kermis` (shown as Kleurenkermis / Colour Fair), topography with map packs `kaart` (shown as Kaartpuzzel / Map Puzzle), recording your voice for a parrot to say back `papegaai` (shown as Papegaai / Parrot), a little disco with songs, dancers and lights `disco` (shown as Disco / Disco), a kids' DJ desk with loops, sliders and a recorded set `dj` (shown as DJ-set / DJ Set), sorting rubbish into the Dutch bins `afval` (shown as Afval sorteren / Sort the Rubbish), the lemonade pouring puzzle `schenken` (shown as Limonade / Lemonade, the falling-shapes puzzle `blokken` (shown as Blokkenregen / Block Rain), the mole logic garden `mollen` (shown as Mollentuin / Mole Garden), rock, paper, scissors `sps` (shown as Steen, papier, schaar / Rock, Paper, Scissors), continuing a pattern of beads `kralen` (shown as Kralenketting / Bead Patterns), Disco's fitness variant `beweeg` (shown as Beweegdisco / Move Disco, in Actie), the word search `woordzoeker` (shown as Woordzoeker / Word Search, in Puzzels), the picture crossword `zweeds` (shown as Zweedse puzzel / Picture Crossword, in Puzzels), dressing up Disco's three friends `aankleden` (shown as Aankleden / Dress Up, in Creatief), decorating a garden `tuintje` (shown as Mijn tuintje / My Garden, in Creatief), a touchable solar system `planeten` (shown as Planeten / Planets, in Leren), recognising feelings with Disco's friends `gevoelens` (shown as Gevoelens / Feelings, in Leren)). Wrapped with Capacitor as Android and iOS
apps (`android/`, `ios/`; release steps in `docs/release.md`). Roadmap:
`docs/reference/roadmap.yml` (shown on westerweel.work/nu/; mark an item done only with
evidence, in the same PR). Design: `docs/design/` (the style audit and the 2.0 proposal, approved by
Mark 21 Nov 2026 and built in phases; `tools/design_audit.py` re-measures contrast and touch targets
with screenshots). The design tokens are the `--bz-*` custom properties at the top of
`web/css/style.css`: colours (the brand of round 3 from `design/brand/tokens.json`, Mark 24 Nov
2026: paper `--bz-base` page, ink, soft ink, brand violet; `tests/brand.test.js` checks them against
that file and the contrast rules below), type scale, spacing, radii, touch sizes, depth. New CSS uses the `--bz-*` names; the old ones
(`--primary`, `--ink`, `--gold`, `--sky`...) are aliases. Text never sits white on the warm accent (ink
instead), locked text is `--bz-ink-quiet`, an empty star is an outline (`--bz-star-empty`), and
Bubbels shows no points. Every game menu is built from the shell's menu components (phase 2):
`web/js/menu.js` makes them (`menuHead`, `menuLine`, `optionCard`, `optionBox`, `segCard`,
`levelCell`, `starsHtml`, and for a list of the child's own pictures `withTrash` and `askThrowAway`) and `web/css/style.css` styles them (`.menu`, `.option-card` with its
`.wide`, `.pic` and `.lead` forms, `.option-box` and `.seg-card` for the computer's levels,
`.player-slot` for who plays, `.level-cell` in a `.level-grid`, the random card, `.menu-actions` for
the Play bar with `.with-actions` on its scroll area, `.bar-title` for a bar with a line under its
title). Use the helpers; a few parts are still built in the game with the same classes (the
computer's level segments and the player slots of the board games, Kwartet's set counts,
Paartjes' cards, Ganzenbord's counting cards): keep their picture `aria-hidden="true"`, so a
button's name is its words only. A game adds its own hook classes (`puzzel-opt size-p9`) and art,
never its own button look. Every option has a picture from the
game's own art; a level cell shows its stars only once played (quiet stars). The selected option,
segment, player and the next level are the group's tint with a 3 px border in the group's accent:
each group has three colours in `style.css` (`--bz-learning-acc`, `-tint`, `-ink`, and the same for
puzzles, board, creative, action, the five scraps of the logo; an accent is 3:1 or more on white and
on the paper page, the ink 4.5:1 or more on its tint, text sits on the tint or in the ink, never on
the accent), and
`main.js` gives every game screen its group (`data-group`, from `meta.group`), which sets
`--bz-group-acc/-tint/-ink`. Touch targets in a menu are 48 px or more. Locked choices never sit between the free ones: every game menu ends its
render with `foldLocked(box)` (`web/js/fold.js`), which moves each button with the class `locked`
into one closed "Volledige versie" fold at the end of the menu, under a copy of its section's
heading (or the `data-fold-head` name of a group inside a card, like the computer's levels). The
buttons are moved, not copied, so their own click still offers the full version (OK on the web,
`offerUnlock` in the app); with the full version nothing is locked and there is no fold. A new menu
choice that is locked gets the class `locked` and nothing else. Exceptions: the play screens of
Tekenen (mirror, stamps) and Papegaai (voices), which are tools, not menus. The smoke test opens
the fold by a real tap (`choose`, `unfold` in `tests/smoke.py`). What the fold empties gets the class
`fold-emptied` (display none) and comes back on the next call, so a menu kept in the page shows
again after a purchase or a restore; the smoke test buys in the session and checks Bubbels and Dogudoku.

**First load** (Mark, 7 Dec 2026: "we laden veel js files. wachten we daar op?";
[first load](docs/reference/first-load.md)): main.js imports no game's code. The home screen needs
only the shell, each game's `meta.js` and `strings.js`, and the tiles' pictures in `web/js/tile-art.js`
(written by `tools/gen-tile-art.mjs`, `npm run tiles`, from each game's own art), all of them
preloaded by `<link rel="modulepreload">` in `index.html` (`tools/gen-preload.mjs`, also `npm run
tiles`); `tests/tile-art.test.js` fails when either is stale: run it after changing a tile's art or
main.js's imports, then `npm run stamp`. `data-home` on
`<html>` means a tap works (and main.js fades out the splash of `index.html`: the mark on paper from
`css/splash.css`, the only stylesheet that blocks the first paint: `style.css` and the games' sheets
are `media="print"` until main.js makes them the page's and waits for them, `stylesIn`; a spinner only after 300 ms); a game's code (`web/js/game-loaders.js`) comes on its tile's tap
(`startGame`: a calm "Even laden…" card only after 300 ms) or at idle (`prefetchGames`); then the
service worker registers, then `data-ready` (every game in; the smoke test waits for it and loads
everything at once with `?test`). A new game adds a line to `game-loaders.js`, its tile picture to
`tools/gen-tile-art.mjs` and its extras (sound, the gate) to `shellFor` in main.js.
**When code does not come** (issue #221; Mark, 10 Dec 2026: "Bouwen. geen risico en better quality zou
de default moeten zijn. Kind verliest huidig spel dan niet?"; [first load](docs/reference/first-load.md#when-code-does-not-come)):
a child never loses a game in progress. Before `data-home` only, `web/js/herstart.js` (a classic script
in the head, before main.js) reloads a start whose script did not load (an `error` event, an unhandled
"Failed to fetch dynamically imported module" / `ChunkLoadError`, or main.js not running after 20 s with
the splash up; main.js sets `data-boot`) exactly once per session (`sessionStorage` `bazibo-herstart`;
none without it), then shows a calm card on the splash with "Opnieuw proberen". From `data-home` on it
does nothing. A game's code that does not come is asked once more at once (`loadCode` in
`game-loaders.js`), then the "Opnieuw" card, which loads it again in the page: never a reload from a
game (only a second Opnieuw for the same game on the home screen starts anew, for a browser that keeps a
failed module). The card's three lines are the one exception to `t()` (i18n.js may be what failed). Release flag `herstart-vangnet` (`true`, built as quality by default; only a kill switch).
Tests: `tests/herstart.test.js`, smoke part `herstart`. Keep any new `location.reload()` out of play.

The home screen builds one tile per game in `GAMES` (`web/js/games.js`), in the section its
`meta.js` names with `group` (the sections and their order are `GROUPS` in the same file, ordered by
audience: Leren first for teachers, then Puzzels, Bordspellen, Creatief, Actie; a new game picks
one); each section sits on its group's tint with its name in the group's ink; an optional `subKey`
puts a small second line under the name (Ludo); a section's name stands beside its group mark.
**Mijn spelletjes** (starred games on top, #194) is parked: taken out of the code completely on 7 Dec
2026 (Mark: "niet commented out, maar tijdelijk volledig weg"), to come back in a controlled way,
step by step on acceptance first. Only the data stays: `settings.favorites` in a save is kept as
it is and still travels (`keptList` in `web/js/transfer.js`; [save data](docs/reference/save-data.md)).

**Docs** (Mark, 26 Nov 2026: the README was 917 lines): `README.md` stays short (what Bazibo is,
the games table, run and test, links, licence; `npm test` fails above 120 lines). Everything else
lives in `docs/`, indexed in `docs/README.md`: one page per game in `docs/games/<id>.md` (the id is
the folder under `web/games/`), `docs/how-to/run-and-test.md` (the commands and every `smoke.py`
part), `docs/reference/` (`layout.md`, `full-version.md`, `save-data.md`, `apps.md`, `roadmap.yml`),
`docs/explanation/about.md`, `docs/release.md`. A new game adds `docs/games/<id>.md` and a row in
the README games table (and a line in `docs/README.md`); a change to a game updates its page, not
the README. `tests/docs.test.js` checks that every game in `GAMES` has both, that `docs/README.md`
lists every page, and that every relative link (and #heading) in README, AGENTS, CREDITS, `store/` and `docs/` resolves. `docs/` is never
served or bundled: Cloudflare Pages, Plesk and Capacitor (`webDir`) all take `web/` only.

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
screenshots (`store/screenshots/<nl|en>/<size>/`, the same 8 per size: home, Planeten, Gevoelens, Kaartpuzzel, Kleurenkermis, Tekenen, Woordzoeker, Aankleden) are the real app in the full version, shot by
`tools/store_shots.py --from <a worktree at origin/production>` on a real device's shape (360x640, the Play tablets 600x960 and 800x1280, 430x932, 768x1024) scaled into the frame's screen area and set in the brand's screenshot
frame of that language (`design/brand/store/screenshot-frame-{nl,en}.svg`: the mark and the caption
on top, the trust row below, on paper); every shot after the first has its own caption naming the game as the app does
(`tools/store_captions.py` sets them in Fredoka as outlines into `design/brand/store/captions.json`; run it before
`store_shots.py` when a caption or a scene changes); for the App Store sizes the frame's top and trust row are
scaled as one and the screen takes the rest. Never put a locked choice in a shot. Each section is a CSS grid of balanced rows (Mark, 27 Nov 2026: "Should be 2*4 tiles"): `web/js/home-grid.js` (pure, `tests/home-grid.test.js`) takes the room for c tiles of at least `--tile-min` and gives n tiles rows = ceil(n/c), columns = ceil(n/rows) (8 where 7 fit: 2 rows of 4), and when one tile would still stand alone in the last row (7 in 3 columns), or the last row would be two or more short (16 in 6 columns), the last rows take one tile less and stand centred (3, 2, 2; 6, 5, 5; `.tiles.brick`); `main.js` (`layoutTiles`, on load and on every resize) sets `--cols`/`--tracks` per section and `--tile`/`--groups-w` on `#tile-groups`. 3 tiles a row on most phones (filling the row; a section with fewer tiles keeps that row's columns, left-aligned), 2 at 320 px (an odd count ends in one centred tile there: 3 columns would be under `--tile-min`), tiles of exactly `--tile-min` on wider screens; the sections are stacked and all as wide as the widest, never wider than the screen, so there is never sideways scroll from 320 px up (`tests/smoke.py home`).

**Hard rules**
- No ads, no trackers, no analytics, no accounts, no third-party SDKs. Ever. Zero network
  requests outside the game's own origin; the CSP in `web/index.html` stays strict. One documented
  exception: when a parent enters a code, one POST to api.westerweel.work/bazibo/activate
  with the code and a random device id (Mark, 27 Nov 2026, for the website); if that could not reach the server, it
  is tried once more on a later start, and a code that came in through Voortgang overzetten is
  activated once at the next start of the receiving device (one more device). The Android app
  does the same, and nothing else, behind the release flag `'app-code-tellen'` (issue #174; Mark's
  mail of 10 Dec 2026: "Mag, we tracken geen user-gebruik. codes voor unlock is een ander
  verhaal"): `web/js/app-csp.js` allows the app that one address, and while the flag is off main.js
  narrows the app to `connect-src 'self'` again (the app then checks a code offline only). No
  device information, no advertising id, never at any other moment. The CSP names that one address, not the whole host. The only
  native additions are Capacitor, `@capacitor/preferences`, `@capacitor/app` (back button) and
  `cordova-plugin-purchase` (all MIT), with the store's own billing library. Never add a receipt server, RevenueCat or anything like it.
- No CDN and no build step. Any library is vendored with its licence and listed in `CREDITS.md`.
  Only CC0, MIT, BSD, Apache-2.0, or CC BY 4.0 with attribution shown in the app and on bazibo.nl
  (on the privacy pages; issue #22). Fonts may also be SIL OFL 1.1 (Mark, 21 Nov 2026): vendored
  in `web/fonts/` with `OFL.txt`, loaded by `@font-face` from that local file, listed in `CREDITS.md`.
  The one font now is Nunito as "Bazibo Sans" (`web/fonts/bazibo-sans.woff2`, made by
  `tools/subset_font.py`; budget 150 KB for all fonts). A tool's own font, never served or bundled, may live beside the
  tool with its `OFL.txt` and a CREDITS row, outside that budget: Fredoka in `tools/social/fonts/`
  for the social posts.
- Relative URLs only. Every visible string goes through `t()` (`web/js/i18n.js`, a game's own in
  `web/games/<id>/strings.js`) in Dutch, English and German (the `de` table at the end of each
  strings file; German is shown only while the flag `'taal-de'` is on (live since 8 Dec 2026), always "du", never "Sie";
  glossary and steps in [Deutsch](docs/reference/i18n-de.md), `tests/i18n-de.test.js`); `npm test` fails on a missing key.
  The word games (Letters, Woordzoeker, Zweedse puzzel, Slangetje's letter levels, Egeltje's word
  rounds) have no German words yet and are hidden while the app speaks German (`hiddenForLang` in
  `web/js/games.js`). Short and
  friendly. Big touch targets. Brand name and tagline only in `web/js/brand.js`.
- One purchase opens every game; each game declares its free part in its `meta.js` (Bubbels:
  levels 1-10) and offers the full version at the end of it through the shell's `offerUnlock`.
  Never fake a purchase. (The one exception: the partner APK, the Android `partner` flavour for a
  hardware partner's devices without Google Play, has the full version built in by the build-time
  constant in its own `js/partner-build.js`, `fullBuiltIn` in `web/js/unlock.js`, Mark 9 Dec 2026:
  "die partner versie heeft alles"; null everywhere else, [partner APK](docs/how-to/partner-apk.md).)
  The full version is owned through a store purchase in the app
  (`unlock_all`, `web/js/billing-native.js`); on the web also a signed code bought through a
  Stripe Payment Link (Mark, 27 Nov 2026; `PAY_URL`, the live link; empty = "binnenkort"; never a test-mode link;
  price in `WEB_PRICE`; `web/js/unlock-code.js`, checked offline with WebCrypto Ed25519,
  activated once, revocable in `web/js/revoked.js`); never an external payment link, a price for
  the code or any way to buy it inside the app (Google Play's Payments policy, section 4). Both go
  through `createUnlock` (`web/js/unlock.js`), one `owned` flag; main.js builds the website's code
  adapter only when `webCodeAllowed(window)`, and all of its UI hangs on `unlock.kind === 'code'`
  (`tests/unlock-code.test.js`, smoke part `unlock`). One exception (Mark, 3 Dec 2026: a parent
  with a web code whose child uses an Android restricted profile, where Google Play cannot buy):
  the **Android app only** also takes a code a parent already has ("Al een code? Vul hem hier in",
  behind the gate, under the offer and in Settings), next to its Play purchase (`appCodeAllowed`,
  `withCodeEntry`; its UI hangs on `unlock.codeEntry`), checked offline and, with `'app-code-tellen'`,
  counted by the same one activation call as the website (#174); when Google Play cannot be reached the offer shows the code and a calm line instead of a
  buy button. The iOS app takes one too only with the release flag `'app-code-ios'` (issue #163; Mark's mail of
  10 Dec 2026: "Ja, dit willen we"; App Store guideline 3.1.3(b)): in Settings only, next to Apple's own
  purchase, never a word, link or button about buying outside the app; its offer, buy and restore stay
  Apple's own (`playCode()` in main.js keeps the Play fallbacks Android-only). Details and how to revoke a code:
  `docs/reference/full-version.md`; for parents and support: `docs/how-to/app-code.md`.
- Buying, restoring and any link that leaves the app go through the parental gate
  (`askParent` in `main.js`, logic in `web/js/parental-gate.js`). Store rules for kids' apps
  require it. On the website that includes the payment link and entering a code (the
  child's offer card keeps only OK; the parents' way in is the small button under it, and
  "Voor ouders: ik heb een code" in Settings, built by `main.js` for the code adapter only); only the
  mail's `#unlock=` link needs no gate. The card before the payment page says how it works in four
  numbered steps (`code.step1`-`4`, Mark: "als de flow maar duidelijk is") and one line where
  the code works and where not (`code.where`; Mark, 3 Dec 2026: "dat de code enkel werkt voor het
  type device"; the terms pages have the table "Waar werkt mijn aankoop?"). The privacy page shows the email address as plain text, not as a link.
- The store links on bazibo.nl ("Download in Google Play", "App Store: binnenkort"; on the home
  screen under the tiles and on Plannen / Roadmap) are for parents on the website only: they ship
  `hidden` inside a `data-store-links` block and `web/js/store-links.js` shows them only when it is
  not the app (`inApp`: the Capacitor bridge, https://localhost or capacitor://localhost). The same
  goes for `data-web-only` blocks (the web code on the privacy and terms pages). The
  home screen's link goes through the parental gate too. `tests/store-links.test.js` checks that
  every Play link in `web/` ships hidden; an App Store link waits until the app is live there.
- Screen readers work (Mark, 3 Dec 2026: "dit is uniek dit moeten we ook houden"): real buttons
  with names, pictures `aria-hidden`, `aria-live` for what changes in play, visible focus, reduced
  motion, inactive text in `--bz-ink-quiet` (never faded text). The smoke part `a11y` (axe-core)
  checks every game's first screen and more; a new game or screen passes it without an entry in
  `tests/a11y-baseline.json`, which only shrinks (`docs/explanation/accessibility.md`).
- Calm: no timers, nothing harder by speed, never "wrong" (every game; stars count mistakes or
  extra tries, never time). The one documented exception is Kleurenkermis's Race mode (Mark, 26 Nov
  2026: race as an option in this game only, "we kunnen de race een speloptie maken"): picked in its
  menu (Rustig stays the default), in the full version, the first right tap wins a question's point;
  even there a wrong tap only pauses that child (`PAUSE_MS`), never costs points, with no harsh sound
  and no red flash, and the end places everyone cheerfully. No other game gets a race or a clock
  without Mark.
- Save data only through `web/js/storage.js`: one versioned document (Preferences in the apps,
  localStorage on the web). A new game adds a section under `games`; a format change raises
  `version` and adds a step to `migrate()`. Never drop fields you do not know (a newer app
  version may have written them), never delete the old keys.
- Voortgang overzetten (`web/js/transfer.js`): anything that comes in through a QR code or pasted
  text is untrusted. It is checked (size, checksum, the shape of every value; `sanitizePayload`)
  before it reaches the save, and the store purchase never travels (the website's unlock code
  does, as `unlockCode`, checked for its exact shape and verified again on the other device; the
  iOS app keeps it only with `'app-code-ios'`, the Android app keeps it unactivated and sends its own on). A new game section with new kinds
  of values needs a rule in `sanitizePayload`, or that part is dropped on transfer.
- Papegaai's recording never leaves the device and is never saved (Mark, 20 Nov 2026). It lives in
  memory only (`web/games/papegaai/sound.js`) and is dropped when the child leaves the game or the
  app goes to the background. Nothing in `web/games/papegaai/` may use `storage.js`, browser
  storage, the network, the transfer code, files or analytics (`tests/papegaai.test.js` fails on
  it). The microphone is asked for only when the child presses record, the first time on a device
  behind a one-line card and `askParent`; only that yes is kept (`settings.micGate`, never
  transferred). The microphone is on only while recording. A refused or missing microphone gives a
  calm card and nothing else changes. No speech synthesis and no recorded voices of others: every
  voice is the child's own recording, changed on the device.
- Kleurplaten › **Van een foto**'s photo never leaves the device and is never saved (Mark, 4 Dec
  2026; `docs/games/kleuren.md#van-een-foto`): a camera stream only after `askParent` (every visit),
  one frame into a canvas that is never in the page, the camera stopped, the canvas emptied to 0 x 0,
  the pixels and every grid overwritten with zeros once the three drawings are made
  (`captureFrame` in `web/games/kleuren/foto.js`); no file input, no EXIF, no ImageBitmap of the
  photo. Nothing in `foto*.js` may use `storage.js`, browser storage, the network, a log, a worker or
  run-time imports (`tests/foto.test.js` fails on it), and the drawing is not saved either. The
  drawing has no colour of the photo, and the detail levels (`DETAIL` in `foto-lijnen.js`) are a
  frozen table whose highest step stays abstract (eyes, nose, mouth and hair texture never come back;
  the tests draw faces and check). Only the drawing is printed, copied or downloaded.
- **Over Bazibo** (Settings › Over Bazibo, `#screen-about`, `about.*` strings; Mark, 2 Dec 2026):
  Mark's own words from his answers to a journalist, first person, his first name only, his son
  only as "mijn zoon", nothing he did not say (`docs/explanation/about.md`). The mail address is
  plain text, never a `mailto:` link; the privacy link is a page of the app itself. Not behind the
  gate (the settings are not either). Smoke part `about`.
- **Vragen en klachten / Questions and complaints** (`web/nl/vragen/`, `web/en/help/`; Mark, 4 Dec
  2026: "bij privacy etc mag een klachtenprocedure, een eventuele FAQ"): a parents' page with a short
  FAQ and the complaints procedure (mail hallo@bazibo.nl as plain text, an answer within 5 working
  days, refunds through the store or through us), linked from Settings ("Vragen en klachten",
  `#help-link`), the privacy and terms pages. What it says about buying is `data-sales`, about the
  website's code `data-web-only` (the answer "Mijn code werkt niet op een ander apparaat", fixed from
  Android 1.17.0, is website only: no word about the website in the app, as after #184). The foot of
  the home screen and of Settings says "© 2026 westerweel.work" (`footer.madeBy`), a button (no bare
  link out of the app, kids' store rules) that opens westerweel.work only through `askParent`; in the app it leaves as a top-level navigation, which Capacitor
  hands to the system browser (never `window.open`). Smoke part `maker`.
- **Voor ouders: Volg Bazibo op Instagram** (Settings, `#setting-parents`; Mark, 9 Dec 2026: "misschien in de
  settings pagina doorverwijzen naar onze instagram? eventueel achter ouder lock?"; flag `'ouders-instagram'`): a button,
  not a link, that opens `INSTAGRAM_URL` (`web/js/store-links.js`, exactly https://www.instagram.com/bazibo_app/, no
  tracking parameters) only through `askParent`, then `openOutside` like the maker's line (in the app the system browser
  or the Instagram app). Nothing of Instagram is embedded or loaded (no script, picture, logo or SDK; the CSP does not
  name it) and nothing counts the tap. The account it opens must never link a GoFundMe (Bazibo never asks for
  donations; 9 Dec 2026 the bio's website was a gofund.me link, so the flag stays `'test'` until that is gone).
  `tests/ouders-instagram.test.js`, smoke part `ouders_instagram`.
- **Every level can be finished** (Mark, 1 Dec 2026, after Treintje's walls in #137 shipped
  puzzles that could not be solved). Every game with levels, puzzles or rounds has a completability
  test, `tests/<id>.solvable.test.js`, that proves **every** level it ships or generates can be
  finished under the game's own rules: a solver, or a scripted playthrough using the game's own
  rules module (all of `levels.json`/`puzzles.json`, and the generator over enough seeds per tier
  and age to cover every option it has, not a sample of a few). `tests/completability.json` lists
  every game as having levels or not (with the reason), and `tools/check-completability.mjs` fails
  CI for a game in neither list or a level game without its file; `pending` there is the list of
  1 Dec 2026 (issue #146), and a game only ever leaves it.
- **Every new game is played start to finish in a browser** by `tests/smoke.py` on a 390x844
  phone, by real taps and drags: from the home tile through its menu to the win card (or the end
  of a round for a game without one), before its PR merges.
- **A PR that adds or changes level content shows its solver passing**: the PR adds or updates
  the game's `tests/<id>.solvable.test.js`, and CI's completability step (`--changed-from`) runs it
  again and puts the result in the job summary. A reviewer does not approve level content without
  that line. Changing a generator or rules module counts as changing level content.
- **Nothing goes live on a merge.** A merge to `main` goes to the acceptance site
  https://bazibo-accept.pages.dev; bazibo.nl (and its mirror bazibo-prod.pages.dev) change only through the workflow
  `promote`, after Mark says "live" ([web release](docs/how-to/web-release.md)). Never push to the
  branches `accept` or `production`, and never turn the Plesk webhook back on by hand except as
  that page says. A game already on `main` that Mark has not said "live" for is hidden with its
  release flag (`RELEASE` in `web/js/release.js`, `tests/release.test.js`): no tile, no way in, its
  Plannen / Roadmap line (`data-release`) hidden; its code, docs and smoke parts stay (the smoke
  test turns the flag on with `?test` and `window.__baziboRelease`). Turning it on is one line.
  Something live broken: switch its flag off in production within minutes with promote.yml
  `kill=<flag>` (kill only: production's own commit with that one flag false, its unit tests and a
  browser start, no smoke run; then land the flag off on `main`), or roll back with promote
  `sha=<an earlier prod/* tag>` ([kill and roll back](docs/how-to/web-release.md#kill-a-flag)).
  One change shared by several games may have one flag of its own, listed with its games in `SHARED` in
  `tests/release.test.js` (`eindbord`).
  A flag of the whole app is listed in `APP` there (`herstart-vangnet`, the safety net of #221).
  A flag `<game>-<part>` hides a new part of a live game; its code checks `isOn('<game>-<part>')`
  (main.js sets the page's flags with `useFlags`). A flag set to `'test'` is on on the acceptance site
  and the PR previews (the test build, `TEST_ON`; main.js `resolveFlags`) and off for players
  (Mark, 6 Dec 2026: nothing live before he has seen it on acceptance;
  [web release](docs/how-to/web-release.md#on-acceptance-not-in-production-test)). `'test'` now, waiting for Mark's "live":
  Tekenen's Verfemmer and Gladde lijnen (`'tekenen-tools'`, #210), Tekenen's circle and square stamps
  (`'tekenen-stempels2'`) and Meer kleuren (`'tekenen-kleurwiel'`, Mark's mails of 7 Dec 2026), `'afval-meer'` (more things for 3-5 in
  Afval sorteren), Winkeltje's `'winkel-briefjes'` and `'winkel-dollar'`, the game `planeten` (Planeten, 7 Dec 2026), Kaartpuzzel's `'kaart-nl'` (the Netherlands for every Dutch-speaking child, 3-5 with pictures, a fact per province; Mark's mail of 7 Dec 2026), and Kleurplaten's
  `'kleuren-foto'` (Van een foto, Mark's assignment of 4 Dec 2026; smoke parts `kfoto`; the second attempt of 7 Dec 2026, an experiment in `tools/foto-proef/` that is never imported from `web/`, did not get objects recognisable with faces safe without a model: proposed to park, [docs](docs/games/kleuren.md#second-attempt-7-december-2026)). On since Mark's "live"
  of 5 Dec 2026: `verf` (#195),
  `'aankleden-print'` (#206) and `'aankleden-friend'` (#207); since his "Top, mag door (live)!" of 8 Dec 2026:
  `'taal-de'` (the app in German, step 1 of Mark's plan of 7 Dec 2026: Deutsch in Settings, a German device gets German; [Deutsch](docs/reference/i18n-de.md)).
  On since his "Als je deze verwerkt, mag het door" (8 Dec 2026, #255): the games `gevoelens` and `planeten`.
  `'test'` too: Kleurenkermis's `'kermis-eigen'` (two players, each their own question) and `'kermis-meer'`
  (more things and words), Mark's mail of 7 Dec 2026 (smoke part `kermis_eigen`).
  `'test'` too: Woordzoeker's `'woordzoeker-groter'` (bigger word-list tiles, 4-5 most, and other words every play of a menu puzzle; Mark's mail of
  8 Dec 2026; smoke part `woordzoeker-groter`).
  On since Mark's "mag live" (mail of 8 Dec 2026, 22:09): `'letters-meer'`, `'zweeds-meer'`,
  `'woordzoeker-meer'` and `'doolhof-meer'`, the word bank's `BANK_MORE` (45 more things with their
  drawings, `web/games/letters/pictures-more.js`) and a fresh puzzle once a tier's levels are done
  (smoke part `woorden-meer`; the other parts of those games force them off with `MEER_OFF`).
  `'test'` too, waiting for his "live" (his mail of 8 Dec 2026, 22:09): `'letters-45'`, Letters for 4-5
  (Beginletter first, Kleine letter zoeken instead of tapping the same letter, every tier 4-5; smoke
  part `letters-45`; the other Letters parts force it off with `MEER_OFF`).
  `'test'` too, waiting for his "live" (his chat of 9 Dec 2026) and for the GoFundMe link to leave the account's bio:
  `'ouders-instagram'`, Settings › Voor ouders › Volg Bazibo op Instagram (smoke part `ouders_instagram`).
  `'test'` too, waiting for his "live" (his mail of 9 Dec 2026, 08:58, and his reply of 13:01: "Ik bedoelde een
  vierde optie bij de spelletjes zelf"): `'gevoelens-ok'`, Gevoelens' oké ("gewoon oké", EN okay, DE ganz
  okay) as a seventh face to pick in Hoe voel jij je vandaag? and Teken een gevoel, and as the fourth face in
  every 3-5 picture story, the face that fits one ordinary-moment story a round (`OK_STORIES`; 6-7 and 8-10
  unchanged) and always accepted in every other story too (Mark's mail of 9 Dec 2026, 18:17: oké is altijd
  goed, een veilige keuze, we dwingen geen gevoel af: never greyed, no "Kijk nog eens", a warm line, the round
  goes on; `okAlways`); on the nice side of 2:1 (smoke parts `gevoelens-ok`: `gevoelens_ok` and `gevoelens_ok_rounds`;
  the other Gevoelens parts force it off with `GEVOELENS_ON`).
  On since his "ja, live" (mail of 10 Dec 2026, 11:28; asked in his mail of 08:44: the tower knocked over, the child picked
  verrast, "wat ook een legitieme reactie is"): `'gevoelens-meer'`, more than one face fits a story (`also` in
  `STORIES`, conservative): another face that fits is accepted with "Ja, dat kan ook!" and the friend shows it;
  the glow, the 2:1 rule and the rounds stay on the face most children name (smoke part `gevoelens-meer`; the other
  Gevoelens parts force it off with `GEVOELENS_ON`).
  `'test'` too, waiting for his "live" (a parent's tip he forwarded on 10 Dec 2026, "Goede tip. Kunnen we dat erin
  verwerken?"): `'eindbord'`, the final board stays in sight in Schaken, Dammen, Tijgers en geitjes and Vier op een
  rij: no end card by a timer, the end line ("Schaakmat! Bekijk hoe het afliep.") and Verder in the side panel, never
  over the board, the card on Verder with "Bekijk het bord" back (`web/js/endboard.js`; smoke part `eindbord`; the
  older parts of the four games force it off with `EINDBORD_OFF`).
  `'test'` too, waiting for his "live" and the next store version (his mail of 10 Dec 2026, #174):
  `'app-code-tellen'`, the Android app counts a code like the website (one POST, the code and a random
  install id; offline it opens anyway and is tried once more later); a `'test'` flag is never on in an
  app, so it ships only once it is `true` (smoke part `unlock`: `web_unlock_app_counted`). The privacy
  pages say both versions: `data-release="app-code-tellen"` for on, `data-release-off` for off.
  `'test'` too, waiting for his word and the next iOS version (his mail of 10 Dec 2026, #163): `'app-code-ios'`,
  the iOS app takes a code a parent already has, in Settings only (smoke part `unlock`: `web_unlock_ios_code`);
  the website's "where the code works" (`code.whereIos`, the terms, Vragen en klachten, privacy) has its own
  flag `'app-code-ios-site'`, turned on only once Apple has approved that version (docs/how-to/ios.md).
  `'test'` too, waiting for his "live" (his mail of 10 Dec 2026: "hebben we al gedacht aan 24 inch en 36 inch
  displaying?"): `'groot-scherm'`, classroom displays: on a screen of 1600x880 and up (portrait 1000x1600) the
  whole app is drawn 1.5x, 2x or 3x on a touch screen, as if on 1280x720 (`web/js/groot.js`; `web/css/groot.css`, generated by
  `tools/gen-groot-css.mjs` from every stylesheet: `npm run stamp` runs it, so after any CSS change it comes along;
  a px cap a game sets from JavaScript multiplies by `uiScale()`; px inside an SVG are its own units (`USER_UNITS`); smoke parts `groot`;
  [large screens](docs/reference/large-screens.md)).
  `'test'` too, waiting for his "live" (his playtest of 5 Dec 2026): Mijn tuintje's `'tuintje-nacht'` (the night
  garden), `'tuintje-merel'` (a female blackbird half of the time) and `'tuintje-zwemmen'` (the duck
  swims on the pond). Every id in `index.html` is used once (`tests/i18n.test.js`): two games that
  share a prefix (Treintje and Tuintje are both `tj-`) once shared `tj-title`, and Tuintje's English
  title went into Treintje's bar.

**Search engines** (`web/js/seo.js`, `tests/seo.test.js`): `web/robots.txt`, `web/sitemap.xml`, and in
the heads of `index.html` and the eight parents' pages a title, a description, the canonical address,
hreflang (Dutch, English, x-default) and on the home page and Plannen / Roadmap Open Graph with
`web/img/share.png` (the Dutch feature graphic on 1200x630, made by `tools/store_shots.py`). The home page also carries one
schema.org `MobileApplication` block (`application/ld+json`: a data block, never run, so the CSP
needs no change). These name `https://bazibo.nl/` absolutely because crawlers need that; the page
never loads any of them, and that is the only exception to "relative URLs only". The home screen
is one page in two languages, so `?lang=nl` and `?lang=en` give search engines an address per
language (a saved choice still wins); its canonical link is set by `seo.js`, not in the HTML. The
home's title and description go through `t()` (`meta.title`, `meta.description`); the Dutch copy
in `index.html` must equal them, and the brand name in these static copies must equal
`brand.js` (the test checks both). The redirect pages (`/privacy/`, `/plannen/`, ...) are `noindex`
and stay out of the sitemap. A new parents' page gets the same head and a sitemap entry.
Search Console is verified by a DNS record, never a script (`docs/marketing/search-console.md`).

**Run:** `python3 -m http.server 8080 --directory web`, open http://127.0.0.1:8080/

**Test:** `npm test` (grid, shots, levels, service-worker cache, gate, purchase, i18n, save data,
native config, Papegaai's privacy rule, the brand's paths and colours, Treintje's rules and 200 puzzles per age, Keukentje's dishes, 200 rounds per tier and the cook's lines, Winkeltje's money maths, every way of paying exactly and the shopkeeper's lines, 200 rounds per tier; Kleurenkermis's 200 rounds per tier, its colour-blind distances and the race's scoring and pauses with time passed in; the beat clock and the music player of Disco and DJ-set on a fake audio context (`tests/beat.test.js`), Disco's songs, moves and lights, DJ-set's loops, switches in step and a recorded set played back note for note, Afval sorteren's sorting facts and 200 rounds per tier, Limonade's pour rules, solver and every level solvable (200 seeds per tier); the website's unlock code: parser, signature, revocation, activation, deep link, transfer and native hidden) and `uv run --with playwright python tests/smoke.py` (home → Dogudoku: a wrong puppy lights up, puzzle 1 solved by tapping, 3 stars saved;
home → Picturedoku: a wrong picture lights up, puzzle 1 solved square-first and picture-first, 3 stars saved;
home → Paartjes: the bigger boards and the other cards offer only OK on the web, a game alone on 2×3 with one miss (a third tap does nothing) won with 3 stars saved, a game together on 3×4 won by player 1 with back + keep playing during a miss and "More cards" at the end of the free part, a game against the computer whose turn is slow and visible, won and counted; the layout at 320x568, sideways and on desktop with 12 and 20 cards (`tests/smoke.py memory`);
home → Legpuzzel: the sizes as level cells, 9, 16 and 25 pieces free with their age and 30, 48 and 60 locked in the fold (no 4, 6, 12 or 20), a save from before with the last size on 12 opening on 9 and keeping its old ticks, 30, 48, 60 pieces and the other pictures offer only OK on the web, the 9-piece garden laid by real drags (a drop on another piece's place does not snap, a drop near its own does), saved and ticked off, the 16-piece sea with the example picture off and back + keep puzzling halfway, the 16 and the 25 pieces finished by the test hook and a last real drag, "More puzzles" at the end of the free part; the layout at 320x568, sideways and on desktop with 9 to 60 pieces, every piece on screen and 44 px or more with its tabs, the magnifier only for small pieces; 48 and 60 pieces at 390x844 and 844x390 in Dutch and English: a real drag without and through the magnifier (the view moving along to a place out of view), a finger on an empty spot moving the view, the rest by the test hook and the last by a real drag, saved and ticked off (`tests/smoke.py legpuzzel`);
home → Vier op een rij: hard is locked on the web, a two-player game on the kleuterbord played to a win, a game against easy with one take-back;
home → Dammen: medium, hard and the 10×10 board offer only OK on the web, a two-player 8×8 game played to a win by taps, a move against easy with the take-back and "keep playing", the glow on the pieces that must capture and a double jump by taps; the layout at 320x568, sideways and on desktop, the 10×10 board with near taps, and the hard computer thinking in a worker while the page keeps drawing (run only these with `tests/smoke.py dammen`);
home → Tijgers en geitjes (`tests/smoke.py baghchal`): the tile in Bordspellen, medium and hard offer only OK on the web; two players: a goat placed next to a tiger shows the tiger's dots and the goat it would jump, jumped by a real drag (the goat hops to the meadow), taken back, then the tigers capture five and win (not counted); against easy as the goats whole games by real taps and drags (placing, tap-tap, a drag dropped off the field keeps the piece picked up) until the goats win, with a take-back, back + keep playing and the win counted; the layout at 320x568, 844x390, 568x320, 390x844 in English and desktop, every point 44 px or more, and hard (as the goats, it starts) thinking in a worker while the page keeps drawing;
home → Schaken (`tests/smoke.py schaak`): the tile in Bordspellen, medium and hard offer only OK on the web; two players by real taps and drags with en passant (shown as a ring on d6), a promotion (the picker with the queen first, "not yet", then a knight), castling and a mate on f7 (the king glows, not counted), a drag dropped off the board keeping the piece picked up; against easy a move and its answer taken back, a drag, the hint, back + keep playing, a king in check glowing with a gentle message, and a counted mate; the layout at 320x568, 568x320, 390x844 in English, 844x390 and desktop (the board the phone's full width, a near tap reaching a piece under 44 px) and hard thinking in a worker while the page keeps drawing; with it the part `eindbord` (the final board in sight, flag `eindbord`, in all four board games);
home → Ganzenbord: the winter and sea boards and a 3rd and 4th goose offer only OK on the web, a game against the computer goose played to a win by "count yourself" taps (a wrong tap only shows where), the goose chain and the win card, back + keep playing halfway a throw, the Android back button, no voice clip loaded; the layout at 320x568, sideways and on desktop, four geese on the winter and sea boards, a near tap counts and a tap on the next stone does not (`tests/smoke.py ganzen`);
home → Ludo (`tests/smoke.py ludo`): the tile "Ludo / met één dobbelsteen" in Bordspellen with Ludo picked, a 3rd and 4th player and medium offer only OK on the web; two children: two throws that cannot be used keep the turn (three tries), a 6 counted by tapping the die's pips brings a pawn out by real taps and throws again, a pawn picked with its square glowing and dots on the way, a capture by real taps (the other pawn walks back to its yard), taken back and made again, a tap on a pawn that would land on its own pawn says why (not counted); against easy with 2 pawns whole seeded games by real taps with "count yourself" to the child's win, with a take-back, back + keep playing and the Android back button, the win counted as Ludo's (`ludo-cpu-1`); back during the winning walk still ends with the win card; two computers play a whole game; the layout at 320x568, 568x320, 390x844 in English, 844x390, desktop and four players in the full version, every tap area (the die, pawns, the target, the HUD) 44 px or more;
home → Ludo → Pachisi (`tests/smoke.py pachisi`): the mode picked by a tap in the menu, a 3rd and 4th player and medium offer only OK on the web; two children: the shells thrown by a tap and counted by taps (a closed shell does not count), the picked pawn's square glowing with dots on the way, a capture by real taps (the other pawn walks back to the middle), taken back and made again (not counted); against easy with 2 pawns a whole seeded game by real taps with "count yourself" to the child's win, with a take-back, back + keep playing and the Android back button, the win counted as Pachisi's (`cpu-1`); the layout at 320x568, 568x320 and four players in the full version (its board is unchanged since PR #73), every tap area (shells, pawns, the target, the HUD) 44 px or more, no voice clip loaded;
home → Kwartet: 6 and 8 sets and a 4th player offer only OK on the web, a seeded game against two computers (a question that gets "no", the computers' turns slow and visible with speech bubbles, back + keep playing during a question, then won by asking well and counted, "More sets" offers only OK), two children with the pass-the-phone card hiding the cards (also after keep playing); a seeded game against one computer with the pile (5 cards each and 6 on the pile, a "no" makes the pile glow, a tap draws its top card with a card flying into the hand, the computer draws slowly and visibly, back + keep playing while drawing, played to the end with an empty pile); the layout at 320x568, sideways and on desktop with 4, 6 and 8 sets, two to four players and the pile (`tests/smoke.py kwartet`);
home → Slangetje: a locked level offers only OK on the web, counting level 1 and letters level 13 played to the end (a swipe and the arrow pad), the pause card and "keep playing"; also 320x568 and sideways;
home → Kleurplaten (`tests/smoke.py kleuren`): a locked page offers only OK on the web, the sun coloured by tapping, undo, done, "my pictures", kept after a reload; a mirrored new mandala at 320x568, 568x320 and 844x390, every colour 44 px or more (6 a row on upright phones narrower than 425 px); the bins in "my pictures" by real taps (48 px, none on a locked page, clear of the card's middle third, other cards and Ja at 320x568, 390x844 and 844x390; a tap on the card's middle opens the page): the card with the page and Nee focused, Nee keeps it, Ja throws it away (the sun blank again in Pictures), gone after a reload, the last one takes the section with it;
home → Tekenen: a real stroke, undo, mirror mode and stamps locked on the web (only OK), the paint bucket and Gladde lijnen free and by real input (`tekenen_bucket`: a closed square filled inside only with no white halo, undo, the outside to the edges, a raw stroke, both remembered after a reload, a mirrored fill), done, "my drawings", kept after a reload, clear then undo after the autosave, a 4th drawing offers only OK; in the full version 8 mirror lines (a 45-degree copy, by pixel) against 6, a stamp and 44 px targets (colours and tools, upright too) at 320x568, 844x390 and 568x320; a locked device with 4 drawings keeps all 4 after clear and undo; throwing away (`tests/smoke.py tekenen`): 2 drawings by real input, the bin (48 px, on screen) asks "Weggooien?" with the drawing, a double tap deletes nothing, Nee keeps it, Ja throws it away, gone after a reload with the other kept; at the free limit of 3 a bin opens "+" again and a new drawing is kept; the list and card at 320x568, 390x844, 844x390 and in English (Nee first and focused, no bin over its card's middle third, another card or Ja; a tap on the card's centre and near the bin opens the drawing) (screenshots `shots/teken-delete-*`, `shots/kleur-delete-*`);
home → Piano (`tests/smoke.py piano`): a tap sounds (oscillators counted), two fingers hold two keys, a slide plays every key it passes, a black key; a locked song offers only OK on the web and stays on the list; Vader Jacob played along by tapping the glowing key with one wrong key first (the song waits), 3 stars saved and "More songs" (the offer over the list); Listen lights the keys and a tap stops it; the sound setting followed ("Geluid aan" on the piano); the back arrows and the Android back button; the layout at 320x568, 360x740, 568x320, 844x390 (full version, every song open), 390x844 in English and desktop, every key on screen and the coloured keys 44 px from 390 wide, about 42 at 360, 37 at 320; leaving the app stops Listen and lets go of every key; 7-10: the age buttons, its locked songs offer only OK on the web, free play with a window of 8 of the 15 coloured keys, the map and the turn line, the map slid to the top C, the whole Ode played to the end by taps while the window follows (3 stars, "More songs"), the age kept after a reload and back to 4-6; in the full version Für Elise played to the end by taps on 390x844 and 844x390 (all 15 keys in sight, no map) with every lit key of Listen in sight, and the window at 320x568 and 568x320;
home → Drumstel (`tests/smoke.py drums`): the tile in Creatief, a tap sounds (oscillators counted), two fingers hit two pads at once; a locked rhythm offers only OK on the web and stays on the list; Rock (4-6) played to the end by tapping the glowing pad after Begin and the count-in, with one wrong pad first (the rhythm waits), 3 stars saved and "More rhythms" (the offer over the list); Rock (7-10) played on the beat with two fingers at once (at least 2 stars); Listen lights the pads, and the background stops it, sends a rhythm back to Begin and lets go of every pad; the back arrows and the Android back button; the sound setting followed; the layout at 320x568, 390x844 in English, 844x390 (full version), 568x320 and desktop, the pads standing like a drum kit (never the grid there) with the stands drawn, standing on the bottom of the stage, a tap in every pad's corner hitting that pad, every pad on screen, 80 px or more and none overlapping, the strip above the kit;
home → Klok kijken: a locked round offers only OK on the web, a set-the-clock round by dragging the hour hand, a what-time-is-it round with one mistake and its explanation card, a daily-rhythm round, + and -, the hint and "keep playing"; the layout at 320x568 and sideways; Digitaal (`tests/smoke.py klok`): a locked digital tier offers only OK on the web, dig-t1-1 played to the end by real taps with one wrong answer (the card shows both clocks, 2 stars saved), in the full version dig-t2-1 (the digital clock set by real taps on its + and −, to a clock and to words with the clock following, the hint) and dig-t3-1 on the 24-hour clock with 3 stars, analogue and digital agreeing on every question; every kind at 320x568, 390x844 in English, 568x320, 844x390 and desktop, every button 48 px or more; Wekker zetten (`klok_alarm`, `klok_alarm_layouts`): a locked alarm tier offers only OK, alarm-t1-1 in Dutch and English set by real taps on the arrows with one Klaar too early (the card shows the clock and the alarm clock, 2 stars), the alarm ringing, then alarm-t2-2 (a bed) and alarm-t3-2 (the 24-hour alarm clock and the day strip) with the hint and 3 stars, and the layouts at 320x568, 568x320, 844x390 and desktop;
home → Letters: one round of each kind played by taps in Dutch and English (the big letter matches its tile, the word with a gap at the start, the word with a gap inside it, the build word shown for a moment), a gentle wrong tap, a locked tier stays locked, tier 1 shows the build word for a moment and again on a tap on the picture, tiers 2 and 3 the picture only with extra tiles; a round with four-letter words built by real taps with the sound on (every word fills its last slot and finishes, no page errors); the layout at 320x568 and sideways (`tests/smoke.py letters`);
home → Verstoppertje (`tests/smoke.py verstop`): the tile in Puzzels, a locked place (the beach), a locked tier and the random card offer only OK on the web; garden-t1-1 played to the end by real taps with two wrong spots first (each creature peeks out and waves with its hello, then the spot settles back ajar; a second look at a spot is not counted), then the hedgehog (found, it stays in sight), the stars by extra looks saved, the next round (the animal behind another kind of spot), back (the Android back button) + keep playing with the looked spot still ajar, the end of the free part offers only OK and lands on the menu with the save kept, no voice; the layout at 320x568, 390x844 in English, 568x320, 844x390 and desktop for one animal, two animals, look-alikes and the memory question, every spot on screen, 64 px or more and none overlapping; a tier 3 memory round by real taps (a look-alike says what it lacks, every spot closes, the first creature met is asked and answered, no hint shows); the hints at 390x844 and 844x390 (`verstop_hints`): only on the hidden animals' spots (in t3 the look-alikes too, each with its own feature) and inside that spot's button, t1 still and in sight from the start, t2 and t3 coming and going (watched 14 s: each seen and gone, never on a friend's spot), with reduced motion every hint still and in sight, hidden (computed visibility) on a found spot while the other animal's goes on, on an opened look-alike and in the memory question, screenshots `shots/verstop-hint-*`; the pixel matrix of every hint (`verstop_hint_pixels`, numbers in `shots/verstop-hint-pixels.json`);
home → Treintje (`tests/smoke.py treintje`): the tile in Puzzels, 6-7 and 8-10 in the fold offering only OK on the web; a 3-5 puzzle (after the how-to card) laid by real drags with one blocked step first (nothing happens, the line says why) and one take-back by dragging back, the rest by a finger (touch events); a tap on the track takes it back to there; one fast move over station 2 onto station 4 says "Eerst station 3!" and a new puzzle clears that line; the little train rides to the last station, the end card, saved per age with the last age, "Nog een" gives a new puzzle; back + keep playing with the track kept, the Android back button; the layout at 320x568, 390x844 in English (Train Tracks), 568x320, 844x390 and desktop for every age on its biggest board, every square 44 px or more and on screen, a first step by a real drag; a real drag into a fence of a 3-5 puzzle (2 fences) lays nothing, says "Daar staat een hekje." and shakes it (`shots/treintje-fence-*`); a puzzle laid and ridden under the real CSP (no violation, `shots/treintje-csp-*`); with fences in every age (`treintje_walls`, full version): the fences drawn are the puzzle's, each on its side, the checker in the page finds the same way, and one finger that rounds the bends lays the whole railway on the biggest board of 3-5, 6-7 and 8-10 until the train arrives (`shots/treintje-walls-*`); screenshots `shots/treintje-*`;
home → Kangoeroe op de getallenlijn (`tests/smoke.py kangoeroe`): the tile in Leren, a locked tier offers only OK on the web; round t1-1 played to the end by real taps with one wrong answer first (back to the start, the way as dashed arcs, counted once), "how many hops?" by +1 taps to the flag (numbered arcs, +1 greyed there) then the number, "3 + 4" with the pips filling then Hier!, one sum by a tap on the line; 2 stars saved; the next round, the Android back button and "keep playing"; the end of the free part offers only OK and lands on the menu with the save kept; the layout at 320x568, 390x844 in English, 568x320, 844x390 and desktop for tiers 1-3, every button 48 px or more and on screen, 0-100 a window with a map on phones that follows the kangaroo, all of it on desktop;
home → Keukentje (`tests/smoke.py keuken`): the tile in Leren, a locked tier offers only OK on the web (6-7 and 8-10 in the fold); round t1-1 (after the how-to card; the cook greets with the task, "Hoi! We maken ... Wat hebben we nodig?", in its bubble beside it, `shots/keuken-greet-*`) played to the end by real taps with one wrong ingredient first (it bounces back, greyed, counted once, the cook saying "Hmm, <ingredient>? Dat hoort bij ...", `shots/keuken-wrong-*`), the bowls filling one by one, each right one said ("Fijn! Nu hebben we de ...") with the cook bobbing, and the dish ready ("Klaar! Eet smakelijk!", the cook stirring with its hat wobbling, `shots/keuken-ready-*`), later questions without the greeting, 2 stars saved; the next round with two wrong taps (the help glows on what is left), the Android back button and "keep playing" with the bowl kept; the end of the free part offers only OK and lands on the menu with the save kept; no voice; in the full version a 6-7 round (eight pictures, "which dish?" under the cover with one wrong dish first) and an 8-10 round (where from, the steps in order with a later step first, the odd one out) by real taps, each kind asked by the cook with its own question, and a random round saved per tier with the last tier and the how-to card; the layout at 320x568, 390x844 in English (Little Kitchen), 568x320, 844x390 and desktop for every kind of question, every target 48 px or more, on screen and not overlapping, the dish and every bowl or slot inside the kitchen, no label spilling, the cook (48 px or more) and its bubble inside the kitchen covering no picture, bowl, slot, the dish, its name, the back button or each other, the line inside the bubble at the start, after two taps that do not fit (with the help) and after a right "where from?" (its fact), and the four lines pinned from every line of 60 rounds per tier said in every kind's kitchen through the test hook (the two longest, the yeast fact among them, and the two with the longest word, the boerenkoolstamppot lines in Dutch) inside the bubble, covering nothing, with the dish still 48 px or more (`KE_LONG_JS`, `shots/keuken-long-*`); the cook bobbing on a right ingredient and stirring when the dish is ready, and still with reduced motion (`keuken_motion`); t1-1 played by real taps under the real CSP (no violation, `shots/keuken-csp-*`); screenshots `shots/keuken-*`;
home → Winkeltje (`tests/smoke.py winkel`): the tile in Leren, a locked tier (in the fold) offers only OK on the web; round t1-1 (after the how-to card; the shopkeeper greets with the price, "Goedemorgen! Een stuk kaas, dat is € 2.", `shots/winkel-greet-*`) paid by real taps on the purse with one too-few payment first (the missing euro a dashed ghost on the counter, the shopkeeper says "Nog € 1, alsjeblieft.", counted once, a second tap on Betalen counts nothing, a coin more and the price again without a greeting), one euro too many marked by its dot and taken back by a tap on the counter, one coin laid and one taken back by a real drag with the mouse and with a finger (touch events), a drop back on the coin's own button doing nothing, a dot per euro filling, every right payment thanked ("Dank je wel! ... je <thing>!") with the thing in a bag and the shopkeeper bobbing (`shots/winkel-paid-*`); 2 stars saved; the next round, back (the Android back button) + keep playing with the counter kept; one euro too many paid ("Dat is € 1 te veel. Pak die maar terug.", the coin marked), two wrong tries and away in the pause, then "Verder spelen" still shows how to pay; in t1-3 € 3 or € 5 with both of the twos purse's € 1 coins laid marks one € 1 to take back with € 2 ghosts ("Nog € 1, alsjeblieft. Pak eerst € 1 terug en ruil.", `shots/winkel-swap-*`); the end of the free part offers only OK and lands on the menu with the save kept, no voice; in the full version round t2-1 paid exactly by real taps (notes too, the counter's total in Dutch money) with 3 stars, in t1-3 also € 3 or € 5 paid with € 2 coins only ("Dat is € 1 te veel. Kun je het precies betalen?", one € 2 marked, a € 1 ghost, `shots/winkel-overswap-*`); in t2-3 the shopkeeper asking "Kun je betalen met zo min mogelijk munten en briefjes?" up front and the right amount with more pieces answered "Het klopt! Kan het ook met minder munten en briefjes?", an 8-10 change question by real taps on the till counting up from the price (one coin too many first: its pile marked, taken back by a tap; right: "Dat klopt! Dit krijg je terug.") and a budget question (a pair over the budget, then one that fits); the layout at 320x568 in Dutch and English, 390x844 in English (Little Shop, € 2.50), 568x320, 844x390 and desktop for every kind (two things too) with the counter as full as it gets, every coin, note, pile, thing and button 48 px or more, on screen and not covered, the shopkeeper and its bubble on screen, overlapping no coin, ghost, thing or button, the line inside the bubble, and per kind a short payment with as many piles as can lie there, every ghost in sight on the counter; the shopkeeper bobbing on a right payment and still (the bag too) with reduced motion (`winkel_motion`); a question paid by taps and a drag under the real CSP (`shots/winkel-csp-*`); screenshots `shots/winkel-*`;
home → Kleurenkermis (`tests/smoke.py kermis`): the tile in Leren; 6-7, 8-10, the race and random rounds in the fold offering only OK on the web; round t1-1 alone (after the how-to card; the chameleon greets "Hoi! Klopt deze kleur?") by real taps with one wrong answer first (greyed, counted once, "Kijk nog eens", the other one glows, the thing keeps its colour), after each right answer the thing turning to its own colour (`--kk-ink`), 2 stars saved; the next round, back (the Android back button) + keep playing; the end of the free part offers only OK and lands on the menu with the save kept; Met 2 picked by a real tap: two corners (bottom left, top right turned round), the sign twice, the turn going from corner to corner and a tap in the other corner counting nothing; in the full version t1-1, t2-1 and t3-1 alone by real taps (t3 with the word's colour first: "Dat is wat er staat"), a random round counted per tier, a race alone where the turtle taps by itself ("Het schildpadje was het eerst!"), the child is "Jij" ("Jij was het eerst!") and the app going to the background stops the race with the score kept; a race of two by real multi-touch (two fingers in one touchStart: the right one wins the star, "Maan was het eerst!", the other corner pauses quietly with no point lost; a wrong Ja/Nee alone pauses only that corner and puts it out of the question, its right tap counts nothing; back + Verder spelen in the middle keeps the question as it was; both wrong at once: nobody gets the star, the answer shown in both corners), played to the end with both placed on a cheerful card and no stars saved; a saved 3 or 4 players opening with Met 2 and two corners (`kermis_players`); alone (Ja/Nee and the four colours), two taking turns, two racing and one racing the turtle at 320x568, 390x844 in English (Colour Fair), 568x320, 844x390 and desktop, every target 48 px or more, on screen and not overlapping, the sign (and its turned copy) inside the stall, the longest colour word inside its sign, the chameleon and its bubble inside the stall with the line inside the bubble; t1-1 by real taps under the real CSP (`shots/kermis-csp-*`); with `kermis-eigen` and `kermis-meer` on (`kermis_eigen`): flags off one question for both, on a race of two where each corner has its own thing (16 different), the sign naming each child's own, Zon's answer tapped by Maan counting as her wrong tap, both out lighting each their own answer, the race to its end card, tier 3 never the same word at once, Rustig together in turns from each child's own half, and round 1 twice bringing other things (`shots/kermis-eigen-*`); screenshots `shots/kermis-*`;
home → Kaartpuzzel (`tests/smoke.py kaart`): the tile in Leren, the menu on the device's own country (Nederland on nl-NL, the United States on en-US, the United Kingdom on en-GB, none on nl-BE and de-DE), "Ander land…" picking another (kept after a reload), a locked round offers only OK on the web; nl-t1-1 played to the end by real input (a wrong drop on another province's place bounces, counts once and makes the piece's place glow after two, mouse drags, a finger drag with the piece above the finger, tap-tap), 2 stars saved, the next round, back + keep playing, the end of the free part offers only OK; "Waar ligt…?" on the continents with two wrong taps (the right one glows) and the rest by real taps; the layout at 320x568, 390x844 in English, 568x320, 844x390 and desktop for a puzzle, "where is", the capitals and the whole puzzle without lines, pieces 64 px and buttons 44 px or more on screen, the magnifier only for the US and Europe on phones (on from the start for the smallest states at 320 px), a real tap on a state's centre at 320 px finds it;
home → Egeltje (`tests/smoke.py doolhof`): the tile in Leren, a locked tier offers only OK on the web, the alphabet a-e played to the end by real input (a swipe, the arrow pad and the arrow keys) with a wrong letter bumped (it stays, one mistake, 2 stars saved) and a crow walked into (it flutters off, the hedgehog stays, nothing lost, the next step walks on), no frames while the garden waits, back + keep playing (nothing moves before a step), the Android back button, the end of the free part ("More rounds" offers only OK over the list); the layout at 390x844 in Dutch and English, 320x568, 844x390, 568x320 and desktop, the arrows 48 px or more;
home → Papegaai (`tests/smoke.py papegaai`, Chromium's fake microphone: `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`): the tile in Creatief; a voice before any recording asks for one; the first press shows the why card, then the parental gate (cancelling either asks no microphone), after the gate the system is asked once and the microphone closed again; a held recording said back and Gewoon, Muis and Beer played (sources counted); a locked voice offers only OK on the web; a tap records until the 10 s cap; the back arrow, the background and the Android back button (also mid-recording) drop the recording and close the microphone; a voice tapped while recording does nothing; a passed gate with the system answering 'prompt' goes through the card and the gate again, with 'granted' it records at once; a refused microphone (also after a reload, without the gate again) and none at all give the calm card and the rest of the app works; the layout at 320x568, 390x844 in English, 568x320, 844x390 (full version: the other voices played, the choir three sources) and desktop, every button 64 px or more, on screen and not overlapping;
home → Bubbels, 5 shots on
desktop and 390x844 in Dutch and in English, settings and the language switch, the free-tier
offer, a returning player, a sideways 844x390 check, screenshots in `shots/`;
the offers: Bubbels level 10 ended for real on the game screen (`window.__bubbels.clear()`), then every way out of the offer (the web's OK; in a stand-in app Later, the gate cancelled or failed, the store cancelled, an error, pending, a restore that finds nothing, a purchase) lands on the level list with level 10 saved and 11 locked or, once bought, open; the pause button on a finished board without its card leads there too; the same OK at the end of the free part of Dogudoku, Picturedoku, Slangetje, Klok kijken and Letters lands on their list with the save kept, and a locked part in Vier, Dammen, Tijgers en geitjes, Ganzenbord, Ludo, Kleurplaten and Tekenen leaves the player where they were (`tests/smoke.py offers`, Bubbels alone with `tests/smoke.py bubbels`);
the store links, the home layout and the menus (`tests/smoke.py store`): Google Play and "App Store: coming soon" on the home screen, Plannen and Roadmap at 390, 320 (Dutch and English), 568x320, tablets upright (600x960, 768x1024, 820x1180, 900x1200) and sideways (960x600, 1024x768, 1180x820) and desktop, 44 px or more and no sideways scroll (on the home screen every tile in sight), the home link only after the parental gate (cancelled: nothing opens), and none of them in a stand-in app; every game's first screen and the settings at 320x568 (Dutch and English) and 390x844 with the back button 60 px (never squeezed by a long title) and Bubbels' "Willekeurig" 48 px tall; the home sections in the order Leren, Puzzels, Bordspellen, Creatief, Actie, every game screen in its tile's group, the chosen option and the next level bordered in the group's accent, and every menu button (the fold opened too) 48 px or more, all under the real CSP (any violation fails); Piano's and Drumstel's bar 100 px or less at 320x568 in Dutch and English with every song and rhythm (`piano_bars`, `drums_bars`); the home screen calm at 390x844 and 844x390 (`home_calm`): no `#home-bg` canvas (the floating bubbles of 1.0 are gone, Mark 23 Nov 2026) and no animation frames while it is shown, after loading and after a game and back;
the website's unlock code (`tests/smoke.py unlock`, see `docs/how-to/run-and-test.md`);
Mark's batch 1 of 1 Dec 2026 (issue #136), each by real touch at 390x844 and its layouts at 320x568, 390x844 in English, 568x320, 844x390, the tablets 768x1024 (under the real CSP) and 1024x768, and desktop (`tests/smoke.py blokken`, `mollen`, `sps`, `kralen`; screenshots `shots/<id>-*`): Blokkenregen (the tile in Actie, the older ages in the fold offering only OK; a tap turns, a finger slides, a swipe down drops, the shape falls a row a second and stops on the menu, played to its rows by fingers and the buttons, a full well emptied gently with play going on, the end card and save, back + keep playing); Mollentuin (the tile in Puzzels; the first tap safe and opening an area, a held finger puts up a sign, the spade takes it away, the sign tool, a mole that only peeks and keeps its sign, the rest by taps, the end card and save, back + keep playing); Steen, papier, schaar (the tile in Bordspellen, the rules picture, 5 games and the owl and frog in the fold; the count, a win with its picture and a big star on the winning hand, a tie, a loss, the match won 2-1, saved, "Meteen" showing at once); Kralenketting (the tile in Leren; a wrong bead dragged onto the place rolls back, the right one dropped off the string goes back and onto the place fills it with brackets, a wrong tap makes the right bead glow, the end card and save, back + keep playing, the end of the free part offering only OK).
Verf mengen (`tests/smoke.py verf`; screenshots `shots/verf-*`): the tile in Creatief, 6-7, 8-10, the studio and the random card in the fold offering only OK on the web; t1-1 after the how-to card by a real drag onto the palette (a drop let go beside it does nothing) and a tap, the colour named under the palette and in the live line; a goal card with one pair that is not it (named, counted once, wiped, the right pots glowing), then the right pair and the picture coloured in; the end card (2 stars) and save, Patronen on (saved, marks on the paint), back + keep playing, the Android back button, the end of the free part offering only OK; in the full version a 6-7 target drop by drop (a pot that does not belong, Eentje terug, the meter to Raak!), a full palette, Schoonmaken and the tip, 8-10 tertiary, brown and wheel with an option that is not it, the studio naming and ringing each mix; axe on every play screen; every kind at 320x568, 390x844 in English, 844x390, 568x320, 768x1024 (under the real CSP) and desktop with every pot and option 48 px or more, on screen and clear of the card and palette, nothing out of the card, no sideways scroll.
home → Woordzoeker (`tests/smoke.py woordzoeker`): the tile in Puzzels, 6-7 and older and the random card in the fold offering only OK on the web; t1-1 (after the how-to card; words across and down, the word list under the grid with a box per letter) by real finger drags: one drag that finds nothing (not counted), a picture tapped to show its word, a word dragged from its last letter to its first, one word by two taps, Help (the first letter, then the whole word), the found word's capsule and the clue's tick, the live line saying the word and how many are left, the end card with 2 stars by the help asked, saved, back + keep searching; the keyboard alone finds a word (arrows and Enter); t1-5 with its card about the diagonal word (once) and that word by a real drag; in the full version a 9-10 puzzle found by the test hook and a last real diagonal drag; the layout at 320x568, 390x844 in English, 844x390 and desktop for every age, every letter cell and clue on screen and not overlapping, the word list under the grid upright and beside it sideways, the clues 48 px or more; t1-2 after "Volgende" shares no word with t1-1; with `woordzoeker-groter` on (`tests/smoke.py woordzoeker-groter`) the same layouts plus 568x320, 360x640, 736x414 and 710x390, 4-5's pictures 64 px or more upright (36 sideways) and every shown letter inside its box.
the four games of 1 Dec 2026 (`tests/smoke.py batch2`, or `disco`, `dj`, `afval`, `schenken` alone; Beweegdisco with `tests/smoke.py beweeg`: the tile in Actie, the long session and a locked song offering only OK, Start after the how-to card with the music and the dots counting, the small skip, pause and play, back + keep moving, the background pausing with the context asleep, a whole session from Start to the happy end card with no tap at all (played fast through the test hook) with every move and every preview seen, no stars, the calm mode without jumps, and four sizes; each at 390x844 under the real CSP by real taps and drags, then at 390x844, 320x568, 768x1024 in English and 844x390 with every button 48 px or more (glasses 44) and on screen, screenshots `shots/disco-*`, `dj-*`, `afval-*`, `schenken-*`): Disco (a song by a tap, the floor changing on the beat, a move for all three and the next move of one dancer, the lights and the confetti, a locked song offering only OK and stopping the music, play restarting the last song, the background stopping the music with the audio context asleep, back home stopping it); DJ-set (two pads in step, the same pad off, a locked loop offering only OK, a volume and the tempo by real drags, a set recorded by real taps, saved as a text that parses, all off, the set played back turning the same pads on, the background stopping everything; every volume slider 90 px long or more); Afval sorteren (the tile in Leren, the locked tiers in the fold offering only OK, t1-1 with a wrong bin (greyed, named, counted once), the glow after two, the right bin by a real drag saying why, a drop beside the bins counting nothing, back + keep playing, 2 stars saved, the end of the free part offering only OK; t1, t2 and t3 at every size with a real drag; `afval_meer`: with its release flag off the six free rounds ask the eight things of before, with it on all 22 things for 3-5, every free round played by real taps so each of the 22 is on screen with its drawing, in Dutch and English, `shots/afval-meer-*`); Limonade (the tile in Puzzels, a locked tier offering only OK, a pour and undo by real taps, the animals at the table one per kind of the level and aria-hidden, t1-1 solved by real taps along the solver's way with a pour onto another colour on the way saying why, changing nothing and making every animal curious, each finished glass flying to the animal that loves it which drinks it and says mmm with the glasses unchanged, the straws on, every animal cheering and the party on the win card, stars saved, the next level with other kinds, back + keep playing; the same with reduced motion: no flying glass and no running animation, the faces still changing; t1-1, t1-12, t2-12 and t3-12 at every size with a pour by real taps and the table on screen over nothing, t1-12 and t3-12 played to the party and the win card with its buttons on screen). Limonade's menu levels (seed and kinds) come from `tools/gen-schenken.mjs` into `web/games/schenken/levels.js`, never by hand; the curve and the colour-blind check are in `tests/schenken.test.js`.
CI runs both on every PR (the smoke test in parallel shards, `tests/smoke.py --shard k/n`, summed up by
the one `smoke` job; a new part goes into `FULL_RUN`). A win card that offers the full version shows the
offer over the game's list (`shell.show(<list>)`, then the offer), never over the finished board. Look at the screenshots before claiming something looks
right. The test hook `window.__bubbels` only exists with `?test` in the address; so does the web
code's test key (`window.__baziboUnlockTestKey`, `__baziboUnlockTestRevoked`, set by the smoke
test's init script, never by a link).

**Apps:** `. ~/.local/opt/android-env.sh`, then `npx cap sync` after every change in `web/`
(the copies inside `android/` and `ios/` are gitignored). Run `cd android && ./gradlew
assemblePlayDebug` for an APK (two flavours: `play`, the Google Play app, `bundlePlayRelease` for Play;
`partner`, the APK for a hardware partner's devices without Google Play with the full version built in,
only through `tools/build-partner-apk.sh` and `.github/workflows/partner-apk.yml`, which make a draft
release in the private repo MWest2020/bazibo-partner-releases; only Mark publishes one, after the
contract and the payment; never an agent on its own: [partner APK](docs/how-to/partner-apk.md)). The Play
build stays byte for byte as it was; `web/js/partner-build.js` is null in everything else we ship
(`tools/check-no-test-build.mjs`). There is no emulator or Mac here; purchases are tested on the Play
internal track or in TestFlight. Never create, print or commit a signing key: the upload key and
its properties file live in `~/.config/bubbels/` (backup in OpenBao; the partner key made on Mark's word
of 9 Dec 2026 beside it, `partner-release.jks`, backup `kv/bubbels/partner-release`), `build.gradle` reads them
from `$BUBBELS_KEYSTORE_PROPERTIES` or that path, and `*.jks` / `keystore.properties` are
gitignored. The Android back button: `web/js/back.js` decides, `main.js` wires it (apps only).
Backup: `android/app/src/main/res/xml/backup_rules.xml` (Android 6-11) and
`data_extraction_rules.xml` (12+, cloud backup and device transfer) must keep including the
`sharedpref` domain, where Capacitor Preferences keeps the save; `tests/native.test.js` checks it.

**Release and CI:** `.github/workflows/ci.yml` runs `npm test`, the completability check
(`node tools/check-completability.mjs`), the Playwright smoke test and a fastlane check on every push
and PR, puts a preview of every PR on `<branch>.bazibo-accept.pages.dev` (a comment on the PR links
it), and after the tests on `main` deploys `web/` to the acceptance site https://bazibo-accept.pages.dev.
Both are **test builds** (Mark, 5 Dec 2026: everything unlocked for testers, with a badge
"Testversie: alles ontgrendeld" under the home screen and in Settings, and a Settings toggle that
locks it again to test the offer): `tools/stage-accept.sh` swaps `web/js/test-build.js` (`TEST_BUILD
= null`, what every build that ships carries) for `tools/test-build.on.js`, and `web/js/test-unlock.js`
opens it only on the acceptance hosts and never in the app. Production and the store apps never get
it: `tools/check-no-test-build.mjs` runs in `npm test`, in ci.yml, in the fastlane build lanes and in
ios.yml after `cap sync`. Never stage it anywhere else, never make it settable by an address or a
setting ([test links](docs/how-to/test-links.md)). After a merge the branch is deleted (repo setting)
and `preview-cleanup.yml` deletes its Cloudflare preview deployments.
Production (bazibo.nl through the branch `production` and Plesk, and the Cloudflare Pages project
`bazibo-prod`) only through `.github/workflows/promote.yml` on Mark's word
([web release](docs/how-to/web-release.md)). Store releases go through the lanes in
`fastlane/Fastfile` (table in `docs/release.md`, section 6); store texts and images stay in
`store/`, `tools/store-to-fastlane.mjs` converts them and `npm test` checks the store limits.
Push over SSH (`git@github.com:MWest2020/bazibo.git`): the gh token cannot push workflow files.

**Social posts** (Mark, 2 Dec 2026): after each promote with changes parents can see, `npm run social`
(`tools/social/`) shoots the named games on the acceptance site and makes the Instagram post in the
kit's style (one image or a carousel of 2-3, 1080x1350) with a draft `caption.md`, into the
gitignored `tools/social/out/`. Mark posts it by hand; talk to parents, no hype, no pressure to buy,
only our own art and screenshots, never real children ([social post](docs/how-to/social-post.md)).

**When you change things:** Dogudoku's rules go in `web/games/dogudoku/rules.js` with a test;
puzzles only through `npm run puzzles` (`tools/gen-dogudoku.mjs`; `npm test` fails if
`puzzles.json` differs from what it generates, or if a puzzle has more than one solution). Its
dogs must never look like cats (floppy or rounded ears only). Both doku games are always
finishable (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): a picture or puppy can break
no rule and still not be the one solution's, and with the hints used up nothing said what to take
away. When no rule is broken but a square has nothing left (Picturedoku, `stuckCells`) or a row,
column or colour that needs a puppy has no free square (Dogudoku, `stuckMarks`: crosses count),
the marks to take away get an orange ring (Picturedoku: the pictures that are not the solution's;
Dogudoku: the puppies that are not, and every cross in a shut row, column or colour, so crossing
a row never points at the solution's square for free), the line (dark orange, not the clash's red)
says to take them away, and the cells' labels say so too. The proofs are
`tests/picturedoku.solvable.test.js` and `tests/dogudoku.solvable.test.js`: every committed and
random puzzle played to the win by the game's own taps, random children with the ring checked
exactly on every move, and a child who only keeps the rules always ending at the win or the ring.
Picturedoku the same way:
`web/games/picturedoku/rules.js` with a test, what a tap does in `input.js` with a test (a picture
tap never changes a filled square the child did not just choose), puzzles through `tools/gen-picturedoku.mjs` (also
`npm run puzzles`; every puzzle unique and solvable with singles only); its pictures must stay
different by shape and colour. Grid rules go in `web/games/bubbels/grid.js` with a test. Level changes go through
`tools/gen-levels.mjs`, not by hand-editing the JSON. The generators themselves live in
`web/games/<id>/generate.js` and serve both the tools and random play in the full version
(`web/js/random.js`); keep a tool's output byte for byte the same when you change one, and keep
`tests/random.test.js` green (200 seeds per tier). After changing anything under `web/`, run
`npm run stamp`: it writes a content hash into `VERSION` in `web/sw.js` so installed copies update.
`npm test` fails if you forget, or if a new file is missing from the service worker's `ASSETS`.
Once per clone, `tools/git-setup.sh`: a merge driver (`tools/merge-sw.mjs`, named in `.gitattributes`) merges
`web/sw.js` without its stamp, so merging main into a branch no longer conflicts on VERSION and HASHES
(only on real changes to the worker or its `ASSETS`); its post-merge hook restamps, commit that. GitHub and CI
merge it as plain text, and nothing about what ships changes.
A new version reaches returning visitors without a second reload: the worker caches past the HTTP
cache, takes over and, once activated, posts `bazibo-updated`; `main.js` reloads at a calm moment
only (the home screen with no card open; never in a game, Settings or a card, never while a code is
checked or waits to be), and a visible page too old to answer within 3 s is reloaded by the worker,
its `#unlock=` carried as `?unlock=` (`tests/sw.test.js`, smoke `sw_update`). Never await a reload
inside `activate`: the browser holds every fetch until it settles. Keep that handshake when you touch `sw.js`.
Vier op een rij: rules in `web/games/vier/rules.js`, the computer in `ai.js` (pure, seeded in the
tests: hard and medium never miss a win or a block, easy loses often to a simple strategy, every
level plays only legal moves). Never call it "Connect Four" and never use its blue frame with red
and yellow discs. Win counters go through `recordStars` (they only go up).
Spike "Samen op twee telefoons" (Mark, 26 Nov 2026; `docs/design/coop-qr-webrtc.md`): two phones in
one room over WebRTC, signalled by two QR codes, only with `?test&coop` in the address. No server,
no STUN or TURN (`iceServers: []`; `tests/vier-coop.test.js` fails on any other), nothing saved.
The code is untrusted (`coop-codec.js` `decodeSignal`: only local host candidates, every field
checked); only moves travel, judged by both phones (`coop-proto.js`); everything closes on leaving
and in the background (`coop.js`). Two browsers play it in `tests/coop.py` (own network namespace,
no internet; not in CI yet).
Paartjes (Memory, id `memory`): never call it "Memory" on screen (a Ravensburger trademark). Rules in
`web/games/memory/rules.js` (pure, tested: a deal has every picture exactly twice, a pair keeps the
turn, a miss waits for `hide` and passes the turn, most pairs wins, `starsFor` counts turns and
never time, `bestGrid` turns the grid to fit). The computer in `ai.js` (pure, seeded in the tests:
only legal cards, every game ends, a child who remembers beats it in at least 85% of games and one
who remembers a third of the cards in at least 30%); keep it gentle. Cards in `art.js`: every set
needs at least as many pictures as the biggest board has pairs, each different by shape and colour
within its set, with a name `memory.pic.<id>` in both languages. Free: 2×3 and 3×4 with the fruit;
the full version adds 4×4, 4×5 and the picture-book and shapes cards.
Legpuzzel (jigsaw): geometry and rules in `web/games/legpuzzel/rules.js` (pure, tested: neighbouring
pieces fit, the border is straight, an outline stays inside its drawing, the layout fits board
and tray on every screen with a piece of 44 px or more with its tabs, the scatter stays on the
tray, a piece snaps only near its own place, the magnifier's view never shows past the stage).
Ages per size are in `SIZES` (Mark, 17 Nov 2026: 9 pieces 3+, 16 4+, 25 5+, 30 6+, 48 7+, 60 9+;
nothing for two-year-olds). Sizes that left the menu (`RETIRED_SIZES`: 4, 6, 12, 20) keep their
ticks in the save, unseen; a saved last size that is gone opens on 9 (`knownSize`). Pieces under 56 px get the magnifier (`zoomFor`): the board and the pieces live in one layer
(`#legpuzzel-world`) that is scaled and moved; positions stay in stage units, only the pointer is
converted (`toWorld`), so never put page coordinates into `game.pos`. Pictures in `pictures.js`: whole scenes so every
piece shows something, no `id`s or `url(#)` (they go into a canvas through a `data:` URL, which
the CSP allows; `blob:` is not allowed). The pieces are canvases moved with transforms; keep
dragging free of redraws. Free: 9, 16 and 25 pieces with the first three pictures; the full version
adds 30, 48 and 60 pieces and five more pictures.
Dammen: rules in `web/games/dammen/rules.js` (pure, with a test for every rule: compulsory capture,
men capturing backwards, multi-captures that must go on, crowning only when a move ends on the far
row, one-step kings on 8×8, flying kings and "take the most" on 10×10, a draw by repetition or by
`QUIET_LIMIT` king moves, and a player who cannot move loses). The computer in `ai.js` (pure,
seeded in the tests; easy loses most games to a child who looks one move ahead, medium and hard
never give a piece away for nothing); medium and hard search with a node budget in
`ai-worker.js`, and on the page with `PAGE_NODES` when a worker cannot start, so the screen never
freezes. A tap goes to the nearest square that can be tapped right now (the 10×10 squares are
under 44 px on a phone). Free: 8×8, together or against easy; the full version adds medium, hard
and 10×10. Puppies keep floppy ears, kittens pointy ones.
Tijgers en geitjes (Bagh-Chal, id `baghchal`): the traditional Nepali game (public domain). Rules in
`web/games/baghchal/rules.js` (pure, source cited there: Wikipedia's "Bagh-Chal"; tested: the lines
(diagonals only where row + col is even), placing one goat a turn with goats walking only after all
20, tiger steps and single jumps (no multi-jumps, never compulsory, also while placing), 5 captures
win for the tigers, a trapped set of tigers wins for the goats, goats that cannot move lose, a draw
on the third repetition or after `QUIET_LIMIT` plies without a capture, 200 seeded games that all
end). The computer in `ai.js` (pure, seeded in the tests; plays either side; easy loses often to a
sensible child on both sides, medium and hard never leave a goat to be taken for nothing as the
goats and never let a free goat go as the tigers); medium and hard search with a node budget in
`ai-worker.js` through Dammen's `think.js`, on the page with `PAGE_NODES` when a worker cannot
start. Keep it gentle: a captured goat is never eaten or hurt, it hops off to the meadow and
sleeps; tigers stay friendly cartoons (round ears, a smile, no teeth or claws); no timers. Free:
together and easy on both sides (`meta.freeLevels`); the full version adds medium and hard. Saved:
wins per side and level (`cpu-<side>-<level>`) and the last setup.
Schaken (Chess, id `schaak`): public domain. Rules in `web/games/schaak/rules.js` after the FIDE
Laws of Chess (pure, tested: every piece, check, pins, mate, stalemate, castling with all its
conditions, en passant (also the pin along the row), promotion to any of four, the draws, and perft
against the known numbers for the start position (depth 4), Kiwipete (depth 3) and three more
positions; keep perft green after any change). The draws are automatic so a game always ends: the
third repetition (`positionKey`, an en passant square only when the capture is possible), 50 moves
each without a capture or pawn move (`FIFTY_PLIES`), too little material to mate. The board is
index 0 = a8 .. 63 = h1, white (player 1) at the bottom; against the computer the child is white.
The computer in `ai.js` (pure, seeded in the tests: only legal moves, medium and hard find a mate in
one and never leave the queen hanging, a simple greedy player beats easy in most games, every game
ends); medium and hard search with a node budget and `THINK_MS` in `ai-worker.js` through Dammen's
`think.js` (a FEN and the repetition keys go in), on the page with `PAGE_NODES` when a worker cannot
start. Only legal targets glow (a dot, a ring for a capture, en passant too); a promotion asks with
the queen first. Squares are 38 px at 320: with a piece picked up a tap inside a square is that
square (never a snap to a neighbouring target, so no accidental move); only picking a piece up, or
a tap on the frame, snaps within `TOUCH_REACH` (`resolveTap`, tested). The pieces in `art.js` keep the classic shapes (children learn the real pieces); no clocks.
Free: together and easy with its hint (`meta.freeLevels`); the full version adds medium and hard.
Saved: wins per level (`cpu-<level>`) and the last setup.
Ganzenbord: rules in `web/games/ganzen/rules.js` (pure, tested with a seeded die: every special
square, the goose chain, the bounce at 63, waiting in the inn, the well and the prison, 200 whole
games that always end). The well and prison follow the classic rule (wait until another goose
lands there and takes your place) made kind: never more than `WAIT_TURNS` (2) missed turns. One
die, no special first throws; 58 is "lost in the woods" (back to the start), never "death"; geese
may share a square. The board is our own, drawn in code: 64 round stepping stones on a winding path
(a rounded spiral to a pond in the middle; `board.js`, pure and tested: a step apart, clear space
between all stones, round tap areas of 44 px or more) over a landscape per board (`scene.js`: the
meadow, winter, the sea); never copy a publisher's board. No voice in this game (Mark, 13 Nov: the child does not like the
robot voice): "count yourself" is visual only (the square to tap glows, the count pops up big),
and the only sounds are the shell's effects, which follow the sound setting. Free: the classic
board with 2 players; the full version adds 3-4 players and the winter and sea boards.
Ludo (id `pachisi`, kept so saves, transfer codes and older app versions keep working; never rename
it): one race game in two modes, played by `pachisi.js` through `modes.js` (pure: each mode's rules,
geometry, board, computer and what the child counts); Ludo is the default, Pachisi the second mode,
picked in the game's menu (`setup.mode`; a setup saved without a mode opens Ludo). Mark (19 Nov 2026,
after playtesting Pachisi): the main game is Ludo, with the rules Dutch children know. "Ludo" is a
generic public-domain name and may be used; never use the names "Mens erger je niet", "Mensch
ärgere Dich nicht" or "Parcheesi" anywhere (code, strings, store texts), and never copy a
publisher's board or artwork (no yellow board with round holes, no red/yellow/green/blue corners).
Players are Zon, Maan, Ster, Lotus (Sun, Moon, Star, Lotus) in both modes: beehive pawns in saffron,
violet, teal and rose, each with its own symbol (`art.js`).
Ludo: rules in `web/games/pachisi/ludo-rules.js` (pure, source cited there: Wikipedia's "Ludo",
played the way Dutch families play; tested in `tests/ludo.test.js`: a cross of 40 squares on an
11×11 grid with 4 home squares per player and a free middle, every step a neighbour, starts 10
apart; one die; only a 6 brings a pawn onto its start square and throws again; a 6 must bring a
pawn out when the yard has pawns and the start square is free of your own (Schmidt's official
rules and Wikipedia NL); while pawns wait in the yard, your own pawn on the start square must move
first whenever it can (`whyNot` 'clear', also on the throw right after it came out); every 6 throws
again (no three-sixes rule); three tries (`TRIES`) only when no pawn can move at all (`canMoveAtAll`:
all in the yard, or only pawns in the home squares that cannot move up; one that can means one
ordinary throw);
landing on an opponent sends it to its yard, no safe squares (start squares neither); never onto
your own pawn (walking past is fine; no blockades); the home squares need an exact throw; a throw
nobody can use is lost; 200 seeded games with 2-4 players and 2 or 4 pawns all end, never two pawns
on one square; `MAX_THROWS` as the fallback). The board in `ludo-art.js`: our own, rounded squares
on a pale sky, soft yards with nests, a flower in the middle. The die: one face with tappable pips;
"Zelf tellen" taps the pips (a tap anywhere on the die counts the nearest pip not counted yet).
The computer in `ludo-ai.js` (pure, seeded: only legal moves; easy picks at random and takes a
capture only now and then, so a sensible child wins at least 3 in 4 games with 4 pawns; medium
weighs captures, the home squares, a new pawn out, danger (a pawn 1-6 behind) and progress, and
beats easy in at least 70 of 100). Saved wins: `ludo-cpu-<level>`.
Pachisi (mode `pachisi`): the traditional race game from India (public domain), our own version made
for children. Our board is an
Indian-inspired cloth drawn in code (`art.js`: madder cloth, gold stitching, cream squares, saffron
castles with the stitched cross, paisleys, a lotus on the Charkoni). Rules in `web/games/pachisi/rules.js` (pure, source cited there: Wikipedia's "Pachisi";
tested: the 3×8 arms round the Charkoni, the 84-step path down the own middle column, round
counter-clockwise and back up, the 12 castles (the 25-from-home one too), the six-shell table
(2-6 open shells = 2-6 steps, 1 open = 10, none = 25; 6, 10 and 25 throw again), captures outside a
castle sending every opponent pawn there back, no landing on a castle an opponent holds, a lost
throw, the win, 200 seeded games with 2-4 players and 2 or 4 pawns that all end). Made simpler for
children, each in `rules.js`: a pawn leaves the Charkoni with any throw (no grace needed); coming
home needs no exact throw; a usable throw must be used; no extra throw for a capture; no
partnerships; 2 pawns each as a short game besides the traditional 4; after `MAX_THROWS` the
player furthest along wins (never reached in the tests). "Zelf tellen": the child taps
the open shells one by one (a closed one only wiggles). The computer in `ai.js` (pure, seeded
in the tests: only legal moves; easy picks at random and takes a capture only now and then, so a
sensible child wins at least 3 in 4 games with 4 pawns; medium weighs captures, home, castles and
danger and beats easy in at least 80 of 100). Saved wins: `cpu-<level>` (its keys from before Ludo).
Both modes: keep it calm: a captured pawn walks back and starts again, nothing is beaten; no timers,
no voice. After the count the steps show; a tap on a glowing pawn makes its target square glow with
dots on the way, a tap there walks it with the count on every square; with one possible move it is
picked already. The squares are small on a phone (Pachisi 12-20 px), so taps go to the nearest thing
that can be tapped now (`buildHits`/`pickHit`, pure and tested for both modes: each movable pawn
where the mode's `pawnSpots` draws it, so two pawns on one square are two hits; the selected pawn's
glowing target wins over a pawn standing on or next to it; a second tap on the selected pawn switches
to one beside it on the same square; invisible buttons of `MIN_HIT` 44 px or more for the keyboard and
screen readers). The smoke test taps where a pawn is drawn, never a hit centre. Inline `style`
attributes are blocked by the CSP: position things through `el.style`, never in an HTML string.
Take-back: the child's last move with the same throw. Free (both modes): two players (a child
against easy, or two children) with 2 or 4 pawns; the full version adds a 3rd and 4th player and
medium. Saved: wins against the computer per mode and level and the last setup (with its mode).
Kwartet: rules in `web/games/kwartet/rules.js` (pure, tested: every card dealt once, asking only
for a missing card of a set you hold and only someone with cards, a yes keeps the turn and a no
passes it round the table, a whole set is laid down at once (also after the deal), players without
cards are skipped, most kwartetten wins). Two players play with a pile (Mark, 17 Nov 2026: without
one every question gets a yes): `handSize` cards each (5, 6, 7 for 4, 6, 8 sets), the rest face
down; a no means `draw` (the top card; the very card asked for keeps the turn), a hand that runs
empty takes a card from the pile at once, an empty pile just passes the turn. Three or four players
share every card, no pile. The computers in `ai.js` use only what the table saw (never hidden cards
or the pile: who asked for what, who gave what, who said no, a lucky draw), remember it only now and
then, and stay gentle: 200 seeded games check that every ask is legal, every game ends, an attentive
child wins or shares at least 95 of 200 against two computers and 115 of 200 against one with the
pile. Sets in `art.js`: four cards each, each picture unique, a name and an ask
form (`kwartet.card.<id>`, `kwartet.the.<id>`: "de appel", "het lieveheersbeestje") in both
languages; long Dutch names get a soft hyphen. With more than one child the hands stay hidden
between turns (the pass card); never show one child's cards to the next (a child who draws sees
the new card until the pass card, the card is not named in the status). Free: 4 sets, up to 3
players; the full version adds 6 and 8 sets and a 4th player.
Slangetje: rules in `web/games/slang/rules.js` (pure; `pathDirection` is the path finder the tests
and the smoke test play with), 30 levels in `levels.json` (`size` is [short, long]; walls are
given for the upright board and turned on a sideways one). `npm test` plays every level to the
end in both languages and orientations; a new level or word must pass that. The youngest tiers
must never be losable (wrap-around, no bump into yourself, no walls). `WORDS` is the first eleven
plus `MORE_WORDS`, ids from the word bank (`letters/bank.js`, in capitals, at most 7 letters, no
lange ij); the random rounds pick by length (`WORDS_BY_TIER`: up to 4 letters for the youngest, up
to 6, then all), and `tests/slang.solvable.test.js` eats every word up. That file is also the
always-finishable proof (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): every level
and `SOLVABLE_SEEDS` random rounds per kind and tier on every board eaten up (the oldest tier by a
guide that keeps its tail in reach), and random children on all of them: the next thing always on
the board where the head can get to it, and every round ending, won or bumped (the try-again card).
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
Throwing away (Mark, 24 Nov 2026): Tekenen's "my drawings" and Kleurplaten's "my pictures" give each
picture a small separate bin of 48 px on its corner (`withTrash`), hanging out below the card into
the wider row gap of `.keep-grid` and a little to the right, so the card's middle third (88 px cards
at 320 wide) stays free for opening it and the bin never reaches the next card; it asks a short
card with the picture, "Weggooien?" and big Nee / Ja (`askThrowAway`): Nee first, where a second
tap on the bin lands, and focused, so a second or held Enter only closes the card; "Ja" does
nothing in its first `THROW_AWAY_WAIT` ms, so a double tap never deletes. No parental gate: it is
the child's own.
Tekenen: a drawing is a list of strokes and stamps (`web/games/tekenen/drawing.js`, pure, with a
test), saved as a short text through `saveDrawing`/`loadDrawings` only (never `saveGameOption`);
the text stays under `DRAWING_MAX` (coarser strokes first, then "the page is full") and must be
`isDrawingText`, which storage.js and `sanitizePayload` check too (drawings only in the `tekenen`
section, at most `DRAWINGS_BUDGET` characters per code). What is kept when lives in `session.js`
(tested without a screen): undo never goes back past the drawing as it was opened, a drawing that
was kept when opened may always be kept again, and an empty page deletes a drawing only when the
child leaves, never from the autosave. The bin in "my drawings" goes through `session.remove`, which
uses storage.js `deleteDrawing` (a `{t, gone}` marker newer than the drawing, unknown fields kept);
if the page still holds that drawing it forgets it, so no autosave, leaving or undo brings it back,
and its place in the album is free at once (a 4th drawing after a delete on the free version). A merge or transfer never pushes the receiver's own
drawings out: the oldest incoming ones are left out and the card says how many. The mirror maths
is in `symmetry.js` (the dihedral group of 2, 4, 6 or 8 lines, tested); stamps are vectors in
`render.js` (the puppy keeps floppy ears); the stroke under the finger is drawn only by its new
points. The paint bucket (Verfemmer) is a fill item, a point and a colour, drawn by a scanline
flood fill (`fill.js`, pure, tested) always on a 1024 px raster of the page as drawn up to it
(`render.js` `prepareFills`), so every canvas that shows the drawing (page, thumbnails, Aankleden's
print) fills the same pixels; with mirror lines on it fills every copy. "Gladde lijnen" (on by
default, `games.tekenen.smooth`) is per stroke: off, the stroke is stored with its raw points
(`RAW_TOLERANCE`) and an `R` item after it (an older app draws it as an ordinary stroke) and drawn
straight; strokes without the flag stay smoothed, so old
drawings never change. Both hang on `isOn('tekenen-tools')` (`'test'` in `release.js`: on on acceptance only;
details in [the game's page](docs/games/tekenen.md)). Free: every colour, brush, the eraser, the
bucket, Gladde lijnen, undo and `FREE_DRAWINGS` (3) kept drawings; the full
version adds mirror mode, stamps and up to `MAX_DRAWINGS` (100). Touch targets stay 44 px or more.
Klok kijken: the time logic in `web/games/klok/time.js` (pure). Dutch phrasing works around the
half hour ("vijf voor half drie" = 2:25); every 5-minute step of every hour is tested in both
languages, so a change to `phrase()` must keep those tests green. Answer options stay on the
tier's grid and never show the same clock twice. Stars through `recordStars`, random rounds
through `recordRandomSolved`. Digitaal (mode `dig`, three tiers in `DIG_TIERS`, as groep 4-5 learns
it): t1 a 12-hour digital time ("03:30", always two digits) to its analogue clock and back, whole
then half hours; t2 quarters then five minutes: set a digital clock with hour and minute steppers
(`stepDigit`: the hour goes round 1-12, the minutes round on their own) to a clock or to words,
and say a digital time in words ("04:25" is "vijf voor half vijf"); t3 the 24-hour clock with
`phrase24` ("14:25" is "vijf voor half drie ’s middags"), a clock with its part of the day to the
24-hour time, and which of two times is later (half the pairs mislead on a 12-hour reading). The
parts of the day are `dayPart`: 00:00-05:59 night, 06:00-11:59 morning, 12:00-17:59 afternoon,
18:00-23:59 evening; every 5-minute step of all 24 hours is tested in both languages. Options come
from the same generator (`optionsOn`), so they never show a time twice, and every clock, digital
face and option is drawn from the one time, so analogue and digital always agree (tested per
kind). The digital clock is seven segments in `art.js` (no fonts), hours orange like the short
hand, minutes blue like the long hand, the colon blinking calmly. Every target 48 px or more. No
voice. Free: digital tier 1 (`meta.freeDigTiers`), like the whole and half hours on the clock.
Wekker zetten (mode `alarm`, `ALARM_TIERS`): an alarm clock set with up and down arrows
(`stepAlarm`: the hour goes round 1-12, or 0-23 on the 24-hour alarm clock of t3, the minutes round
on their own; no minute arrows for whole hours) to a wake-up time in words (`alarmPhrase`; t1 also
on the analogue clock), checked with `alarmRight`; a right one rings softly (`alarmBell`, the bells
wiggle only without reduced motion). Evening and night times on the 24-hour clock are for the owl
and the hedgehog only. Free: alarm tier 1 (`meta.freeAlarmTiers`). `tests/klok.solvable.test.js`
proves every question of every kind can be finished.
Letters: nothing is spoken, every question is seen (a big letter, a picture with its word and a
gap at the start or inside it, a word to build); the rounds are pure in
`web/games/letters/round.js`, tested per mode and tier. Four kinds: `tap`, `first`, `middle`,
`build`. A tier is harder by what must be told apart (look-alikes in `SIMILAR`/`SIMILAR_UPPER`,
mirrors in `LOOKALIKE` from tier 3, the other case) and how much of the word is given, never by
the number of tiles (Mark, 18 Nov 2026). Keep `first` as it is (Mark's children like it). In `build` a right letter hops from its tile into
its slot (`hopIn`, `HOP_MS`; the game never waits for it, a slot keeps `arriving` while its letter flies) and a
whole word waves and the picture blooms (CSS, all off with reduced motion; smoke `letters_hop`). A word
in `middle` needs its gaps in `MIDDLE` with the words a wrong letter would spell there. The Piper voice was removed on Mark's word (13 Nov 2026: children did not like the robot
voice); do not add speech back, recorded or generated, without him. The words of all three word
games (Letters, Egeltje, Slangetje) are one word bank, `web/games/letters/bank.js` (Mark, 3 Dec
2026: "de woordspelletjes moeten meer woorden gaan bevatten"): one line per picture with its Dutch
and English word, the build lists by tier, Egeltje's long words, the gap rules (`gapsOf`) and a
`BLOCKLIST` (rude, scary or violent words and brand names never reach a screen). Every picture is
an existing drawing of another game re-wrapped in `web/games/letters/pictures.js` (five new ones
there: bed, bus, cap, mug, coat), checked on `tools/word-pictures.html`. A new word goes in `BANK` with a
picture that plainly shows it, then `node tools/gen-word-pairs.mjs` (checks the spelling against
OpenTaal and 12dicts, downloaded pinned into `~/.cache/bazibo-words/`, and writes `pairs.js`: the
words a wrong letter in a gap would spell, never edited by hand). `tests/words.test.js` holds the
rules (no doubles, length and difficulty per band, a-z only, no lange ij to build, the blocklist,
NL and EN about as many per band, at least three times the words of 3 Dec 2026).
Verstoppertje (Hide and Seek, id `verstop`): Mark's search game (20 Nov 2026: "find a little animal
and where it can be, lift a little stone or look behind a little tree; if it is not there another
little figure waves"). "Verstoppertje" / "Hide and Seek" are generic words; never use "Waar is
Wally", "Where's Waldo/Wally", "Kiekeboe" or any other franchise name (code, strings, store texts),
and never draw a striped red-and-white figure with glasses and a bobble hat or anything like that
franchise. All art is ours, in `art.js`: every animal, creature and spot differs by shape and colour
(`COLORS`, tested), no ids or `url(#)` in the drawings; a figure's `vz-arm` group is drawn from the
shoulder up and to the right (CSS waves it round that corner); a door's or flap's figure is shrunk
into its doorway (`figureFit`) and grows back to full size once found. The rounds and what a tap
means are pure in `rules.js` (tested in `tests/verstop.test.js`, 200 seeds per scene and tier: the
animal behind exactly one spot, no occupant twice in a round, look-alikes the same animal with
another feature or none, never a feature close to the animal's own colour (`NOT_WORN`; every
feature an animal may wear 90 or more apart in RGB, at least two per animal), every round ends when every spot is opened in any order, straight to the
animal is 3 stars). The animal moves on (Mark's playtest, 20 Nov 2026: the hedgehog 5 times in the
same spot, because every round was seeded alone and "again" replayed it exactly): `placeAnimals`
never hides an animal behind the kind of spot or in the place on screen (`samePlace`, judged in
`PLACE_BOXES`) of an animal of the round before, and no kind or cell more than `MAX_SAME_SPOT` (2)
times in a tier's 6 rounds (tested over the menu's rounds and 200 seeded runs per scene and tier,
the centres apart in every measured box); a round played again (`fixedRound(id, after)`, the same
friends) and a random round avoid the round just played too. A round id keeps its number and
animal, so saved stars stay with it. Tiers are harder by what the child must do, never by speed: t1 4-5 spots and
one animal, t2 6-7 spots and two animals, t3 7-8 spots with two look-alikes and on even rounds the
memory question (`memoryAsk`: the first creature met; none met, no question). Never "wrong": a
look is a hello ('friend' or 'lookalike'), the spot settles back ajar so the child sees where they
looked, the memory question closes every spot. Hints (Mark's playtest, 23 Nov 2026: "otherwise it is
just guessing"): a bit of the animal peeks out over the top of its own spot (`clueFor`/`cluesOf` in
`rules.js`, tested over the same 200 seeds per scene and tier: every animal's spot gives its own
clue, never a friend's spot; the peeks are `PEEKS` in `art.js`, the head-top that tells it apart
(spines, long ears, floppy ears, tufts, eye stalks...), all about as high, drawn behind the cover at
the spot's `PEEK_AT` (for a door out of the stump's hollow, under the stump's `front`, which every
door draws with or without a hint), in its own colours; a whole peek stays inside its spot's box, and
`vz-clue` holds nothing but the peek, so between two peeks a spot with a hint draws exactly the same
pixels as one without). The sandcastle's flag is `CASTLE_FLAG` (sky blue): never a feature's colour
(a red flag read as the red scarf) and far from every animal's (tested). Harder by tier (`TIERS[t].clue`), never by speed: t1 `always` (a
little of it from the start, still), t2 `sometimes` (each animal's head comes up now and then and
goes back, each clue spot on its own beat), t3 `rarely` (less often, only a little) and the
look-alikes peek too, each with a glimpse of its own feature's colour (or none), so "a hedgehog is
here" is not enough and the colour tells the real one apart (the glimpses in `PEEK_FEATURES` sit as
high as the head, so they show over every kind of spot). Slow CSS slides only, no flash, no arrow or
glow; gone once the spot is opened, in the memory question and at the end; with
`prefers-reduced-motion` every clue stands still and in sight, as far out as at its peak. Seen is
measured in pixels, not CSS state (`verstop_hint_pixels`, `tests/smoke.py verstop-pixels`): every
animal over every kind of spot with every feature, still, at the peak and with reduced motion, adds
at least `VZ_HINT_MIN` pixels to a spot drawn 200 px wide (t1 400, t2 600, t3 200), a feature at
least `VZ_FEATURE_MIN` (150) in its colour, and nothing outside the spot; with the peek slid away,
every kind of spot with a hint draws 0 pixels different from one without (a hint must never give
the spot away by itself); a new animal, spot or feature must pass it. `starsFor` counts extra looks only, each spot once
in a round (a second look at a spot counts nothing, also in the memory question), never time; a hint changes nothing there. No timers, no voice; sounds are the shell's
`plink` and `chime`. Spots are buttons placed by `spotLayout` (pure, tested over every box from 260 x
290 up and the measured smoke-test boxes: `MIN_SPOT` 64 px or more, inside the box, never
overlapping); only CSS transforms move the cover and the figure inside them. Free: tier 1 in the
garden (`meta.freeScenes`, `meta.freeTiers`); the full version adds the forest, beach and farm,
tiers 2-3 and random rounds. Saved: stars per round (`<scene>-<tier>-<n>`), random rounds per tier,
`howSeen`, `lastScene` and `lastTier` (all shapes `sanitizePayload` already knows). New animals or
creatures need a drawing, a unique colour and `verstop.the.<id>` (animals also `verstop.an.<id>`)
in both languages.
Treintje (Train Tracks, id `treintje`; Mark, 25 Nov 2026): a path puzzle of our own. The child lays ONE railway with a
finger that starts on station 1, goes through every square exactly once and passes the numbered
stations in order (the last station is the last square); then the little train (a locomotive and two
wagons, side view) rides it to the last station. Never use the names "Zip", "Zip Unlimited",
"LinkedIn" or any LinkedIn game name (code, strings, store texts) and never copy their look: grass
squares, a railway with sleepers and rails, round station signs and wooden fences, all drawn in code
(`art.js`). Only random puzzles, per age (Mark: "per leeftijd enkel een randomized versie"); the menu
is three age cards, each an endless stream. The puzzles come from `generate.js` (pure, seeded; in the
shell's worker through `random.js`, one made ahead while the child plays): a random Hamiltonian path
by backbiting, fences in every age (Mark, 1 Dec 2026: "trains need walls"; `placeWalls`: straight walls of 1 to the age's `wallLen` pieces along one grid line, across squares the railway does not join, no square beside two walls, never two walls end to end in a line), stations about every
second square, a solver (`countSolutions`: parity, dead ends and connectivity pruning, a node budget
per count and per puzzle) that adds a station where another way differs until there is one way only,
then takes stations away while it stays unique down to `keep`. `AGES` (tuned for fun): 3-5 4x4
with 2 single fences, 4 to 6 stations (enough to show the way); 6-7 5x5 with 3 or 6x6 with 4 fence
pieces (walls of up to 2), at least 5 stations; 8-10 6x6 with 5 or 7x7 with 7 pieces (walls of up to
3), as few stations as stay unique (about 4 to 13). Tested in
`tests/treintje.test.js` over 200 seeds per age: solvable, exactly one way (checked again without a
budget), the age's sizes and its exact fence count, every fence off the way through, no square beside two
fences, every wall straight and at most `wallLen`, within `PUZZLE_BUDGET` and in time. Can a child always finish (Mark, 1 Dec 2026: "veel zijn nu onmogelijk op te lossen")? `check.js` answers with the game's own rules: `solve` searches a way through with `whyNot` only (never the stored solution), `problems` checks the stations, every fence (between neighbours, never across the railway, never shutting a square in) and lays the solution square by square with `step`; `makePuzzle` runs `problems` on every puzzle (a fence that would block is dropped; a failing puzzle becomes the railway with every square a station, never seen). When the finger lets go, `check.js`'s `goodUpTo` says how much of the track can still get round; if not all of it, an orange ring marks the square to take it back to (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn": an allowed step beside a fence could leave a track that never gets round, 20+ squares before the child got stuck). The completability proof is `tests/treintje.solvable.test.js`: 500 more seeds per age (`SOLVABLE_SEEDS` for more), random children's tracks with the ring checked exactly and finished from there (the checker finds the generator's one way, never past a fence), a fence across the only way and a fenced-in square, the old 8-10 age card (a fence across its own track) as a regression, and every fence drawn on the side its two squares share. The rules and what a finger means are
pure in `rules.js` (tested): a step only to a side neighbour, never through a fence, never onto track,
a station only in its turn, the last station only as the last square (`whyNot`); dragging back onto
the square before the end takes one back, a finger put down on the track takes it back to there
(`pressAt`), a fast finger walks the squares in between and across a corner (`dragAlong`), only
points well inside a square count (`cellsOnMove`, so a finger on a line between squares does not
flicker). Nothing is ever wrong and there are no timers: a step that is not allowed just does not
happen (into a fence: the fences beside the track's end shake, `.tj-fence.bump`, still with reduced motion), with a short line why ("Eerst station 3!", made from the path after the move, so a fast move
over station 2 onto station 4 names 3; a new puzzle clears it). "Andere puzzel" (the round arrow in
the HUD; at the bottom of the HUD column on short sideways phones, away from the back button) gives
a new puzzle of the same age at any time: nothing is counted or lost by it, there is nothing to
gain by it either. Pointer events on the whole board with
`touch-action: none`; squares 44 px or more on every screen (88 at most), the HUD a column on short
sideways phones. No voice; the shell's `plink` at a station and `chime` at the end. Free: ages 3-5
(`meta.freeAges`); 6-7 and 8-10 in the full version. Saved: puzzles solved per age (`random`,
`recordRandomSolved`), `howSeen` and `lastAge` (all shapes `sanitizePayload` already knows; tested).
Kangoeroe op de getallenlijn (Kangaroo Hops, id `kangoeroe`): the questions, the hops and the
view on the line are pure in `web/games/kangoeroe/hops.js` (tested over 200 seeds per tier: every
number on the line and never below 0, the way (`hint`) joins up from the start to the answer, over
10 it is two arcs via the ten, every question solvable with the buttons it offers, a "how many
hops?" question reached in exactly its answer). Three tiers by the maths, never by speed (Mark, 18
Nov 2026): t1 0-10 forward only ("from 3 to 7, how many hops?", "3 + 4" with pips), t2 0-20 forward
and back with the missing number and "via 10", t3 0-100 with hops of 10, via a ten, two steps
("37 + 20 + 5") and counting by 2s and 5s. A question is `land` (hop there, then Hier!) or `count`
(pick the number; only the hop towards the flag, which stops there). A tap on the line moves the
kangaroo there in one jump, it never answers by itself. No timers, no losing: a wrong answer
bounces the kangaroo to the start and draws the way dashed (over the kangaroo, so never hidden);
after `MAX_TRIES` it hops the way itself. `starsFor` counts mistakes only. On 0-100 a phone shows a
window of 20-100 numbers (`viewSize`, 8 px or more apart) with a map above it; `followView` keeps
the kangaroo in sight. Nothing is spoken; the sounds are the shell's (`plink`, `boop`, `chime`).
Every target 48 px or more. Free: tier 1; the full version adds tiers 2 and 3 and random rounds.
Saved: stars per round, random rounds per tier, the how-to cards seen and the last tier.
Keukentje (Little Kitchen, id `keuken`; Mark, 25 Nov 2026: "een spelletje met wat er in brood zit,
of gerechten, zodat kids dat ook leren"): the child cooks in a little kitchen drawn in code (a tiled
wall with a shelf, the counter, bowls) with a cook (Mark, 25 Nov 2026: "little kitchen kan ook een
diertje gebruiken"): a round little bear in a white chef's hat and a teal apron with a wooden spoon
(`cookSvg`, its colours `COOK`: caramel fur and a cream muzzle, no shirt, no scarf, no other hat;
never a famous chef rat or a well-known bear in a hat or a scarf, nothing from a franchise; its
colours differ from Winkeltje's mouse, tested), at the top of the kitchen, which says every line in a
speech bubble beside it (the bubble replaced the old lead and status line). The lines are pure
(`cookLine` gives a key and its values, `lineText` the text through `t()`, the soft hyphens dropped
and every sentence with a capital; tested in both languages for every kind and outcome over 200
seeds per tier, with exact texts): the task at the start of a question, "Hoi!" only on the first
("Hoi! We maken pannenkoeken. Wat hebben we nodig?", the dish as said in a sentence
`keuken.make.<dish>`, long words with a soft hyphen so a narrow bubble can break them; 6-7 "Zoek alles wat erin hoort."; "Wat kunnen we hiermee maken?"; "Weet jij waar
melk vandaan komt?" with `keuken.some.<ing>`; "We maken pizza. Wat doen we eerst?"; "Welke hoort er
niet bij?"), each right ingredient ("Fijn! Nu hebben we de melk.", `keuken.art.<ing>` with de or
het; "Fijn", never "Lekker", for flour, salt or yeast), a right step ("Ja! En wat doen we dan?"), the dish named ("Ja! Daar maken we pannenkoeken
van."), the dish ready ("Klaar! Eet smakelijk!"), the facts and groups below, and every tap that does
not fit. Lines about a tapped ingredient agree with it: `keuken.form.<ing>` per language is `sg`, `n`
(a het-word) or `pl`, and such a line has a key per form ("Hmm, boontjes? Die horen bij de roti!",
"Dat maak je ook van graan!" for bread, "Those belong with ..." for sprinkles). On a right answer the cook bobs slowly; when a dish is ready it stirs and its hat wobbles
(CSS only on its `ke-cook-hat` and `ke-cook-spoon` groups, still with reduced motion; no flashing, no
timers, no voice). The cook has no ids, `url(#)`, styles or text (tested); it is 48 px or more and
never covers a picture, bowl, slot, the dish or a button (smoke-tested at five sizes). The data is in `web/games/keuken/dishes.js`: 16 dishes Dutch
children know and others know too, each with `need` (every ingredient, the 6-7 bowls), `key` (the
two or three a young child knows it by, the 3-5 bowls; never yeast) and `maybe` (often in it but not always: ham
on a tosti, an egg in apple pie, apple or cheese in pancakes, pasta in soup, any of `VEGETABLES` with
rice), which is never offered and never a distractor; when in doubt, add it to `maybe`. Keep the ingredients correct and simple, the way children know them: no amounts, no
brands (never a brand of peanut butter or sprinkles, in code, strings or art), nothing about
allergies or diets, and never "good" or "bad", "healthy" or "unhealthy" food. Where things come from
is `ORIGINS` (the answer and an explicit `not` list of wrong options that are plainly wrong: cheese
never gets the sea, there is salt in it), the odd one out is `GROUPS` (members and an explicit `odd`
list: no peanut among "under the ground"), the recipes are `RECIPES` (steps whose order is the only
sensible one); Mark checks these lists. The rounds and what a tap means are pure in `rules.js`
(tested in `tests/keuken.test.js`: every ingredient exists, has a name in both languages and a
picture and belongs to a dish; 200 seeds per tier: every answer among the options, no duplicate
option, no distractor that is in the dish (`need` or `maybe`), 3-5 distractors never a look-alike,
6-7 fills always with a look-alike, every "which dish?" with one dish only that has all the shown
ingredients, every wrong source from the `not` list, one odd one only, steps never already in order;
the menu rounds fixed, the three 3-5 rounds showing all 16 dishes). Tiers are harder by what the
child must know, never by speed: t1 (3-5) "Wat hoort erbij?" (`key`, six pictures); t2 (6-7) every
ingredient of a dish with four or more from eight pictures with `LOOKALIKES`, and "which dish?" (the
dish under a cover until named, one of 3); t3 (8-10) where it comes from, the steps in order, the odd
one out. A "which dish?" never offers a dish beside the answer that could be made from the shown bowls
(`canMake`: nothing shown missing, or all it needs or is known by in the bowls; pancakes beside
poffertjes). Yeast is "piepkleine schimmeltjes" (a tiny fungus), never "cells". Nothing is ever wrong: a tap that does not fit bounces back with the cook's short line (`belongsTo`, the dish a
child thinks of first from `PREFERRED`, a potato says stamppot:
"Hmm, een aardappel? Dat hoort bij de boerenkoolstamppot!"; `missingIn`: "Hmm, geen ei in de pizza!", the first
shown ingredient really not in the picked dish in any form (`hasIn`: what it needs or may have, the
dish itself, and what those are made of, `MADE_OF` in `dishes.js`: bread of flour, water, yeast and
salt, cheese and butter of milk; so never "geen bloem in de tosti" or "geen brood in het brood";
tested over every dish and ingredient), which also keeps such a dish out of a "which dish?"; what the picked source gives; "Dat
komt later!"; "Die komt ook van de koe!"), counts once per question, and after `MAX_TRIES` the
answer glows. `starsFor` counts mistakes only. No timers, no voice; the shell's `plink`, `boop` and
`chime`. Every picture is ours (`art.js`): every ingredient unique by shape and colour (`LOOK`,
the colour drawn; round lumpy shapes 60 or more apart in RGB, yeast and potato 90; tested), no ids, `url(#)` or style attributes; a new ingredient, dish or source needs a picture and
`keuken.ing.` + `keuken.some.` + `keuken.art.` + `keuken.form.`/`keuken.dish.` + `keuken.the.` + `keuken.make.`/`keuken.src.` + `keuken.gives.` in both languages. Every
target 48 px or more. Free: tier 1 (`meta.freeTiers`); the full version adds tiers 2 and 3 and random
rounds. Saved: stars per round, random rounds per tier, the how-to cards seen and the last tier (all
shapes `sanitizePayload` already knows; tested through a transfer).
Winkeltje (Little Shop, id `winkel`; Mark, 25 Nov 2026, the "Geld tellen" of the parents' page): a little
shop drawn in code: an awning over a shelf with the things and their price tags, the shopkeeper
behind the counter and a till on the counter (hidden only on narrow sideways phones, where the
counter has no room for it). The child buys a thing by laying coins (and later notes) from the purse on the
counter until the price is paid, then taps Betalen; a tap on a coin lays it, a tap on the counter takes
it back, and both can be dragged (a copy of the coin follows the finger, moved by `el.style`; a drop on
the counter lays it, a coin from the counter dropped anywhere else goes back). Taps are handled on
pointerup (Chrome sends no click for the first touch after a drag), the click after a tap or drag is
eaten, and a click without a pointer before it (the keyboard) still taps. The money maths is pure in `web/games/winkel/rules.js`, in whole cents, never floats (tested
in `tests/winkel.test.js`: every round's answer payable from what the round offers and judged right,
`fewest` against a brute force and against the greedy euro with plenty of coins, change counting up
to what was paid, 200 seeds per tier). Tiers by age, harder by the maths, never by speed: t1 (3-5)
whole euros up to € 5 with € 1 coins (a dot per euro fills as they are laid), then € 2 coins "two at
once"; t2 (6-7) up to € 20 with € 1, € 2, € 5, € 10 and 50 cent, paying exactly and then with as few
pieces as possible (`goal: 'fewest'`); t3 (8-10) cents with every coin, change from the till (paid € 5
or € 10, prices in 5 cents like cash in the Netherlands, counted up from the price: "€ 3,40 → € 3,50 →
€ 4,00 → € 5,00"), two things together, and a budget (pick two things that fit; at least one pair
fits and at least two do not). What lies in a purse or the till is `WALLETS` (every amount a kind asks
is payable, tested); the things and the prices they may have are `ITEMS` (an apple never costs € 18;
every price a tier asks has two things, tested). When the amount is exact, every way of making it is right (Mark's playtest, 25 Nov 2026: "€ 4 kan met
2*1 plus 2 of 2*2"): tested exhaustively, every set of coins and notes from the purse or till that
makes the price, over the menu's rounds and 200 seeds per tier, is judged right (in a `fewest`
question right with the fewest pieces, otherwise "fewer, please", never too little or too much);
3-5 never asks for the fewest, and the twos purse holds two € 1 coins so € 4 is 1 + 1 + 2 as well
as 2 + 2 (before it held one, so 1 + 1 + 2 could not be laid). The shopkeeper (Mark: "feedback is
iets meer shop en als het kan een diertje als winkelier") is a mouse in a sage apron (`keeperSvg`,
its colours `KEEPER`: taupe with pink ears, never black round ears, shorts or gloves; nothing from a
franchise), standing behind the counter, and says everything in a speech bubble beside it, as a shop
would; the lines are pure (`shopLine` gives a key and its values, `lineText` the text through `t()`,
every sentence with a capital; tested in both languages for every kind): a greeting with the price
at the start of a question ("Goedemorgen! Een vlieger, dat is € 6.", `winkel.hi.*` in turn and the
thing with its article `winkel.a.<id>`; after a try the price again without a greeting), in a
`fewest` question plainly up front ("Kun je betalen met zo min mogelijk munten en briefjes?"), in change "Tel jij
wat je terugkrijgt?", for a budget "Welke twee neem je mee?". Nothing is ever wrong (`judge`): too
little shows what is missing (the coins that would make it as dashed ghosts, "Nog € 1, alsjeblieft.";
when the purse cannot make the rest, like € 3 from the twos purse with both € 1 laid, `swapFor`
marks the fewest pieces to take back and shows the ghosts of a right answer: "Pak eerst € 1 terug en
ruil."), too much marks what is over (the pieces that make it, if any: "Dat is € 1 te veel. Pak die
maar terug."; none, like € 3 paid 2 + 2: "Dat is € 1 te veel. Kun je het precies betalen?" with
`swapFor` marking what to take back and ghosting what goes on instead, the simplest swap among the
fewest pieces back; change: "... Dat mag terug in de kassa."), the right amount with too many pieces
says "Het klopt! Kan het ook met minder munten en briefjes?";
right is thanked ("Dank je wel! Veel plezier met je vlieger!", food `ITEMS[].food`: "Smullen maar
van je appel!"; change: "Dat klopt! Dit krijg je terug.") while the thing goes into a paper bag on
the shelf (`bagSvg`) and the shopkeeper bobs slowly (CSS only, still with reduced motion; no
flashing, no voice); the same counter paid again counts nothing; after `MAX_TRIES` the shop lays the right
money (small coins first) or picks a pair that fits; a child who leaves in the pause before that
sees it on "Verder spelen" before the next question. An amount comes back in a round only when its
kind has run out of others (tested). `starsFor` counts mistakes only. The money is our
own (`art.js`): copper 1, 2 and 5 cent, gold 10, 20 and 50 cent, € 1 a gold ring round silver and € 2 a
silver ring round gold, the real sizes relative to each other (`SIZE_MM`), notes grey, red and blue with a band and
soft circles, the value large; never the real designs (no national side, no map or stars, no banknote
architecture, no ECB marks; tested). Prices through `money()`: "€ 2,50" in Dutch, "€ 2.50" in English,
whole euros "€ 3" (8-10 always with cents). The youngest see every coin on the counter on its own; 6-7
and 8-10 see a pile per coin with its count (so the counter never outgrows a phone), and the
ghosts as a small ghost per coin with its count, first on the counter so they stay in sight. Sideways phones
put the shop over the whole width (shelf left, shopkeeper right over the counter) and the sum of two
things on the counter (`#wk-sum-side`). The keeper, the till and the bag have no ids, `url(#)`,
styles or text (tested). No timers, no voice;
the sounds are the shell's (`plink`, `click`, `boop`, `bounce`, `chime`). Every coin, note, thing and
button 48 px or more. Free: tier 1 (`meta.freeTiers`); the full version adds tiers 2 and 3 and random
rounds (`randomCard`, `recordRandomSolved`). Saved: stars per round, random rounds per tier, the how-to
cards seen and the last tier (all shapes `sanitizePayload` already knows; a transfer round trip is
tested). New things need a drawing in `ITEM_ART`, a price range in `ITEMS` (and `food` if eaten),
`winkel.item.<id>` and `winkel.a.<id>` in both languages.
**Notes and US dollars** (Mark's playtest, 5 Dec 2026: "Geen optie om met Amerikaans geld te betalen
en geen biljetten"), each behind a release flag: `winkel-briefjes` brings the note of 5 to 3-5 (kind
`notes`: € 5 to € 9 from a purse of one note and four € 1 coins, so the note is always needed; in
round t1-2 and the random rounds, `KINDS_NOTES`; "Een briefje van 5 telt voor vijf!") and lets 8-10
pay with a note of 20 for something of € 10 or more and count the change (from the same till); `winkel-dollar` adds the money cards Euro / Dollar
at the top of the menu (saved as `currency`, anything else is euro: `cleanCurrency`; a round
in the other money is dropped on a switch). In dollars (`WALLETS_USD`, `CURRENCIES.usd`): coins 1,
5, 10 and 25 cent, bills of 1, 5, 10 and 20; 3-5 pays with $1 bills and the $5 bill (`twos` becomes
`notes`, there is no 2), 6-7 with quarters, 8-10 the same kinds; "$2.50" in English, "$ 2,50" in
Dutch. The bills are a toy look of our own (`NOTE_USD`, each bill its own soft colour, as wide as the
box in its real proportions), never a portrait, seal, building or the words of a real bill (tested,
as for the euro). `tests/winkel.solvable.test.js` plays every fixed and 200 random rounds per tier in
both currencies, with and without the notes. While a flag is off the game is exactly as before.
Kleurenkermis (Colour Fair, id `kermis`; Mark, 26 Nov 2026, after a C64 mini-game: a colour word in
another ink, does the word match the colour?): the Stroop effect, a generic psychology principle,
made our own. Never use the original's name ("Red is Blue") or its look or art, in code, strings or
store texts. "Kleurenkermis" / "Colour Fair" were checked: no game, app or brand by those names (26 Nov
2026). At a calm fair stall drawn in code (a cream and wood awning, no bright colours) a chameleon
(`hostSvg`, teal, a colour no answer has, tested ΔE 20+ from every ink; nothing from a franchise) says
every line in a speech bubble (`hostLine`/`lineText`, pure, tested in both languages over every line
of 200 rounds per tier, never "fout"). The rounds, a tap and the race are pure in `rules.js` (tested in
`tests/kermis.test.js`, 200 seeds per tier); the colours and things in `colours.js`; every drawing in
`art.js`. Tiers are harder by what must be told apart, never by speed: t1 (3-5) a thing in a colour,
"Klopt deze kleur?", Ja or Nee with big buttons (`THINGS`: things with one clear colour, each with a
`not` list of colours that are plainly wrong for it, never one it really comes in, like green or red
bananas, purple carrots, autumn leaves or a copper beech's purple leaves; things with many real
colours or none stay out: no tomatoes (pink, purple, brown kinds), aubergines (yellow, white) or a
drop of water (no colour, and a red drop reads as blood); Mark checks it); t2 (6-7) `rood`, `blauw`, `geel`, `groen` in their
own or another ink, Ja or Nee; t3 (8-10) the real Stroop task, "tik de kleur van de letters, niet het
woord", four colour buttons (of `STROOP_COLOURS`) that always hold the ink and the word's colour. Tiers
1 and 2 have as many Ja as Nee in every round (never four of one in a row); in tier 3 the word is its
own ink in `CONGRUENT` (2) of 8, never more than a third. A thing is drawn with `kk-body`/`kk-line`
and coloured by `--kk-ink` on its box; after the answer it turns slowly to its own colour; its details
(a stalk, spots) are never close to its own colour (tested), so a "Nee" picture never shows the right
one. The word is HTML text with a dark outline (yellow too), sized to its sign (`cqi`/`cqb`).
Colour-blind safe (tested): every pair of inks a question can put side by side (tier 2's four, tier
3's six, a thing's own colour against each of its `not` colours) is CIE76 ΔE 18 or more apart for
normal vision and simulated protanopia and deuteranopia (Machado 2009) and 15 or more for
tritanopia; red is dark and green light (20+ apart in lightness), so they never differ by hue
alone; tier 3 has pink instead of purple (blue and purple merge for many colour-blind children);
every colour button has its own shape (`SHAPES`: circle, square, triangle, diamond, hexagon, star)
and its name; Ja is a tick in a circle and Nee a cross in a square, ink on white, never green and
red; the players' corners and symbols are ink only, so nothing on screen but the question has a
colour that could hint at an answer.
Rustig (`calm`, the default): no time; alone, Ja/Nee or the colours big at the bottom; together (2
children on one tablet, Mark: "elk een hoek, om de beurt"; `PLAYER_COUNTS` is 1 or 2 since Mark's
playtest of 5 Dec 2026, "Hou het bij 1-2 mensen", and `cleanPlayers` makes a saved 3 or 4 into 2;
the code for Wolk and Bloem in the other corners stays but no menu offers it) each has a corner, Zon
bottom left, Maan top right (`SLOTS`: two children always diagonal), the top corner
turned 180 degrees and the sign shown twice (one copy upside down, `kk-faces`); they take turns, the
corner whose turn it is in the group's tint, the others dimmed and disabled; on short screens the
chameleon keeps quiet there and the lit corner says whose turn it is. A tap that does not fit is
greyed with a short line ("Kijk nog eens..."), counted once per question; when one answer is left,
or after `MAX_TRIES` in tier 3, the answer glows; `starsFor` counts mistakes only.
Race (`race`, the full version; the one documented exception to "no timers / never by speed" in the
hard rules): 1 or 2 children at once, each in their own corner, touch at once (answers on
`pointerdown`, every finger its own; the keyboard's click too). The first right tap wins the
question's point (`raceTap`, time passed in); a wrong tap pauses only that child for `PAUSE_MS` (a
quiet ring, the buttons dimmed; no sound, no red, no point lost), and after `triesFor` wrong taps (one
on Ja/Nee, two of four colours) that child is out of the question (`isOut`), so guessing never wins by
elimination: tested over 200 rounds per tier, a child tapping at once never beats one who answers
right after 2 s more than about half the time, and loses the rest. When every child is out the
answer is shown and nobody gets the point (`allOut`, "Niemand dit keer..."). `NEXT_MS` between
questions. Alone, the child ("Jij") races the little turtle (`turtlePlan`, seeded: 2.6-6 s, mostly
right; on four colours it waits out its pause and tries again, on Ja/Nee one wrong tap puts it out
like a child). Back or the app going to the background leaves a race for the menu; "Verder spelen"
goes on with the question as it was (who is out, what was tried), the turtle planning only the taps
it has not made. The end card places everyone (`places`: the same points share a
place) with "Goed gespeeld, allemaal!". A race card with Start! comes before every race. A race saves
no stars. No voice; the shell's `plink`, `boop` and `chime`. Every target 48 px or more. Free: tier 1
in Rustig, alone or together (`meta.freeTiers`, `meta.freeModes`); the full version adds tiers 2 and
3, random rounds and the race. Saved: stars per round (Rustig), random rounds per tier, `howSeen`
(per tier and `race`), `lastTier`, `lastMode` and `lastPlayers` (all shapes `sanitizePayload` already
knows; a transfer round trip is tested). A new thing needs a drawing in `THING_ART`, an entry in
`THINGS` (with `not`), `kermis.thing.<id>` and `kermis.an.<id>` in both languages, and must pass the
colour tests.
Mark's mail of 7 Dec 2026 ("colour fair bij 2 spelers dezelfde items toont: dat haalt de twee-speler
modus onderuit. Verder, meer verschillende items natuurlijk goed"), two release flags, both `'test'`:
`kermis-eigen`: two children each get a round of their own (`makeRounds`, one seeded stream per child,
just as fair: the same tier and count, each half Ja and half Nee, in tier 3 each `CONGRUENT` words in
their own ink; in tier 1 never a shared thing, in tiers 2 and 3 never the same word at the same
moment). Racing, each corner has its own question at the same time and the sign copy facing each child
(Zon below, Maan upside down) shows theirs, named "Zon: ..." for a screen reader; the first right tap
on your own question wins; when both are out, "Niemand dit keer. Kijk wat er oplicht" and each corner
lights its own answer. Taking turns (Rustig), each child gets half a round of their own, Zon, Maan,
Zon... (`takeTurns`); the sign shows the question of whose turn it is. Racing the turtle is unchanged.
`kermis-meer`: nine more things for 3-5 (`more: true` in `THINGS`: zonnebloem, bij, kers,
paddenstoel, brandweerauto, pompoen, goudvis, krokodil, egel; `THING_IDS_MORE`), oranje and roze for
6-7 too (`WORD_COLOURS_MORE`, the six of tier 3, so just as far apart), every play of a menu round
with other things (a fresh seed), and the things shown lately in the game come last (`avoid`, kept
while the app is open). With both flags off every round is exactly as before (tested).
Egeltje (id `doolhof`): a garden maze. The maze in `web/games/doolhof/maze.js`, the rounds,
steps and crows in `rules.js` (both pure, tested: every garden one piece without dead ends, every
board keeps every letter reachable without walking over another after every step (`placementOk`),
200 seeds per kind, tier, language and orientation played to the end with the crows walking by a
greedy child, a cautious one that never steps into a crow and one that keeps to the short way and
turns back to it after a detour, each within a step budget, the
wrong-letter and crow rules, crows never onto the hedgehog, next to it, a tile or each other).
The completability proof is `tests/doolhof.solvable.test.js` (Mark, 3 Dec 2026: "games moeten
altijd uitspeelbaar zijn"): random children walk every kind, tier, language, orientation and round,
bumping into hedges, wrong letters and crows, with these promises checked on every step, and the
guide finishes from wherever they stop. The letter to find is always placed: when no cell can take it, `refill` lets wrong tiles (then letters further on) make room (review of #181). There must always be a way for the hedgehog (Mark, 19 Nov 2026): after every step there is a way to
the right tile that no crow stands on (`hasFreeWay`, checked on every step of every tested round).
A crow never takes a step that makes that way longer or cuts it (`freeDistance`) and never steps
next to the hedgehog; a crow that has stood still `STILL_FLY` crow steps on the hedgehog's short
way (crows ignored) or next to it flies off; when a new letter lands behind a crow, the nearest
blocking crow flies off at once (`keepWay`); a garden with no room left for a crow off the way
sends it out of the garden for a while (`cell` -1, tested) until there is. A crow lands off both
ways. The controller restarts the crows' step clock when a flight starts, so a crow never walks
during its flight or hops on as it lands. It must never
look or sound like Pac-Man (Mark, 18 Nov 2026): no Pac-like name, no yellow round chomping figure,
no ghosts, no waka or arcade sounds, no classic maze layout. It stays calm: no dying, no game over,
no timer. Only a step the child chooses can bump or touch: a walk going on by itself (round a bend,
`stepHog(..., { auto: true })`) stops in front of a wrong letter and in front of a crow, also one
that stepped in between two steps. A chosen step onto a wrong letter is a soft bump (it stays, one
mistake per letter, help after two); a chosen step into a crow only makes it flutter off to a free
cell far away and off the hedgehog's way: the hedgehog stays where it is (a short surprised curl,
drawn only), no step back, nothing lost, no mistake; crows never cost stars.
Tier 1 wrong tiles are plain (`plainOk`: never a look-alike either way round of what is asked, also
after a word changes; tested on every step). Tiers are harder by
what must be told apart (Letters' `SIMILAR`/`LOOKALIKE`, `NUMBER_LOOKALIKE`) and how much of a word
is shown (`WORD_HINT`), not by speed. Words and pictures come from the word bank
(`letters/bank.js`: `BUILD` for tiers 1-2, `LONG_WORDS` for tier 3; pictures in `letters/pictures.js`). No voice. Free: tier 1 of every kind (`meta.freeTiers`).
Kaartpuzzel (Map Puzzle, id `kaart`): the maps are data made by `tools/gen-kaart.mjs` from
Natural Earth (public domain; source, version and files in CREDITS.md); never hand-edit
`web/games/kaart/packs/*.js` and never commit the raw GeoJSON. Europe uses Natural Earth's Dutch
point of view (the NLD edition). What a tap or drop means is pure in `map.js` (`hitRegion`: the
region under the finger, unless the tap is within `EDGE_SHARE` of a finger of a small region's
outline; off every region, the nearest small outline or centre within a finger; `hitPoint`;
`snaps`: inside its own outline or near its own centre, never more than half way to the next
region's centre, at any scale, with no floor beating that; a puzzle with pieces that would be
`fiddly` on the phone starts with the magnifier on, when it has borders), the rounds in
`rounds.js` (t1 a puzzle with the borders, biggest first; t2 "where is" per region; t3 the whole
puzzle without borders, then the capitals or oceans; harder by the task, never by speed; no
timers); all tested in `tests/kaart.test.js` (every region a path, a centre inside it, Dutch and
English names, no duplicates, a tap on every centre picks it at phone, magnifier and desktop
scale, and a tap 8 px inside any border picks the region it is in). A pack stays under 80 KB, all of them under 200 KB. Region and point names go through
`t()` by `addStrings` when a pack loads (`kaart.r.<pack>.<id>`, `kaart.p.<pack>.<id>`); check the
Dutch names by hand for a new pack. The own-country pack follows `navigator.language`
(`defaultCountry`, exact tags: nl-NL or plain nl, en-US, en-GB; anything else none, nl-BE too, so
nobody is pushed another country's provinces); "Ander land…" saves `country`. In the menu each map is
a picture card with that pack's own regions as its picture (`packSvg`, drawn once the pack is loaded). A wrong drop or tap counts once per piece or question,
after `MAX_TRIES` the place glows; `starsFor` counts mistakes only. No voice. Free: the whole
Continents pack and tier 1 of every pack (`meta.freePacks`, `meta.freeTiers`). Adding a country: a
block in the tool, an entry in `packs.js`, `kaart.pack.<id>` in `strings.js`. The Netherlands
with pride (Mark, 7 Dec 2026: "Map Puzzle mag Nederlandse provincies hebben. beetje trots mag zeker!";
flag `kaart-nl`, `'test'`): Nederland is also in the menu for every child who plays in Dutch, whatever the
device says (`menuPacks(country, also)`; the menu opens on it when there is no own country). It gets a
3-5 tier (`t0`, only for `PICTURE_PACKS`): three provinces a round, biggest first, all twelve over four
rounds, every piece and its place showing the same picture (`icons.js`, drawn by agy). Placing a province
in any puzzle of that pack says a small fact about it (`kaart.fact.nl.<id>`, sources in
`docs/games/kaart.md`). Free: t0 and t1. Smoke part `kaart` (with `kaart_nl`).
Piano: two levels by age, picked with two segments at the top of the song list and saved as
`games.piano.level` (`small` or `big`; a new player gets `small`, the tile always opens free play).
The keyboards, the songs and playing along are pure in `web/games/piano/songs.js` (tested). 4-6
(`SMALL`, unchanged since PR #42): 8 coloured keys C to the high C and 5 black ones, sounding
C5-C6; its songs stay on the coloured keys in whole 4/4 bars. 7-10 (`BIG`): C4-C6, 15 coloured
keys (every C red, the same colours per note name) with their names on them and 10 black keys;
when the coloured keys do not all fit 44 px wide (46 with the gap; 42 at 320 px) it shows a
window of 7 to 14 of them: the map of the whole keyboard above the keys moves it (fingers on the
keys only ever play), playing along and Listen move it with `followView` (pure, tested: the key to
press is always in sight, every 7-10 song played through on 7, 8 and 12 keys), and an upright
phone gets a line asking to turn it; sideways on a phone all 15 fit. The window never moves under a
finger: following waits until every finger is up (a wrong key brings the glowing key back then), and a
finger that was down when the map moved plays nothing more until lifted. The window is `overflow: clip`
and only its transform moves the keys (a tap focuses a key, and a browser scrolls a hidden overflow to it). A song is a string of notes
with lengths in beats: the toy piano's notation (`C D:2 C'`) or, for 7-10, note and octave
(`F#5:.5 Bb4`), with `R:.5` rests folded into the note before (`rest`, so Listen lets go in time).
New 7-10 songs must be public domain and checked note for note against a real score; say which in
a comment (the five now: Wikipedia's and the Mutopia Project's LilyPond sources), leaving out only
grace notes and trills. A wrong key never moves a song on; `starsFor` counts wrong keys only,
gently, never time (also for 7-10: the song waits for the key, so there is no rhythm to judge).
The sound is `pianoNote` in `web/js/audio.js` (synthesised, follows the sound setting); no voice
and no recordings. Pointers are handled on the whole keyboard (`elementFromPoint`), so several
fingers and slides work; keep `touch-action: none` there and on the map. New songs go at the end
of their level in `RAW`/`RAW_BIG` with a unique id (stars are per id) and a name
`piano.song.<id>` in both languages. Free: free play on both pianos and the first song of each
level (Vader Jacob; the whole Ode to Joy in D, with F#: `meta.freeSongs`); the full version adds
the other songs (4-6: Kortjakje, Au clair de la lune, Ode to Joy; 7-10: Wilhelmus, In the Hall of
the Mountain King, the Rondo alla turca opening, Für Elise). Saved: stars per song and the level.
Drumstel (Drums, id `drums`): the kit, the rhythms and playing along are pure in `web/games/drums/kit.js`
(tested: 8 pads standing like a real drum kit (Mark, 19 Nov 2026): `KITS` gives every pad's touch
area in the kit's own units, `wide` for sideways phones and desktop (the kick big and low in the
middle with the two toms on it, the snare left of it, the hi-hat on its stand far left, the floor
tom right, crash and ride above) and `tall` for upright phones (cymbals, toms, hi-hat / snare /
floor tom, kick at the bottom); `kitLayout` scales it to the box (x and y at most `STRETCH` apart), centred across and standing
on the bottom of the box (close to the thumbs), and falls back to the plain grid (`GRIDS`) only when a pad would drop under `MIN_PAD` (80 px) and
the grid does better; tested at every smoke-test size: the kit shape, 80 px or more, on screen,
no two touch areas overlapping. The stands and the rug are drawn behind the pads by `standsSvg`
in `art.js` and are never hit. A pad's button is square (a rounded button drops taps in its
corners); only the glow and lit light behind it (`::before`) is rounded; a rhythm is a string of steps
like `K+H S:.5 .` in whole 4/4 bars; two levels by age: `small` (4-6) one pad at a time, slower,
in your own pace (the next pad glows on the beat after the count-in but the rhythm waits; only
the order counts, `starsFor` counts wrong pads only), `big` (7-10) two pads at once too, faster,
on the beat (a step counts within `WINDOW_MS` of its beat, never past the middle to the next;
a missed step passes; `timedStars` by the share in time, 0 means "try again" and saves nothing).
Time is passed in, so the tests play every rhythm without waiting. The sound is synthesised in
the game's own `sound.js` (its own audio context; no files, no samples), which follows the app's
sound setting through `audio.js` (`unlock`, `isMuted`, `softClipCurve`); no voice. One voice per
pad: a new hit chokes the pad's last one in about 10 ms, so a mash never stacks tails (at most
`MAX_VOICES` ring; tested with a fake AudioContext), and a limiter (`LIMIT`) keeps headroom before
the clipper. `sound.unlock()` runs inside the tile and card clicks and on every pointerup (WebKit
does not count a pointerdown as a gesture); the context is suspended in the background. Hits are
judged by the event's `timeStamp`; the cue is the ring on screen, so audio output latency does not
shift the windows. Pointers are handled on the whole kit with pointer capture; keep
`touch-action: none` there. New rhythms go at
the end of their level, public domain only, with a name `drums.rhythm.<id>` in both languages.
Free: free play and the first rhythm of each level (`meta.freeRhythms`: both rock beats); the full
version adds the others. Saved: stars per rhythm only.
Papegaai (Parrot, id `papegaai`): the child holds the big button (or taps it, then taps again) and
talks for up to `MAX_SECONDS` (10); the parrot says it back and then in other voices. The voices,
the cap, trimming the quiet ends, the take's gain (`TARGET_PEAK`, never more than `MAX_BOOST`), the
level, the beak and the waves are pure in `web/games/papegaai/effects.js` (tested: every voice's
numbers, `playSeconds` (the balloon's glide uses the take up exactly), `worstGain` 1.5 or less so
layers and echoes never pile up, the cap at every sample rate). `sound.js` keeps its own audio
context and follows the sound setting; capture goes through `capture-worklet.js` (a ScriptProcessor
where there is no AudioWorklet); every voice reaches the speakers only through the limiter
(`LIMIT`) and the shell's soft clipper, an echo feeds back under 1 (tested with a fake
AudioContext). Never call `shell.tap()` or `sfx.unlock()` while recording: it puts iOS back in its
ambient session; while the microphone is (being) opened the voice and sound buttons do nothing at
all (no offer card over a live microphone). If starting to listen fails, `startCapture` closes the
stream itself. After the gate was passed once, a press asks the Permissions API first and sends a
'prompt' (Android's "only this time", a permission taken back) through the card and the gate again
(`askFirst`); a microphone that opened is not re-checked until the app has been in the background. A card that a press brings up waits until the finger lifts (`afterRelease`), and
the system question after the gate waits a task, so the browser's own click or the gate's Enter
never presses its button. Beer is a cuddly bear, not a monster (Mark's playtest, 20 Nov 2026:
slowed right down it scared): 0.8 times the pitch at 0.9 times the pace (`shift`, made apart by
`pitchShift`: a WSOLA `stretch`, then read faster; never louder than the take) and a low-pass at
2800 Hz; before it was the take at rate 0.62 (pitch and pace both) through 2400 Hz. Voices: Gewoon, Muis, Beer (free, `meta.freeVoices`), Achteruit, Echo,
Koor (three parrots: low, middle, high), Ballon (rising pitch) in the full version; new voices are
processing of the child's own recording only, with a name `papegaai.voice.<id>` and a sign in
`art.js`. Calm: no timers, no scores, nothing to lose. Saved: nothing (only the shell's
`settings.micGate`). Android: `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS` (Capacitor's
`BridgeWebChromeClient` asks for both when the page asks for the microphone, and denies it unless
both are granted), the microphone feature not required; iOS: `NSMicrophoneUsageDescription` in
Dutch and English; `tests/native.test.js` checks both.
Blokkenregen (Block Rain, id `blokken`; Mark, 1 Dec 2026, issue #136: "Tetris"): an original
falling-shapes puzzle. Never use the names "Tetris", "Tetromino" or any of its trademarks, its
seven-colour set, its 10x20 well or its music (code, strings, store texts). Our own shapes (`SHAPES`
in `rules.js`: twos and threes for 3-5, then the square, the long four, the five-square chair and
bridge; never the classic T, S, Z, L or J, tested), cushion blocks in Bazibo's colours with one face per shape (`art.js`). Rules pure
and tested (`tests/blokken.test.js`: turning, moving, landing, full rows, the seeded bag, a careful
player reaching the goal in 200 seeds per age). Calm: the fall is `FALL_MS` (one row a second) for
every age and never speeds up (a falling shape needs a pace, like Slangetje's snake; it is never a
timer on the child and never faster with progress); it stops on any card, the menu and in the
background. Never lost: a shape with no room gently empties the well (`lock` `emptied`, `helps`), and
only that costs a star. A tap turns, a slide moves, a swipe down drops; the buttons act on
`pointerdown`; the well prevents touch defaults so no fling eats the next tap's click. The
completability proof is `tests/blokken.solvable.test.js`: the careful player over `SOLVABLE_SEEDS` seeds
per age, and random children tapping, swiping and dropping: never a stuck well, and the goal from
wherever they stop. Free: ages 3-5
(`meta.freeAges`). Saved: rounds finished per age (`random`), `howSeen`, `lastAge`.
Mollentuin (Mole Garden, id `mollen`; Mark, 1 Dec 2026: "Minesweeper"): an original logic garden.
Never use the name "Minesweeper" or its look (no mines, bombs, explosions, flags, smiley button, grey
raised tiles or coloured digits); our own: moles that sleep, signs with a moon, digits in one ink,
dots for 3-5. The garden is made after the first tap (`makeGarden`: no mole on it or around it) and
kept only if a child's reasoning solves it (`solvable`: single numbers and one number inside
another; tested over 200 seeds per age), and never one the first tap finishes on its own. A tap on a mole only makes it peek (`peeks`, stars), never
an end. Signs by holding a finger (`HOLD_MS`, 700 ms) or the sign tool; the spade on a sign takes it away, a peeked mole keeps its sign; signs are never needed to finish. Always finishable (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): with a sign on every closed square and the garden not done, one sign stands where no mole sleeps; `signsOnly` says so, the line asks to tap a sign away and the signs that can come away glow orange. The completability proof is `tests/mollen.solvable.test.js`: every first tap of every age over `SOLVABLE_SEEDS` seeds cleared by a looking child through `dig`, and random children with the sign line checked on every move and the garden finished from where they are. Free: 3-5.
Saved: gardens per age (`random`), `howSeen`, `lastAge`.
Steen, papier, schaar (Rock, Paper, Scissors, id `sps`; Mark, 1 Dec 2026): the traditional game,
against the otter (random), the owl (loves the stone) or the frog (copies your last hand), habits in
`pick` (pure, seeded, tested). Every outcome has its picture (`why`, `whySvg`), so non-readers see
who won; the count runs only after the child has chosen. No "Lizard Spock" or other franchise
variants. Free: the otter, 3 games (`meta.freeFriends`, `meta.freeBest`). Saved: wins per friend
(`stars`, `wins-<friend>`, through `recordStars`), `lastFriend`, `best`, `count`.
Kralenketting (Bead Patterns, id `kralen`; Mark, 1 Dec 2026: "Pattern recognition"): the patterns
are data (`KINDS` per tier) and one pure generator (`makeQuestion`, tested over 200 seeds per tier
and kind: exactly one option continues the rule, two whole repeats before the gap, numbers 0-100).
A bead is dragged to the empty place or tapped; taps are handled on pointerup. Tiers by what must be
seen, never by speed. Pip (Mark: "een blij diertje"; `birdSvg` in `art.js`, a bird so it differs
from Egeltje's hedgehog and Afval's Bloempje; no ids/url(#)/styles/text, tested) sits beside the line:
it hops and claps on a right bead and gets a bead on its own necklace for every string finished
(`BIRD_BEADS`), looks curious (round eyes, one brow up; never sad or cross) on one that does not fit,
and has a party (wings up, sparkles) at the end and on the end card; still with reduced motion, its
face and pose still changing. Free: tier 1 (`meta.freeTiers`). Saved: stars per round, random per tier,
`howSeen`, `lastTier`.
Woordzoeker (Word Search, id `woordzoeker`, in Puzzels; Mark, 4 Dec 2026: "klassieke woordzoeker
misschien ook leuk met plaatjes? dus een beertje en dan beer zoeken", then "latere leeftijden mag
wel met woorden, maar passend voor de leeftijdscategorie. 4 jaar dus een 5x5 blok of zo"): the tiers
in `TIERS` (`rules.js`): 4-5 a 5x5 grid, three picture words across and down (always one across),
puzzles 5 and 6 one word diagonally down to the right (`dirsFor`, `hardFrom`; Mark, 4 Dec 2026:
"mag ook verticaal en moeilijkste level voor 3-5 diagonaal"; a how-to card `t1d` once), the filler
never a word's first letter (free); 6-7 7x7, a picture with its word, across and down; 8-10 9x9, written words,
also diagonal (still left to right); 9-10 10x10, backwards and upwards too (only at the top level).
Words from the bank (4-5 only `BUILD_WORDS` t2) and from 8 on also the older words of
`letters/older.js` (`OLDER_WORDS`, written only, spelling by `node tools/check-older-words.mjs`, the
rules in `tests/words.test.js`); a word that holds a blocked word forwards or backwards, a palindrome
or one with the lange ij is never hidden (`usable`). `makePuzzle` keeps only a puzzle `problems`
passes (every word once in an allowed direction, no second copy in any of the eight directions, no
BLOCKLIST word or blocked part readable anywhere, no word inside another); seeded per round and
language, so a language change remakes the puzzle in hand. A drag that finds nothing is never
counted; after three in a row Help glows; Help shows a first letter, then the whole word; stars count
help only. The word list (Mark: "woordenlijst ernaast (custom voor woordzoekers)") is a card of the
puzzle's own words, "Woordenlijst" with a count: below the grid on upright screens, a column beside
it sideways and on desktop; 4-5 a picture with a box per letter (a tap shows the letters for a
moment), 6-7 picture and word, 8 on the words; a found word gets a tick, its capsule's colour and a
line through it. Keyboard: one tab stop on the grid, the arrows, Enter on the first and the last letter.
`tests/woordzoeker.solvable.test.js` checks every menu puzzle and 200 seeds per age and language
with its own scanner and plays each to the end by drags and by help alone. Never the same pictures
twice in a row (Mark, 8 Dec 2026): `menuPuzzle` gives the six puzzles of an age no word in common
(the earlier ones' words last, `avoid`), and random puzzles keep a bag per age for the session
(`rememberWords`); no flag, a fix. The bigger word-list tiles hang on `isOn('woordzoeker-groter')`
(the class `wz-groter`), and so does a new seed for every play of a menu puzzle ("Nog een keer"
too), the session's words last (Kleurenkermis's `kermis-meer`). Saved: stars per puzzle,
random per tier, `howSeen`, `lastTier`.
Zweedse puzzel (Picture Crossword, id `zweeds`, in Puzzels; Mark, 4 Dec 2026: "zweedse
kruiswoordpuzzels werken ook misschien?"): clue squares with a picture (from 8 on also a sentence,
`clues.js`, shown in the clue bar) and an arrow, the word from the next square right or down. Tiers in
`TIERS` (`rules.js`): 4-5 a mini of two `BUILD_WORDS` t1 words crossing, 6-8 big keys (the letters
needed and 2 more; free, with t2-1 and t2-2 in `meta.freeRounds`); 6-7 four picture words of 3-5
letters, the puzzle's letters and 4 more; 8-10 five words of 4-7 letters, pictures and sentences, 14
keys per word (`p.keys[i]`). `makePuzzle` keeps only a puzzle `problems` passes (a clue square right
before each word, never on a letter or shared; every run of 2+ letters is exactly a word; crossings
share their letter; connected; every letter on its word's keys). A right word turns green and is kept
(`lockedCells`); a full wrong word says "Bijna!"; `helpFor` marks unmarked wrong letters, then puts
the first marked one right, else gives the next letter: always a step forward; stars count help only.
A written clue never holds its answer (tested). After Mark's playtest (4 Dec 2026: "zweeds mag de
puzzle groter. oogt klein ... een hover met woord als het kan") the grid fills its room up to
`MAX_CELL` per age (128/104/96 px), and a picture clue shows its word in a small label (`.zw-tip`,
`aria-hidden`, no pointer events, never focused, not help): on hover with a mouse, on touch after a
long press or a second tap on the picked clue, for two seconds; above the clue, under it when there
is no room. `tests/zweeds.solvable.test.js`: every menu puzzle
and 200 seeds per age and language checked on their own, typed to the end, and random children who
then only tap Help always finish. Saved: stars per puzzle, random per tier, `howSeen`, `lastTier`.
The transfer keeps up to `MAX_GAMES` (96) game sections (`web/js/transfer.js`; 32 dropped the last games
once the app had 32; 36 since batches 1 and 2; `tests/transfer.test.js` checks every game in `GAMES` travels).
Verf mengen (Mixing Paint, id `verf`; Mark, 4 Dec 2026: "iets van een verf meng spelletje. leren
kinderen hoe dat werkt."), in Creatief: paint mixes subtractively, never by RGB averaging (yellow +
blue would be grey). `mix.js` is our own model (no library): each coloured pot is a point in a
red-yellow-blue cube, a mix the drop-weighted average scaled so its strongest pigment is 1 (only the
ratio counts), turned into a colour between eight hand-picked `CORNERS` (brown where all three are
full, so complementary pairs and all three primaries head for brown); white and black mixed in by
amount, black twice as strong. Every colour has a name (`nameOf`: the step of the 12-step wheel or
bruin only when all three pigments are ¾ or more, greyish below that, with licht/donker/grijsachtig, black weighed by its strength, roze for light red, wit/zwart/grijs; the patterns follow the name); a target matches only
within ΔE `TOLERANCE` and with the same name. `tests/verf.test.js` checks the key mixes by hue
(red + yellow orange, yellow + blue green, red + blue purple, all three and every complementary pair
brown, 2 yellow + 1 red between orange and yellow, white lighter, black darker) and that every match
has the target's name; change a corner or the model only with those tests green. Rounds in
`rules.js` (5 questions, 6 rounds per age): t1 (3-5, free) two pots to see what they make and goal
cards ("Maak groen" with a frog that colours in), the three primary mixes only; t2 (6-7) a target
drop by drop with red, yellow, blue, white and black, the calm meter (`meterLevel`, five steps with
words), the line naming the mix and the next step (`nextStep`: add, or take a pot away, or start
again), the tip (the recipe) after `TIP_AFTER` drops or a clean; t3 (8-10) the tertiaries with the
wheel, "which two colours made this brown?" (one complementary pair among `BRIGHT_PAIRS`) and the
empty place on the wheel; the studio (full version). Never wrong: a pair or option that is not it
is named and counted once; after `MAX_TRIES` the right pots or option glow; stars count mistakes
(a wrong pair, Eentje terug, Schoonmaken, the tip). Colour-blind playable: every colour named on
screen and in the live line (no voice: "spoken" is the screen reader), every target in words, and
Patronen (menu, `patterns`) marks each pigment (red dots, yellow /, blue \, bold or thin by
strength; every wheel step its own pattern, tested). The swirl and the colouring-in are still with
reduced motion. Drawings in `art.js` (no ids, `url(#)`, style attributes or text; the goal
pictures are Kleurenkermis's `thingSvg` plus our grapes and violet; the CSP allows no style
attribute, so `--kk-ink` is set from code). The completability proof is `tests/verf.solvable.test.js`.
Free: t1 (`meta.freeTiers`); the full version adds t2, t3, the studio and random rounds. Saved:
stars per round, random rounds per tier, `howSeen` (per tier and `studio`), `lastTier`, `patterns`
(shapes `sanitizePayload` already knows; a transfer round trip is tested).
Disco (id `disco`; Mark, 1 Dec 2026: "I dance cube", then "een disco die wat liedjes afspeelt", so
free play, never a copy-the-moves game): a room drawn in code (a disco ball, two soft spotlights, a
floor of six tiles) with three dancers of our own (`art.js`: Blokje the cube in the middle, Bol the
ball, Punt the triangle; different by shape and colour, tested; nothing from any dance game or
franchise; arms and legs are groups CSS moves). A tap on a dancer: its next move in turn
(`nextMove`); the move buttons: all three; a move's sound on the next half beat while a song plays
(`moveBeat`). The lights (`LIGHTS`, soft colours) change at most once a beat with a fade, never a
strobe (tested: under 2.2 Hz at the fastest song), and stand still with reduced motion, where a move
shows as its pose. The songs are data in `songs.js`, written for this app (8 bars in C major or A
minor; every bar's melody starts on a chord note, tested), played by `web/js/music.js`. The music
stops on leaving and in the background (the context suspended; smoke-tested). Free: two songs
(`meta.freeSongs`); the song buttons are a tool on the play screen like Papegaai's voices (the locked
ones after the free ones, no fold). Saved: `lastSong`.
DJ-set (id `dj`; Mark: "Djset"): four tracks (beat, bass, melody, fun) of three loops in `mix.js`,
written for this app; the pitched ones keep to C major pentatonic on the beat so any mix sounds good
(tested). Everything runs on one beat clock (`web/js/beat.js`): a loop is phase-locked to the global
clock (`loopEvents`), a tap switches on the next half beat (`tapLoop`, `SWITCH_GRID`), the old loop
plays until then; a scheduler that walks on window by window plays every note exactly once (tested
with odd windows). Volumes per track (0-10, `music.setVolume` per channel, never above 1) and a tempo
of 80-140 for all, on sliders of our own (role slider, a 44 px thumb, the keyboard too). A recorded
set is the start mix and every change by beat (`newSet`/`record`/`endSet`, at most `MAX_SET_BEATS`
and `MAX_SET_EVENTS`), kept as a short text (`setText`, `D1|bpm|loops|vols|length|q:change,...`)
in `games.dj.set` through `saveGameOption`; `isSetText` checks its exact shape, and
`sanitizePayload` takes it only in DJ-set and only when it passes (tested). It is stored on the
device only, never sent anywhere. `playSet` plays it back applying each change at its beat (tested:
the notes equal the live mix's, beat for beat). Free: two loops per track, the sliders and recording
(`meta.freeLoops`); the scratch record and the toetjes (Mark, 1 Dec 2026; `scratch.js` pure and tested: angles, the short way round, `scratchRate` (one turn a bar is normal, at most `MAX_RATE`), `restAngle`, the pads `FX` (after Mark's playtest: a snare build-up, a drum roll, a laser, a ta-da and a formant-synthesised "oh yeah!"; the horn and rewind gone) and pentatonic `KEYS` that play the pad tapped last (`keySound`, `keyNote`), and a crossfader from the loops to the record and pads (`crossfade`: both full in the middle, one side fading to its end, never below `FADER_FLOOR`); the sound `music.scratchVoice`: our own sample made on the device, forwards and backwards, quiet, stopped on lift, leaving and the background) are free too; the pads are a tool, a locked one keeps its place with a padlock. Saved: `set`, `bpm`.
The music of both lives in `web/js/music.js` (its own audio context as in Drumstel's `sound.js`; a
lookahead player on `beat.js`'s clock; instruments synthesised in code, no samples; `VOLUME` 0.5,
lower than Drumstel's, a limiter `LIMIT` and the shell's soft clipper; follows the sound setting;
`stopAll` and `suspend` for the background). `sanitizePayload` takes up to `MAX_GAMES` (96) game
sections since batches 1 and 2 made 36 (it was 32: a 33rd game would have been dropped on transfer).
Aankleden (Dress Up, id `aankleden`, in Creatief; Mark, 4 Dec 2026: "Die ene poppetjes die je hebt kan je
kleren voor maken ... broekjes, shirts, jurken of accessoires (stropdas, strikjes, haarclipjes, vleugels,
staarten, etc)" and "een optie om je eigen shirt of broek in te kleuren"): the child dresses Disco's three
friends, drawn from Disco's own parts (`dancerParts`, `BUILD` in `disco/art.js`; keep `dancerSvg`'s output the
same when you touch them). The catalog and its rules are pure in `catalog.js` (one piece per slot, a dress
instead of a top and trousers, `toggle`/`wear`/`cleanOutfit`); body-fitted pieces are cut by `fit.js` from
each friend's outline (`halfWidth`; a shirt from the arm line with the neckline under the face, sleeves from
the body edge, trousers on the legs); accessories are drawn in their own frame in `items-art.js` (drawn by
agy from our brief, checked by hand) and placed at `ANCHORS`. A new piece needs an entry in `ITEMS`, a drawing
(a case in `garmentLayers` or a fragment with its frame), `aankleden.item.<id>` and `aankleden.the.<id>` in
both languages, and must pass `tests/aankleden.test.js` (inside the window, glasses on the eyes, hats on the
head, no ids/url(#)/styles/text). For everyone: never "boys" or "girls", never "zijn" or "haar" for a friend
(tested). The own clothes (`mijnshirt`, `mijnbroek`, `mijnjurk`) are colouring pages coloured through
`colour-in.js`, the same part ids on the page and on every friend, saved with `saveArt`. Tap or drag a piece
on (taps on click; a drag starts after `DRAG_START` px, `touch-action` pan-x upright and pan-y sideways so the
catalog still scrolls, the click after a drag eaten), a tap again takes it off; every piece a button with its
name visible and `aria-pressed`, a live line for every change. `tests/aankleden.solvable.test.js`: every
piece on and off on every friend, over every other piece, and random children. Free: `FREE_ITEMS` (13
pieces) and the own clothes; locked pieces come after the free ones in their tab with a padlock (a tool on
the play screen, no fold). Saved: `outfits` (per friend), `lastFriend`, `howSeen`, `art` (the own clothes),
`prints`. "Uit mijn tekeningen" (Mark, 5 Dec 2026: "overbrengen, na opslaan in vrij tekenen"; its release flag
`RELEASE['aankleden-print']` in `web/js/release.js`, checked with `isOn`, on since his "live"), the last card
under Kleur zelf, puts a drawing from Tekenen's album on `mijnshirt` (below the neckline, `printBox`) or
`mijnjurk` (the skirt) as a print (`PRINT_ON`): `prints` keeps only the drawing's id; `print.js` draws the
drawn part (`contentBox`) scaled by `placement` (fill, at most `GROW` times "all fits") on a canvas clipped to
the garment path and hands art.js an `<image>` with a `data:` URL (never a clipPath or id); art.js redraws the
outline over it. Without a canvas (the tests) nothing is drawn. The friend in other games (Mark, 5 Dec 2026: "ook
leuk terug te zien in sommige games (maar nooit tamagotchi achtige dingen)"; its release flag
`RELEASE['aankleden-friend']` in `web/js/release.js`, on since his "live"; while off every friend is drawn as before and no cameo): `wardrobe.js` (read only: no writes,
no clock, no words or buttons, tested) gives Disco's three dancers and Beweegdisco's Blokje their saved outfit
(`dressedDancerSvg`: sleeves in `dn-arm-*`, trouser legs and shoes in `dn-leg-*`, the rest in `dn-body`; with
nothing on exactly `dancerSvg`) and the friend dressed last a cheering cameo on the end cards of Woordzoeker,
Zweedse puzzel and Legpuzzel (`cameoSvg`, aria-hidden, `.bz-cameo` in style.css, still with reduced motion; none
when nobody is dressed). Never a care mechanic: no needs, hunger, moods, reminders or streaks. Smoke part `friend`.
Mijn tuintje (My Garden, id `tuintje`, in Creatief; Mark, 4 Dec 2026: "een tuintje die je kan versieren met
bloemen, struiken, bomen, vogeltjes en diertjes, etc. En dat er ook een optie is om je bloemen zelf in te
kleuren"): the rules are pure in `garden.js` (a place is x, y in percent, on the lawn from `GROUND_TOP`, a
butterfly in the air; `plant`, `move`, `remove`, `freeSpot`, `drawOrder`; at most `MAX_PLANTS` (32), so the
garden is one option of 32 small values (`encode`/`decode`, `{ p0: 'id:x:y' }`) and travels through
`sanitizePayload` as it is). The things are drawn by agy in `garden-art.js`, each standing on its ground point
with a measured frame; a new one needs an entry in `ITEMS` (its size), a drawing and frame,
`tuintje.item.<id>` and `tuintje.the.<id>` in both languages, and must pass `tests/tuintje.test.js`. Every
thing in the garden is a button of 44 px or more (`MIN_TARGET`), picked by a tap, then dragged, moved with the
arrow keys or taken away with the bin or Delete; a drag back into the catalog takes it away. The catalog
looks like Aankleden's (its `ak-` classes; the rooms share `.ak-room`). Birds hop, the butterfly flutters,
flowers sway: CSS on the drawing only, under `prefers-reduced-motion: no-preference`. Own flowers
(`eigen1`..`eigen6`, `OWN_KINDS` tulip, daisy, round flower) are colouring pages through `colour-in.js`; a new
one is kept once it has a colour (`ownKinds`, `saveArt`). `tests/tuintje.solvable.test.js`: every thing in by
a tap and a drop, moved, out, and random children. Free: `FREE_ITEMS` (10) and the own flowers. Saved:
`plants`, `ownKinds`, `howSeen`, `art`.
Gevoelens (Feelings, id `gevoelens`, in Leren; proposed 5 Dec 2026, Mark 7 Dec 2026: "Gevoelens en planeten
mag altijd via accept"): Disco's three friends (bodies, colours and legs from `disco/art.js`) show blij,
verdrietig, boos, bang, verrast or trots, each with its own face and pose (`art.js` `friendSvg`, `headSvg`,
`feelingFace`; `rustig` after something helps). The data and rounds are pure in `rules.js`: `STORIES` (a friend,
a picture, the feeling most children name), `HELPERS` (only for verdrietig, boos and bang; every helper offered
helps, so any pick is good), `MIXED` (two feelings at once; `away` lists feelings that fit for some children and
are never offered), `METERS` (three stories of one feeling from a little to a lot); `CLOSE` pairs never stand
side by side as options; `choose` never counts anything, after `MAX_TRIES` (2), or once only what fits is left, what fits glows; oké, where it is a face (3-5 with `gevoelens-ok`), is always accepted (`okAlways`, `accepted`; Mark, 9 Dec 2026: a safe choice, never a hint); `starsFor` is
always 3 (progress only). More on the positive side (Mark, 8 Dec 2026, "ratio 2:1"): a round has 6 stories,
each with a mood from `TIERS[tier].moods`, so it holds at least two nice moments (blij, trots, verrast,
rustig) for every difficult one (verdrietig, boos, bang). It never has two difficult moments in a row and
it starts and ends nice. A thermometer counts as three moments (`moments`, `balance`, tested over every
round). The pool has twice as many nice stories as difficult ones. The child goes on with Verder, never by a clock. The story and helper pictures are
drawn by agy in `pics.js`; a new story needs an entry, a picture, `gevoelens.story.<id>` and `gevoelens.why.<id>`
in both languages and must pass `tests/gevoelens.test.js`. Questions are about a friend, never about the child, and so is every line around a story (no "je", "you" or "du"; Mark, 10 Dec 2026; `tests/gevoelens-meer.test.js`).
**Nothing about how the child feels, or what the child picked, is stored or sent**: saved are only `stars` and
`howSeen`; the test reads every `store.` call in `gevoelens.js` and fails on browser storage,
network or analytics in the folder. Never "zijn"/"haar"/he/she for a friend (tested). Free: t1. Release flag
`gevoelens` (`'test'`). Smoke part `gevoelens`. Two free corners above the rounds (`extras.js`, Mark 7 Dec 2026):
"Hoe voel jij je vandaag?" (a mirror moment; the pick is never stored, sent or kept after its card: the test reads
its click handler) and "Teken een gevoel" (an empty smiley on Tekenen's drawing model; dropped on leaving unless the
child keeps it in Tekenen's album with `saveDrawing`, never with the feeling). The drawing is never judged or
recognised (Mark, 8 Dec 2026): the card thanks the child and names the feeling the child chose. Nothing in
`extras.js` reads its pixels (tested). One tile: Mark sees one emotion game.
Planeten (Planets, id `planeten`, in Leren; proposed 5 Dec 2026, Mark's "Maak maar" of 7 Dec 2026; release
flag `planeten`, `'test'`): every number is in `facts.js` (pure) from NASA's Planetary Fact Sheet, the moons
from NASA Science as of 2025, sources in its header and in `docs/games/planeten.md`; `tests/planeten.test.js`
checks them against a second copy. Real facts only, rounded for children: the giants' moons said as "meer
dan 90 / 250 / 25 / 15 bekende manen", a lower bound (new ones keep being found) and never asked as a number;
the jump is 50 cm × 9.8 / g to 5 cm, and for the giants the game says there is no solid ground ("als je op de
wolken kon staan"); eight planets (no Pluto; the Moon only as a moon); never a question that hangs on a few percent
(`clearlyApart`: not Venus against the Earth in size, not Uranus against Neptune). A new fact needs its
source. Every round starts with a solar system that turns a little (Mark, 7 Dec 2026: "Planeten is zo veel te
moeilijk voor 3-5. kunnen we een zonnestelsel maken dat een beetje te draaien is en dat de kleuter de planeten
sleept?"): the Sun in the middle, a round orbit per planet, the child drags each planet from the tray to its
spot (or taps it, then the spot; real buttons with names, the arrow keys turn it). The geometry is pure in
`orbit.js`: `LAYOUTS` per number of planets (spot size, angles found by a search: no two spots closer than
`SPACING` at any angle, all inside the square, clear of the Sun), `dropSpot` (near its own spot it snaps in,
right on another empty spot it is a try, anywhere else nothing), the turn follows the finger (`turnBy`) and
coasts a little on letting go (`releaseSpin`, capped at `MAX_SPIN`, gone within a second by `coast`), with
reduced motion not at all; it never turns by itself. A try floats the planet gently back (at once with reduced
motion), counted once per planet; after `ORBIT_TRIES` (counted per planet) its own spot glows stronger and shows its ghost; while a child carries or holds a planet, only that planet's own spot may glow stronger. The
rounds are pure in `rules.js`: t1 (3-5) three or four planets that look nothing alike (`T1_SETS`), every spot
glowing with its planet's ghost, round a big Sun clearly bigger than every planet (`BIG_SUN`; Mark, 8 Dec 2026:
"de zon op de achtergrond. weten ze gelijk dat die veel groter is"), and when all are placed the planets go slowly
round it, the inner ones faster (`showSpeeds`, `SHOW_MS`; with reduced motion nothing moves and the Sun glows); t2
(6-7) the moons (Mark: "Age 6-7 drag the moons? leuker"): two or three planets in rows, a spot per moon beside each
(`MOON_ROUNDS`, `MOONS` in `facts.js` from NASA's satellite fact sheets: the Moon, Phobos, Deimos, the four big
moons of Jupiter, Titan, Enceladus, Triton; countable, a giant says "4 van de meer dan 90 manen"), each spot with
its moon's ghost, dropped by `dropNear` on the spots as measured on screen, then three questions of three options
(big or small, warm or cold, moons); t3 (8-10) all eight round a bigger Sun (`SUN_DISC`), then four questions
starting with the jump, only where you jump clearly higher than on the Earth (`JUMP_BODIES`: Mercury, Mars, the
Moon, Io, Europa, Ganymede, Titan; Mark: "lager hoeft niet"), Blokje jumping three times up to the height; every question exactly one clearly right, tested over 200 seeds per tier,
every round played to the end at random angles in `tests/planeten.solvable.test.js`. The planets and the Sun
are agy's drawings from our brief (`planet-art.js`, checked by hand); the Sun has Disco's kind of face and is
never sad; Blokje jumps in the 8-10 scene (still under reduced motion). The play area is a calm night sky with
stars, still (no twinkle: it kept the page drawing and made input lag), its text light. A question waits for "Volgende
vraag" (time to read the fact), no timers. Free: Het zonnestelsel and t1. Saved: stars, `howSeen`,
`lastTier`, `seen`. Smoke part `planeten`.
Afval sorteren (Sort the Rubbish, id `afval`; Mark: "Afval sorteren"): the bins and things are data
in `items.js` after Milieu Centraal's national guidance (sources in its header and in
`docs/games/afval.md`): gft, papier, pmd (with drink cartons), glas (jars and bottles; a drinking
glass is rest), rest, and for 8-10 `winkel` (batteries and anything with a plug or battery back to
the shop). Regional differences (nascheiding, drink cartons) are named in the docs; things whose bin
depends on the town or on dirt stay out (plastic bags, tissues, a greasy pizza box, deposit bottles
and cans, textiles; tested that they are absent). Every thing needs a picture in `ITEM_ART`, a tier,
`afval.item.<id>` and `afval.why.<id>` in both languages (tested); Mark checks the list. Rounds and a
choice are pure in `rules.js` (200 seeds per tier: the tier's bins and things only, every bin in a
round, no thing twice, from 6-7 on at least half new things; the menu's rounds show every thing new
at that age). Drag the thing to a bin or tap the bin (pointer events on the thing, `touch-action:
none`); right: the why line; not right: the bin greys, the line names it, counted once per thing,
after `MAX_TRIES` the right bin glows. `starsFor` counts mistakes only. Bins carry a sign as well as
their colour, and are big (Mark's playtest: "mogen de prullenbakken iets groter"; pictures 76 px or more on phones, 120 on tablets, never over the thing or its line, smoke-tested at five sizes). Bloempje (Mark: "iets van een blij diertje of blije bloem"; `flowerSvg` in `art.js`, no ids/url(#)/styles/text, tested) grows a stage per thing sorted, hops on a right bin, looks puzzled (never sad or cross) on one that does not fit, and dances in full bloom at the end and on the end card; still with reduced motion, its face still changing. No timers, no voice; the shell's `plink`, `boop`, `chime`. Free: t1 (`meta.freeTiers`).
Saved: stars per round, `howSeen`, `lastTier`.
Beweegdisco (Move Disco, id `beweeg`, in Actie; Mark, 1 Dec 2026: "misschien disco een fitness variant maken? dat kinderen leren bewegen. mag onder actie"): Blokje shows a move to one of Disco's songs, the child does it in the room; a picture of a child doing it (`MOVE_ART`), the word big and eight dots counting on the beat; by itself (Mark, 1 Dec 2026: "moet vanzelf gaan, niet tussendoor naar next klikken"): two counts of eight (`BEATS_PER_MOVE`), then one bar showing the next move (`PREVIEW_BEATS`, the dots counting down), then the next; a small optional skip button. The moves and a session are pure in `plan.js` (tested over 200 seeds per length and mode: only the safe moves (`MOVES`; no headstands, rolls, chairs, equipment or partners), the warm-up and cool-down always calm, never the same move twice in a row, never two bouncy ones in a row or one next to the warm-up or cool-down, no jumping in the calm mode (`CALM_BPM`), a freeze in the lively one, 2 to 5 minutes at every song's tempo). No camera, microphone, score, stars, timer on screen or competition; nothing spoken. The music (Disco's songs on `music.js`) stops on pause, leaving and in the background (the session waits). The parents' note (room around the child, stop when tired) is in `docs/games/beweeg.md`. Free: the short session with Disco's two free songs (`meta.freeLengths`, `meta.freeSongs`). Saved: `lastLength`, `lastMode`, `lastSong`, `howSeen`.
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
The flying bubble follows the path planned by `planShot` in `grid.js` (the same trace as the
aiming guide), so it always lands in the ghost cell; keep it that way.
