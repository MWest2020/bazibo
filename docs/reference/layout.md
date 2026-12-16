# Layout

| Path | What |
|---|---|
| `web/index.html` | the page: home, settings, the game screens and the overlay card |
| `web/js/main.js` | the shell: screens, tiles, settings, the offer, the parental gate, service worker registration |
| `web/js/brand.js` | brand name and tagline (the one place to change them) |
| `web/js/games.js` | the games in the app and their tiles (ready or coming soon) |
| `web/js/game-loaders.js` | each game's code, loaded on demand or at idle ([first load](first-load.md)) |
| `web/css/splash.css` | the first paint: the paper page, the mark and a late spinner, before the app's styles ([first load](first-load.md)) |
| `web/js/tile-art.js` | the home tiles' pictures, written by `tools/gen-tile-art.mjs` (`npm run tiles`) from each game's art |
| `web/nl/spellen/`, `web/en/games/`, `web/nl/leerkrachten/`, `web/en/teachers/`, `web/img/site/`, `web/css/site.css`, `web/llms.txt`, `web/llms-full.txt` | the website's own pages (a page per game, for teachers, privacy for schools, llms.txt), website only: written by `tools/gen-site.mjs` (`npm run site`), screenshots by `tools/site_shots.py`, kept out of the worker and the apps by `tools/site-only.mjs` and `tools/strip-site-only.mjs` ([seo](seo.md#game-pages)) |
| `web/js/groot.js`, `web/css/groot.css` | the large-screen tier for classroom displays: the tiers, the class `groot-scherm`, `uiScale()`; the sheet is made by `tools/gen-groot-css.mjs` (`npm run stamp`), [large screens](large-screens.md) |
| `web/js/home-grid.js` | the home screen's tile grid (pure): balanced rows per section, every section as wide as the widest |
| `web/js/sections.js` | Onderdelen op het beginscherm (pure): which sections a parent switched off, never the last one |
| `web/js/sections-ui.js` | Onderdelen op het beginscherm (flag `'ouders-secties'`): the block in Settings, the gate, the screen with Aan / Uit per section, built only with the flag on |
| `web/js/speeltijd.js` | Rustig stoppen (pure): the choices, the play clock that counts only while visible, the rest after the closing card, the calm screens |
| `web/js/speeltijd-ui.js` | Rustig stoppen (flag `'ouders-speeltijd'`): the block in Settings, the gate, the screen with the choices, the closing card, built only with the flag on |
| `web/js/voorlezen.js` | Voorlezen (pure, and the reader): the choices, the own voice or else the on-device voice for the app's language, the text in pieces, the play screens' lines (`PLAY_LINES`), `speakerFor` for a menu |
| `web/js/voorlezen-clips.js` | Voorlezen's own voice: sentences, keys, templates and the plan (pure, shared with `tools/voorlezen/plan.mjs`), and the player (the index and a pack fetched from the app's own files when needed, played with Web Audio) |
| `web/voorlezen/` | Voorlezen's own voice: `<lang>.json` (the index) and `<lang>/*.ogg` (packs of sentences, Ogg Opus), made by `tools/voorlezen/` (plan.mjs, render.py, check.py); never precached, in the apps only with the flag `true` (`ON_DEMAND` in `tools/site-only.mjs`) |
| `web/js/voorlezen-ui.js` | Voorlezen (flag `'voorlezen'`): the block in Settings, the gate, the screen with the choices, the speaker buttons on how-to cards, headers and menus, built only with the flag on |
| `web/js/favorites.js` | Mijn spelletjes (pure): the starred tile keys, read, toggle, merge, which to show |
| `web/js/home-favorites.js` | Mijn spelletjes on the home screen (flag `'home-mijn-spelletjes'`): the bar, the choosing mode, the section on top, built by script only with the flag on |
| `web/js/i18n.js` | Dutch and English strings, language choice |
| `web/js/storage.js` | the save document, migration, Preferences in the apps, localStorage on the web |
| `web/js/unlock.js` | the purchase state (store answer, offline cache) and free tiers |
| `web/js/billing-native.js` | billing adapter for the apps (cordova-plugin-purchase: Play Billing and StoreKit) |
| `web/js/parental-gate.js` | the adult question before buying or restoring |
| `web/js/random.js`, `web/js/gen-worker.js` | random play: seeds, the "Random" cards, running a game's generator in a worker |
| `web/js/bubble-art.js`, `web/js/audio.js` | the bubble look and the synthesised sounds (shared) |
| `web/games/papegaai/` | Papegaai (Parrot): `meta.js` (free part), `effects.js` (pure), `sound.js` (microphone and voices), `capture-worklet.js`, `art.js` (the parrot), `papegaai.js` (the screen) |
| `web/games/lachspiegel/` | Lachspiegel (Funny Mirror, website only): `meta.js` (free part, `webOnly`), `effects.js` (the effects as JS and GLSL, the cover fit, the 2D strips; pure), `art.js` (the tile, the effect pictures, the parent's card), `lachspiegel.js` (menu, the gate, the camera and the mirror), `strings.js`, `lachspiegel.css` |
| `web/games/doolhof/` | Egeltje (garden maze): `meta.js` (free part), `maze.js` and `rules.js` (pure), `art.js` (garden, hedgehog, crows), `doolhof.js` (the screens) |
| `web/games/treintje/` | Treintje (Train Tracks): `meta.js` (free part), `generate.js` (the puzzles, pure and seeded), `rules.js` (pure: steps, drags, the track's shape), `art.js` (grass, railway, stations, fences, the train, the tile), `treintje.js` (the screens) |
| `web/games/codeer/` | Code: `meta.js` (free part), `rules.js` (pure: the garden, running the cards, the jump card, Herhaal, laying and taking away cards, the solver, stars and help), `puzzles.js` (the 48 menu puzzles, written by `tools/gen-codeer.mjs`), `art.js` (the garden, the cards, the tile; Egeltje from Egeltje's art), `codeer.js` (the screens), `strings.js`, `codeer.css` |
| `web/games/blokken/` | Blokkenregen (Block Rain): `meta.js` (free part), `rules.js` (pure: shapes, turning, landing, full rows, the gentle emptying, a careful player), `art.js` (blocks with faces, the well, the shadow, the tile), `blokken.js` (the screens) |
| `web/games/mollen/` | Mollentuin (Mole Garden): `meta.js` (free part), `rules.js` (pure: gardens made after the first tap, solvable by looking, digging and signs), `art.js` (lawn, soil, moles, signs, the tile), `mollen.js` (the screens) |
| `web/games/sps/` | Steen, papier, schaar (Rock, Paper, Scissors): `meta.js` (free part), `rules.js` (pure: outcomes, the pictures of why, matches, the friends' habits), `art.js` (hands, friends, the rule pictures, the tile), `sps.js` (the screens) |
| `web/games/zweeds/` | Zweedse puzzel (Picture Crossword): `meta.js` (free part), `rules.js` (the tiers, the generator, its checks and the typing rules, pure), `clues.js` (the written clues of the older words), `art.js` (arrows, the speech bubble, the tile, the how-to picture), `zweeds.js` (the screens) |
| `web/games/woordzoeker/` | Woordzoeker (Word Search): `meta.js` (free part), `rules.js` (the tiers, the generator and its checks, pure), `art.js` (the tile, the how-to picture, the found colours), `woordzoeker.js` (the screens); its older words in `web/games/letters/older.js` |
| `web/games/kralen/` | Kralenketting (Bead Patterns): `meta.js` (free part), `rules.js` (the patterns as data and their generator, pure), `art.js` (beads, the string, the tile), `kralen.js` (the screens) |
| `web/games/planeten/` | Planeten (Planets): `meta.js` (free part), `facts.js` (the planets' numbers from NASA's fact sheet, the jump, the rounding; pure), `rules.js` (the order rounds and the questions, seeded; pure), `planet-art.js` (the planets and the Sun, drawn by agy from our brief), `art.js` (ghosts, the Sun's faces, the jump scene, the tile), `planeten.js` (the screens) |
| `web/games/verhalen/` | Verhalen (Stories): `meta.js` (free part), `stories.js` (the stories as data, the page turn, the swipe, the map pin; pure), `scenes.js` (every page's picture as data), `art.js` (backgrounds, characters, covers, the map, the tile), `strings.js` (the retellings in three languages), `verhalen.js` (the screens) |
| `web/games/weetjes/` | Weetjeskaarten / Dierenweetjes (Animal facts): `meta.js` (free part), `cards.js` (the 30 cards, their pictures and every fact's sources), `rules.js` (pure: the age bands, the day number, the daily stack, this week's cards, the thing to do), `art.js` (the animals re-wrapped from Letters' word pictures and Kwartet's cards, the tile, the menu pictures), `strings.js` (every card's texts per age band in Dutch, English and German), `weetjes.js` (menu, card, Klaar voor vandaag, the week's cards), `weetjes.css` |
| `web/games/kamertje/` | Kamertje verhuren (Dots and Boxes): `meta.js` (free part), `rules.js` (pure: the boards per age band, lines, boxes, the extra turn, the end, the finger from dot to dot, the arrow keys over the lines), `ai.js` (the computer at three levels, chain counting for hard; pure, seeded in the tests), `art.js` (the friends' colours and signs, the menu boards, the tile), `kamertje.js` (menu, board, touch and keys), `strings.js`, `kamertje.css` |
| `web/games/tafels/` | Tafels (Times Tables): `meta.js` (free part), `rules.js` (pure: the choice of tables, the rounds, the near misses, the helping sum, stars per round and per table), `art.js` (the dots, the tile, the menu picture with Disco's Bol), `tafels.js` (menu and play screen), `bord.js` and `bord-ui.js` (Tafelbord), `blik.js` and `blik-ui.js` (Blikjes spuiten: the round, a squirt, the cans, the squirter and the jet), `strings.js`, `tafels.css` |
| `web/games/tekenles/` | Leren tekenen (Learn to draw): `meta.js` (free part), `lessons.js` (the twenty drawings as data: steps with SVG path data and the key of their words), `paths.js` (pure: the helpers that write the paths, and reading them into lines), `check.js` (pure: the gentle look at a child's line, never "wrong"), `art.js` (the menu pictures and the tile), `tekenles.js` (menu, the steps, colouring in with Tekenen's `render.js`, keeping in Tekenen's album) |
| `web/games/verf/` | Verf mengen (Mixing Paint): `meta.js` (free part), `mix.js` (the subtractive paint model and the colour names, pure), `rules.js` (the rounds, pure), `art.js` (pots, palette, patterns, the colour wheel, the tile), `verf.js` (the screens) |
| `web/games/keuken/` | Keukentje (Little Kitchen): `meta.js` (free part), `dishes.js` (the dishes, ingredients, sources, groups and recipes), `rules.js` (pure: rounds, taps, stars), `art.js` (every picture and the kitchen), `keuken.js` (the screens) |
| `web/games/winkel/` | Winkeltje (Little Shop): `meta.js` (free part), `rules.js` (pure: the rounds, `fewest`, what is missing or over, in cents), `art.js` (coins, notes, the things, the tile), `winkel.js` (the screens) |
| `web/games/kermis/` | Kleurenkermis (Colour Fair): `meta.js` (free part), `colours.js` (the inks, the things of 3-5 and the button shapes), `rules.js` (pure: rounds, taps, stars, the race and the turtle), `art.js` (every drawing, the chameleon and the stall), `kermis.js` (the screens) |
| `web/games/verstop/` | Verstoppertje (Hide and Seek): `meta.js` (free part), `rules.js` (pure: rounds, looks, stars, where the spots stand), `art.js` (animals, creatures, spots, scenes), `verstop.js` (the screens) |
| `web/games/aankleden/` | Aankleden (Dress Up): `meta.js` (free part), `catalog.js` (the pieces, slots and tabs; putting on and taking off, pure), `fit.js` (the tailoring: clothes cut to each friend's outline, the anchors, pure), `items-art.js` (the accessories, drawn by agy from our brief), `art.js` (the friends dressed, every piece's picture, the own clothes' pages, the tile), `aankleden.js` (the screens); colouring with `web/games/kleuren/colour-in.js` |
| `web/games/tuintje/` | Mijn tuintje (My Garden): `meta.js` (free part), `garden.js` (the things, where they stand, planting, moving, taking away, the save's shape; pure), `garden-art.js` (the things, drawn by agy from our brief), `art.js` (the garden, the own flowers' pages, the tile), `tuintje.js` (the screens); the catalog looks like Aankleden's, colouring with `web/games/kleuren/colour-in.js` |
| `web/games/disco/` | Disco: `meta.js` (free part), `songs.js` (songs, moves, lights; pure), `art.js` (the dancers, the ball, the signs, the tile), `disco.js` (the screen) |
| `web/games/dj/` | DJ-set: `meta.js` (free part), `mix.js` (loops, the mix, a recorded set; pure), `art.js` (track signs, pads, the tile), `dj.js` (the screen and its sliders) |
| `web/games/afval/` | Afval sorteren: `meta.js` (free part), `items.js` (the bins and things, after Milieu Centraal), `rules.js` (rounds, a choice, stars; pure), `art.js` (things, bins, the tile), `afval.js` (the screens) |
| `web/games/gevoelens/` | Gevoelens (Feelings): `meta.js` (free part), `rules.js` (the feelings, stories, helpers, mixed feelings, thermometers, rounds and a tap; pure), `pics.js` (the story and helper pictures, drawn by agy from our brief), `art.js` (the friends with a face and pose per feeling, from Disco's friends; the thermometer, the tile), `gevoelens.js` (the screens) |
| `web/games/schenken/` | Limonade: `meta.js` (free part), `rules.js` (pours, the solver, `minMoves`, the levels; pure), `levels.js` (the seed and kinds of every menu level, written by `tools/gen-schenken.mjs`), `table.js` (the animals at the table: who sits there, who drinks, the moods; pure), `art.js` (the glasses, the signs, the tile, the animals), `schenken.js` (the screens) |
| `web/games/beweeg/` | Beweegdisco: `meta.js` (free part), `plan.js` (the moves, a session; pure), `art.js` (the move pictures, the tile), `beweeg.js` (the screens; Disco's room, songs and music) |
| `web/js/beat.js`, `web/js/music.js` | the beat clock and note lines (pure), and the synthesised music player of Disco and DJ-set |
| `web/games/memory/` | Paartjes (Memory): `meta.js` (free part), `rules.js` (pure), `ai.js` (the gentle computer), `art.js` (the cards), `memory.js` (the screens) |
| `web/games/kwartet/` | Kwartet: `meta.js` (free part), `rules.js` (pure), `ai.js` (the computer players), `art.js` (the sets and cards), `kwartet.js` (the screens) |
| `web/games/legpuzzel/` | Legpuzzel (jigsaw): `meta.js` (free part), `rules.js` (pure geometry and layout), `pictures.js` (the scenes), `legpuzzel.js` (the screens) |
| `web/games/bubbels/` | the bubble shooter: `meta.js` (free tier), `strings.js`, `bubbels.js` (levels, HUD), `game.js` (state, input, physics, drawing), `grid.js` (pure hex-grid logic), `levels.json`, `bubbels.css` |
| `web/nl/privacy/`, `web/en/privacy/` | privacy policy, Dutch and English |
| `web/nl/voorwaarden/`, `web/en/terms/` | terms of service, Dutch and English; linked from Settings and the privacy pages |
| `web/nl/plannen/`, `web/en/roadmap/` | for parents: what is in Bazibo now and what comes next (in order, no dates); linked from Settings, the privacy and terms pages |
| `web/privacy/`, `web/terms/`, `web/voorwaarden/`, `web/roadmap/`, `web/plannen/` | old and language-neutral URLs: they forward to the page in the reader's language (`js/legal-redirect.js`) |
| `web/css/legal.css` | style of the legal pages |
| `web/sw.js`, `web/manifest.webmanifest`, `web/icons/` | PWA basics |
| `tools/` | level generator, icon renderer (`make_icons.py --native` also does the app icons and launch screens), store screenshots (`store_shots.py`), service-worker cache stamp (`stamp-sw.mjs`), Limonade's menu levels (`gen-schenken.mjs`, with `colour-vision.mjs` for the colour-blind check), the Instagram post of an update (`social/`, `npm run social`, [how-to](../how-to/social-post.md); output in the gitignored `tools/social/out/`), Instagram posting and reels (`npm run insta`, `npm run reel`, [how-to](../how-to/social.md)) |
| `android/`, `ios/`, `capacitor.config.json` | the Capacitor app projects (app ID `work.westerweel.bazibo`) |
| `store/` | store texts (NL/EN), answers for the store forms, screenshots per language, feature graphics |
| `docs/release.md` | step-by-step release to Google Play and the App Store, signing, save data |
| `docs/reference/roadmap.yml` | phases and what "done" means, for westerweel.work/nu/ |
| `docs/README.md` | the index of the docs: a page per game (`docs/games/<id>.md`), how-to, reference, explanation, design, marketing |

Levels: `node tools/gen-levels.mjs` regenerates them deterministically. Icons:
`uv run --with playwright python tools/make_icons.py` renders them with the game's own bubble code.
After changing any file under `web/`, run `npm run stamp`: it sets `VERSION` in `web/sw.js` to a
hash of the cached files so installed copies update (`npm test` checks it).
