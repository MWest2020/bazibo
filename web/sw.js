// Offline play: precache the whole (small) app with all its games, then serve cache-first.
// VERSION is a hash of every file in ASSETS, written by `npm run stamp` (tools/stamp-sw.mjs).
// `npm test` fails when it does not match, so a release cannot leave players on an old build.
const VERSION = 'bubbels-89ebfdbd2c';
const ASSETS = [
  './',
  'index.html',
  'css/style.css',
  'css/groot.css',
  'css/splash.css',
  'fonts/bazibo-sans.woff2',
  'fonts/OFL.txt',
  'js/groot.js',
  'js/main.js',
  'js/brand.js',
  'js/logo.js',
  'js/i18n.js',
  'js/games.js',
  'js/release.js',
  'js/endboard.js',
  'js/settings-tiles.js',
  'js/theme.js',
  'js/kerst.js',
  'js/kerst-layer.js',
  'js/home-grid.js',
  'js/sections.js',
  'js/sections-ui.js',
  'js/favorites.js',
  'js/home-favorites.js',
  'js/bubble-art.js',
  'js/audio.js',
  'js/beat.js',
  'js/music.js',
  'js/storage.js',
  'js/unlock.js',
  'js/billing-native.js',
  'js/free-only.js',
  'js/parental-gate.js',
  'js/back.js',
  'js/random.js',
  'js/fold.js',
  'js/menu.js',
  'js/transfer.js',
  'js/transfer-ui.js',
  'js/seo.js',
  'js/unlock-code.js',
  'js/revoked.js',
  'js/app-csp.js',
  'js/herstart.js',
  'js/test-build.js',
  'js/partner-build.js',
  'js/test-unlock.js',
  'js/tile-art.js',
  'js/game-loaders.js',
  'vendor/README.md',
  'vendor/qrcode-generator/qrcode.min.js',
  'vendor/qrcode-generator/LICENSE',
  'vendor/jsqr/jsqr.min.js',
  'vendor/jsqr/LICENSE',
  'vendor/fflate/fflate.min.js',
  'vendor/fflate/LICENSE',
  'js/gen-worker.js',
  'games/bubbels/bubbels.css',
  'games/bubbels/bubbels.js',
  'games/bubbels/game.js',
  'games/bubbels/grid.js',
  'games/bubbels/levels.js',
  'games/bubbels/levels.json',
  'games/bubbels/meta.js',
  'games/bubbels/generate.js',
  'games/bubbels/strings.js',
  'games/dogudoku/art.js',
  'games/dogudoku/dogudoku.css',
  'games/dogudoku/dogudoku.js',
  'games/dogudoku/meta.js',
  'games/dogudoku/generate.js',
  'games/dogudoku/puzzles.json',
  'games/dogudoku/rules.js',
  'games/dogudoku/strings.js',
  'games/picturedoku/art.js',
  'games/picturedoku/input.js',
  'games/picturedoku/meta.js',
  'games/picturedoku/generate.js',
  'games/picturedoku/picturedoku.css',
  'games/picturedoku/picturedoku.js',
  'games/picturedoku/puzzles.json',
  'games/picturedoku/rules.js',
  'games/picturedoku/strings.js',
  'games/memory/ai.js',
  'games/memory/art.js',
  'games/memory/memory.css',
  'games/memory/memory.js',
  'games/memory/meta.js',
  'games/memory/rules.js',
  'games/memory/strings.js',
  'games/legpuzzel/art.js',
  'games/legpuzzel/legpuzzel.css',
  'games/legpuzzel/legpuzzel.js',
  'games/legpuzzel/meta.js',
  'games/legpuzzel/pictures.js',
  'games/legpuzzel/rules.js',
  'games/legpuzzel/strings.js',
  'games/vier/ai.js',
  'games/vier/art.js',
  'games/vier/coop.js',
  'games/vier/coop-codec.js',
  'games/vier/coop-proto.js',
  'games/vier/meta.js',
  'games/vier/rules.js',
  'games/vier/strings.js',
  'games/vier/vier.css',
  'games/vier/vier.js',
  'games/dammen/ai.js',
  'games/dammen/ai-worker.js',
  'games/dammen/art.js',
  'games/dammen/dammen.css',
  'games/dammen/dammen.js',
  'games/dammen/meta.js',
  'games/dammen/rules.js',
  'games/dammen/strings.js',
  'games/dammen/think.js',
  'games/baghchal/ai.js',
  'games/baghchal/ai-worker.js',
  'games/baghchal/art.js',
  'games/baghchal/baghchal.css',
  'games/baghchal/baghchal.js',
  'games/baghchal/meta.js',
  'games/baghchal/rules.js',
  'games/baghchal/strings.js',
  'games/kamertje/ai.js',
  'games/kamertje/art.js',
  'games/kamertje/kamertje.css',
  'games/kamertje/kamertje.js',
  'games/kamertje/meta.js',
  'games/kamertje/rules.js',
  'games/kamertje/strings.js',
  'games/schaak/ai.js',
  'games/schaak/ai-worker.js',
  'games/schaak/art.js',
  'games/schaak/meta.js',
  'games/schaak/rules.js',
  'games/schaak/schaak.css',
  'games/schaak/schaak.js',
  'games/schaak/strings.js',
  'games/ganzen/art.js',
  'games/ganzen/board.js',
  'games/ganzen/ganzen.css',
  'games/ganzen/ganzen.js',
  'games/ganzen/meta.js',
  'games/ganzen/rules.js',
  'games/ganzen/scene.js',
  'games/ganzen/strings.js',
  'games/pachisi/ai.js',
  'games/pachisi/art.js',
  'games/pachisi/ludo-ai.js',
  'games/pachisi/ludo-art.js',
  'games/pachisi/ludo-rules.js',
  'games/pachisi/meta.js',
  'games/pachisi/modes.js',
  'games/pachisi/pachisi.css',
  'games/pachisi/pachisi.js',
  'games/pachisi/rules.js',
  'games/pachisi/strings.js',
  'games/kwartet/ai.js',
  'games/kwartet/art.js',
  'games/kwartet/kwartet.css',
  'games/kwartet/kwartet.js',
  'games/kwartet/meta.js',
  'games/kwartet/rules.js',
  'games/kwartet/strings.js',
  'games/slang/art.js',
  'games/slang/levels.json',
  'games/slang/meta.js',
  'games/slang/generate.js',
  'games/slang/rules.js',
  'games/slang/slang.css',
  'games/slang/slang.js',
  'games/slang/strings.js',
  'games/kleuren/art.js',
  'games/kleuren/kleuren.css',
  'games/kleuren/colour-in.js',
  'games/kleuren/foto.js',
  'games/kleuren/foto-lijnen.js',
  'games/kleuren/foto-puzzel.js',
  'games/kleuren/kleuren.js',
  'games/kleuren/mandala.js',
  'games/kleuren/meta.js',
  'games/kleuren/pages.js',
  'games/kleuren/pictures.js',
  'games/kleuren/pictures-meer.js',
  'games/kleuren/raster.js',
  'games/kleuren/strings.js',
  'games/kleuren/tile.js',
  'games/tekenen/colours.js',
  'games/tekenen/drawing.js',
  'games/tekenen/fill.js',
  'games/tekenen/meta.js',
  'games/tekenen/render.js',
  'games/tekenen/session.js',
  'games/tekenen/strings.js',
  'games/tekenen/symmetry.js',
  'games/tekenen/tekenen.css',
  'games/tekenen/tekenen.js',
  'games/tekenen/tile.js',
  'games/klok/art.js',
  'games/klok/klok.css',
  'games/klok/klok.js',
  'games/klok/meta.js',
  'games/klok/strings.js',
  'games/klok/time.js',
  'games/letters/art.js',
  'games/letters/bank.js',
  'games/letters/letters.css',
  'games/letters/letters.js',
  'games/letters/meta.js',
  'games/letters/older.js',
  'games/letters/pairs.js',
  'games/letters/pictures.js',
  'games/letters/pictures-more.js',
  'games/letters/round.js',
  'games/letters/strings.js',
  'games/letters/words.js',
  'games/verstop/art.js',
  'games/verstop/meta.js',
  'games/verstop/rules.js',
  'games/verstop/strings.js',
  'games/verstop/verstop.css',
  'games/verstop/verstop.js',
  'games/treintje/art.js',
  'games/treintje/check.js',
  'games/treintje/generate.js',
  'games/treintje/meta.js',
  'games/treintje/rules.js',
  'games/treintje/strings.js',
  'games/treintje/treintje.css',
  'games/treintje/treintje.js',
  'games/blokken/art.js',
  'games/blokken/blokken.css',
  'games/blokken/blokken.js',
  'games/blokken/meta.js',
  'games/blokken/rules.js',
  'games/blokken/strings.js',
  'games/mollen/art.js',
  'games/mollen/meta.js',
  'games/mollen/mollen.css',
  'games/mollen/mollen.js',
  'games/mollen/rules.js',
  'games/mollen/strings.js',
  'games/sps/art.js',
  'games/sps/meta.js',
  'games/sps/rules.js',
  'games/sps/sps.css',
  'games/sps/sps.js',
  'games/sps/strings.js',
  'games/kralen/art.js',
  'games/kralen/kralen.css',
  'games/kralen/kralen.js',
  'games/kralen/meta.js',
  'games/kralen/rules.js',
  'games/kralen/strings.js',
  'games/gevoelens/art.js',
  'games/gevoelens/extras.js',
  'games/gevoelens/gevoelens.css',
  'games/gevoelens/gevoelens.js',
  'games/gevoelens/meta.js',
  'games/gevoelens/pics.js',
  'games/gevoelens/rules.js',
  'games/gevoelens/strings.js',
  'games/planeten/art.js',
  'games/planeten/facts.js',
  'games/planeten/meta.js',
  'games/planeten/orbit.js',
  'games/planeten/planet-art.js',
  'games/planeten/planeten.css',
  'games/planeten/planeten.js',
  'games/planeten/rules.js',
  'games/planeten/strings.js',
  'games/verhalen/art-esopet.js',
  'games/verhalen/art-ll.js',
  'games/verhalen/art.js',
  'games/verhalen/draw.js',
  'games/verhalen/meta.js',
  'games/verhalen/scenes.js',
  'games/verhalen/stories.js',
  'games/verhalen/strings.js',
  'games/verhalen/verhalen.css',
  'games/verhalen/verhalen.js',
  'games/verf/art.js',
  'games/verf/meta.js',
  'games/verf/mix.js',
  'games/verf/rules.js',
  'games/verf/strings.js',
  'games/verf/verf.css',
  'games/verf/verf.js',
  'games/woordzoeker/art.js',
  'games/woordzoeker/meta.js',
  'games/woordzoeker/rules.js',
  'games/woordzoeker/strings.js',
  'games/woordzoeker/woordzoeker.css',
  'games/woordzoeker/woordzoeker.js',
  'games/aankleden/aankleden.css',
  'games/aankleden/aankleden.js',
  'games/aankleden/art.js',
  'games/aankleden/catalog.js',
  'games/aankleden/fit.js',
  'games/aankleden/items-art.js',
  'games/aankleden/meta.js',
  'games/aankleden/print.js',
  'games/aankleden/strings.js',
  'games/aankleden/wardrobe.js',
  'games/tuintje/art.js',
  'games/tuintje/garden-art.js',
  'games/tuintje/garden.js',
  'games/tuintje/meta.js',
  'games/tuintje/strings.js',
  'games/tuintje/tuintje.css',
  'games/tuintje/tuintje.js',
  'games/zweeds/art.js',
  'games/zweeds/clues.js',
  'games/zweeds/meta.js',
  'games/zweeds/rules.js',
  'games/zweeds/strings.js',
  'games/zweeds/zweeds.css',
  'games/zweeds/zweeds.js',
  'games/kermis/art.js',
  'games/kermis/colours.js',
  'games/kermis/kermis.css',
  'games/kermis/kermis.js',
  'games/kermis/meta.js',
  'games/kermis/rules.js',
  'games/kermis/strings.js',
  'games/keuken/art.js',
  'games/keuken/dishes.js',
  'games/keuken/keuken.css',
  'games/keuken/keuken.js',
  'games/keuken/meta.js',
  'games/keuken/rules.js',
  'games/keuken/strings.js',
  'games/kangoeroe/art.js',
  'games/kangoeroe/hops.js',
  'games/kangoeroe/kangoeroe.css',
  'games/kangoeroe/kangoeroe.js',
  'games/kangoeroe/meta.js',
  'games/kangoeroe/strings.js',
  'games/winkel/art.js',
  'games/winkel/meta.js',
  'games/winkel/rules.js',
  'games/winkel/strings.js',
  'games/winkel/winkel.css',
  'games/winkel/winkel.js',
  'games/kaart/art.js',
  'games/kaart/icons.js',
  'games/kaart/kaart.css',
  'games/kaart/kaart.js',
  'games/kaart/map.js',
  'games/kaart/names-de.js',
  'games/kaart/meta.js',
  'games/kaart/packs.js',
  'games/kaart/packs/continents.js',
  'games/kaart/packs/europe.js',
  'games/kaart/packs/nl.js',
  'games/kaart/packs/uk.js',
  'games/kaart/packs/us.js',
  'games/kaart/rounds.js',
  'games/kaart/strings.js',
  'games/doolhof/art.js',
  'games/doolhof/doolhof.css',
  'games/doolhof/doolhof.js',
  'games/doolhof/maze.js',
  'games/doolhof/meta.js',
  'games/doolhof/rules.js',
  'games/doolhof/strings.js',
  'games/piano/art.js',
  'games/piano/meta.js',
  'games/piano/piano.css',
  'games/piano/piano.js',
  'games/piano/songs.js',
  'games/piano/strings.js',
  'games/drums/art.js',
  'games/drums/drums.css',
  'games/drums/drums.js',
  'games/drums/kit.js',
  'games/drums/meta.js',
  'games/drums/sound.js',
  'games/drums/strings.js',
  'games/papegaai/art.js',
  'games/papegaai/capture-worklet.js',
  'games/papegaai/effects.js',
  'games/papegaai/meta.js',
  'games/papegaai/papegaai.css',
  'games/papegaai/papegaai.js',
  'games/papegaai/sound.js',
  'games/papegaai/strings.js',
  'games/lachspiegel/art.js',
  'games/lachspiegel/effects.js',
  'games/lachspiegel/lachspiegel.css',
  'games/lachspiegel/lachspiegel.js',
  'games/lachspiegel/meta.js',
  'games/lachspiegel/strings.js',
  'games/disco/art.js',
  'games/disco/disco.css',
  'games/disco/disco.js',
  'games/disco/meta.js',
  'games/disco/songs.js',
  'games/disco/strings.js',
  'games/dj/art.js',
  'games/dj/dj.css',
  'games/dj/dj.js',
  'games/dj/meta.js',
  'games/dj/mix.js',
  'games/dj/scratch.js',
  'games/dj/strings.js',
  'games/afval/afval.css',
  'games/afval/afval.js',
  'games/afval/art.js',
  'games/afval/items.js',
  'games/afval/meta.js',
  'games/afval/rules.js',
  'games/afval/strings.js',
  'games/schenken/art.js',
  'games/schenken/levels.js',
  'games/schenken/meta.js',
  'games/schenken/rules.js',
  'games/schenken/schenken.css',
  'games/schenken/schenken.js',
  'games/schenken/strings.js',
  'games/schenken/table.js',
  'games/beweeg/art.js',
  'games/beweeg/beweeg.css',
  'games/beweeg/beweeg.js',
  'games/beweeg/meta.js',
  'games/beweeg/plan.js',
  'games/beweeg/strings.js',
  'manifest.webmanifest',
  'icons/favicon-32.png',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'img/share.png',
  'robots.txt',
  'sitemap.xml',
  'css/legal.css',
  'js/legal-redirect.js',
  'js/store-links.js',
  'nl/privacy/index.html',
  'en/privacy/index.html',
  'nl/voorwaarden/index.html',
  'en/terms/index.html',
  'nl/vragen/index.html',
  'en/help/index.html',
  'privacy/index.html',
  'privacy/en.html',
  'terms/index.html',
  'voorwaarden/index.html',
  'nl/plannen/index.html',
  'en/roadmap/index.html',
  'plannen/index.html',
  'roadmap/index.html',
];

// The first 16 hex characters of the SHA-256 of every file in ASSETS ('./' is index.html), written by
// `npm run stamp` with VERSION: install copies a file an older cache holds with these bytes instead
// of fetching it, and checks what it fetches against them.
const HASHES = {
  './': '18132b346625a678',
  'index.html': '18132b346625a678',
  'css/style.css': '98ab8f1058debc7c',
  'css/groot.css': '38a74538d203d5b9',
  'css/splash.css': 'b97cdeb2fba0b485',
  'fonts/bazibo-sans.woff2': '6d39736f2c143c29',
  'fonts/OFL.txt': '580df76c95a1ec5a',
  'js/groot.js': '18eb6166fe611492',
  'js/main.js': '1574a1b07c881aef',
  'js/brand.js': 'a98b791d10bf2bbe',
  'js/logo.js': 'ba2f3b74f015a38b',
  'js/i18n.js': '90d3d20aca5df10e',
  'js/games.js': 'abdf442fa90a53ca',
  'js/release.js': '8eba6fca1ab108aa',
  'js/endboard.js': '24aaa0f50be71cd0',
  'js/settings-tiles.js': '9f31568b1a0e2923',
  'js/theme.js': '8e233b78fdd20cf7',
  'js/kerst.js': 'c0adf260b407abbc',
  'js/kerst-layer.js': '65546d6f9b2e7f67',
  'js/home-grid.js': 'f9e2839f61d63f9b',
  'js/sections.js': '5582c792d6966b9d',
  'js/sections-ui.js': '92cc2526059b4249',
  'js/favorites.js': 'c5bef6ac2df0a813',
  'js/home-favorites.js': 'd2640d766d80bf7e',
  'js/bubble-art.js': '2204e26e82cef543',
  'js/audio.js': '5a2a10f29c4764c5',
  'js/beat.js': '5105288907067787',
  'js/music.js': '2fe1fb8b721827e0',
  'js/storage.js': 'a3977142ba1e5fd4',
  'js/unlock.js': '1be01c6a0ac678ae',
  'js/billing-native.js': '5df6857f2776354a',
  'js/free-only.js': 'f28c0cf6f5e5e2bf',
  'js/parental-gate.js': '76c77d298194457f',
  'js/back.js': '3b28ca681db8a6c7',
  'js/random.js': 'd61efce83597a1aa',
  'js/fold.js': '4f4062de43290db8',
  'js/menu.js': '28fac5459d1643ed',
  'js/transfer.js': '540e1b54ef9182cd',
  'js/transfer-ui.js': '0252619e9fd21cb7',
  'js/seo.js': 'a7c724ed2885370c',
  'js/unlock-code.js': '66659188605b174c',
  'js/revoked.js': '4c2488a00dc64785',
  'js/app-csp.js': 'b3b30923cb213960',
  'js/herstart.js': 'e906ecc9fe1280ba',
  'js/test-build.js': '47aec9bcd034c957',
  'js/partner-build.js': 'bf69f152bd118ca6',
  'js/test-unlock.js': 'c06bdbec53dc9879',
  'js/tile-art.js': '16c243ece0adcc8f',
  'js/game-loaders.js': '892358977c2b72b1',
  'vendor/README.md': 'db4d5bb2d66d5d7a',
  'vendor/qrcode-generator/qrcode.min.js': 'e1ef733cad736cae',
  'vendor/qrcode-generator/LICENSE': '90de31af5a8f377a',
  'vendor/jsqr/jsqr.min.js': '63a59e0df1032e12',
  'vendor/jsqr/LICENSE': 'c6596eb7be8581c1',
  'vendor/fflate/fflate.min.js': 'dd2d0432de966297',
  'vendor/fflate/LICENSE': '805f6cb28bb8b6d3',
  'js/gen-worker.js': 'd2c4cb97927e7e7a',
  'games/bubbels/bubbels.css': '5d1df261b7e12d26',
  'games/bubbels/bubbels.js': 'f17297c06fc0e2c4',
  'games/bubbels/game.js': 'e3ea5dd657327e65',
  'games/bubbels/grid.js': 'be01e6f7409ac7be',
  'games/bubbels/levels.js': 'e3bd780e40b9d927',
  'games/bubbels/levels.json': '78cdd87288295489',
  'games/bubbels/meta.js': 'd7669d5b5b18e523',
  'games/bubbels/generate.js': '337a8844cf2f54c1',
  'games/bubbels/strings.js': '16d0d8648378ecfa',
  'games/dogudoku/art.js': 'b048b06a6e5ffa1e',
  'games/dogudoku/dogudoku.css': 'ea819a3fc184e882',
  'games/dogudoku/dogudoku.js': 'e52c2bed2e00e7a1',
  'games/dogudoku/meta.js': '7f2fa0ff5672f280',
  'games/dogudoku/generate.js': '19272a7348304bbf',
  'games/dogudoku/puzzles.json': 'e7767cf86faeee06',
  'games/dogudoku/rules.js': '27a935764678ebcc',
  'games/dogudoku/strings.js': 'c01c7608869825c2',
  'games/picturedoku/art.js': '3f6662d0ccfb6f3c',
  'games/picturedoku/input.js': 'd1217699199c74c0',
  'games/picturedoku/meta.js': '05d7ed1f71555bb9',
  'games/picturedoku/generate.js': '6ed0a1bdd9285134',
  'games/picturedoku/picturedoku.css': '04e4996ca52170e5',
  'games/picturedoku/picturedoku.js': '72e741088a0ceedc',
  'games/picturedoku/puzzles.json': '381a4c5307c9347a',
  'games/picturedoku/rules.js': '1aef1d1f9fd83b5f',
  'games/picturedoku/strings.js': '1f590f5214a0a104',
  'games/memory/ai.js': 'd2c716801e1812b6',
  'games/memory/art.js': 'b2f89b8c38fc3bac',
  'games/memory/memory.css': '784ed84959a4d72a',
  'games/memory/memory.js': 'a32cd614f7f51407',
  'games/memory/meta.js': '6430e94e9f4485b9',
  'games/memory/rules.js': '278c32e737cdec08',
  'games/memory/strings.js': 'fa853869970e6fa3',
  'games/legpuzzel/art.js': 'ca70e37fc29fe363',
  'games/legpuzzel/legpuzzel.css': '9cac8e1f67e1e0ee',
  'games/legpuzzel/legpuzzel.js': '1e69c61ef0d0cb39',
  'games/legpuzzel/meta.js': 'dc15632f1d4f7cb7',
  'games/legpuzzel/pictures.js': '9da844e79a48d20a',
  'games/legpuzzel/rules.js': '80e87591508d5d84',
  'games/legpuzzel/strings.js': '10d791746066d8a6',
  'games/vier/ai.js': '84a8122543aac680',
  'games/vier/art.js': 'e20a5b6d9446b43e',
  'games/vier/coop.js': 'af2c625d06dc4d93',
  'games/vier/coop-codec.js': '91d596c417d964c6',
  'games/vier/coop-proto.js': '355dc6dfa3b79730',
  'games/vier/meta.js': '69611603d3212902',
  'games/vier/rules.js': '1cd63fb5036a5a23',
  'games/vier/strings.js': 'd6356b2901c28400',
  'games/vier/vier.css': '8e65e279ec3f84c9',
  'games/vier/vier.js': '053750f18100abbe',
  'games/dammen/ai.js': '693b634177555e00',
  'games/dammen/ai-worker.js': '50aff84091ae9174',
  'games/dammen/art.js': '2443c12e9d552dc2',
  'games/dammen/dammen.css': '56fad2ffa74701e0',
  'games/dammen/dammen.js': '5a4dbfd697f8f0ba',
  'games/dammen/meta.js': '5c774bc493f27f13',
  'games/dammen/rules.js': '1775a762a947040c',
  'games/dammen/strings.js': 'b3cd9d451c81c5ca',
  'games/dammen/think.js': 'f510cc5573e794fa',
  'games/baghchal/ai.js': '4bf2104dcf3f1a05',
  'games/baghchal/ai-worker.js': '216b57c519d4e48b',
  'games/baghchal/art.js': '1df2c895de727879',
  'games/baghchal/baghchal.css': '12d1a3adbd1da6fc',
  'games/baghchal/baghchal.js': '08af6c2143fbdd9b',
  'games/baghchal/meta.js': 'ce660e8e87c25668',
  'games/baghchal/rules.js': '677fc9613edd653b',
  'games/baghchal/strings.js': 'd83012670effea20',
  'games/kamertje/ai.js': '0fd01fe54037f898',
  'games/kamertje/art.js': '9e92b2abb97528bf',
  'games/kamertje/kamertje.css': '4cb82f8568cc47bc',
  'games/kamertje/kamertje.js': '33490460c6e173d7',
  'games/kamertje/meta.js': '21271b33e1a31d3b',
  'games/kamertje/rules.js': '6ac5223496a3cd98',
  'games/kamertje/strings.js': 'fcc1d923a9c4dd70',
  'games/schaak/ai.js': 'ee1f0d38fe883235',
  'games/schaak/ai-worker.js': 'cb3d4583532935ee',
  'games/schaak/art.js': '6bb1966b409d03f5',
  'games/schaak/meta.js': '71eb0e6a46ba14db',
  'games/schaak/rules.js': '058e39a35b483e46',
  'games/schaak/schaak.css': '7fe9ad3d78687141',
  'games/schaak/schaak.js': '346f035f1e3a6f26',
  'games/schaak/strings.js': 'b98e58d0d5947c36',
  'games/ganzen/art.js': '1791cd397d302aba',
  'games/ganzen/board.js': '9e1a4b2ed9db6d5b',
  'games/ganzen/ganzen.css': '2804f2bb79178ea3',
  'games/ganzen/ganzen.js': '190be972cd38e738',
  'games/ganzen/meta.js': 'f61d190f8efe078b',
  'games/ganzen/rules.js': '09cca52b623ac1e7',
  'games/ganzen/scene.js': 'ca3f4ac553cd8208',
  'games/ganzen/strings.js': '8a28db612a6dc126',
  'games/pachisi/ai.js': 'eb3445846115372a',
  'games/pachisi/art.js': '1246ae89ab4dbd1e',
  'games/pachisi/ludo-ai.js': '88f3ddff9eddd369',
  'games/pachisi/ludo-art.js': 'a2d765ac76fd25cf',
  'games/pachisi/ludo-rules.js': '48c552df412bd0a3',
  'games/pachisi/meta.js': 'a729dfd2230ac0ad',
  'games/pachisi/modes.js': '60d97507c0b525a5',
  'games/pachisi/pachisi.css': '5c48acb65b393109',
  'games/pachisi/pachisi.js': 'f2f6a94e57e6a0ee',
  'games/pachisi/rules.js': 'bebdabb7f12bfd8d',
  'games/pachisi/strings.js': '6e3325988f83bc4c',
  'games/kwartet/ai.js': 'e350828c71ff2de9',
  'games/kwartet/art.js': '7f47d7a2bd0070e5',
  'games/kwartet/kwartet.css': 'cc8b90f6bdf70037',
  'games/kwartet/kwartet.js': 'b4dac36268c4312a',
  'games/kwartet/meta.js': '031337ef9732310d',
  'games/kwartet/rules.js': '8cc8c0d7bb88355a',
  'games/kwartet/strings.js': 'def9efc72a984a9d',
  'games/slang/art.js': 'a799f29313152729',
  'games/slang/levels.json': 'dfb60690233cf07e',
  'games/slang/meta.js': '6c9f5bf875e29426',
  'games/slang/generate.js': 'c29ce8848c77407b',
  'games/slang/rules.js': 'b16f70bc36a53d94',
  'games/slang/slang.css': '02adfbdec165ad1e',
  'games/slang/slang.js': 'e83a90949960a883',
  'games/slang/strings.js': 'be7392f383a2ca1a',
  'games/kleuren/art.js': 'fbecf158fcf6d4b3',
  'games/kleuren/kleuren.css': '24c1459d44b339bf',
  'games/kleuren/colour-in.js': '62756a1853b5df64',
  'games/kleuren/foto.js': '81b30db5c458a916',
  'games/kleuren/foto-lijnen.js': '7f996c41abc70984',
  'games/kleuren/foto-puzzel.js': '49571ea28333a655',
  'games/kleuren/kleuren.js': 'f9c2131c28293c7c',
  'games/kleuren/mandala.js': 'd3f85ccd41cc6a4f',
  'games/kleuren/meta.js': '7a1f178a4e91a8b6',
  'games/kleuren/pages.js': 'e4d2a0dcf23a9408',
  'games/kleuren/pictures.js': 'a824ba3dd41c8920',
  'games/kleuren/pictures-meer.js': '2380cc21870829b2',
  'games/kleuren/raster.js': '88a994276c3770d6',
  'games/kleuren/strings.js': '2223c16d23b2cb56',
  'games/kleuren/tile.js': 'a8222246b28873ca',
  'games/tekenen/colours.js': '5ff8c5b489ab73a2',
  'games/tekenen/drawing.js': 'e2c274fbba1af115',
  'games/tekenen/fill.js': 'afe5cd65095a64c3',
  'games/tekenen/meta.js': 'bfca5693a626322c',
  'games/tekenen/render.js': 'b4ead7ec15a40798',
  'games/tekenen/session.js': '90901d9d1092f348',
  'games/tekenen/strings.js': 'bca4e7ce03a19b2d',
  'games/tekenen/symmetry.js': '9bb4674305f0885f',
  'games/tekenen/tekenen.css': '13a93847adf83e2f',
  'games/tekenen/tekenen.js': '12c533d394d9ad58',
  'games/tekenen/tile.js': '215f9de76a5aabb7',
  'games/klok/art.js': '5e36b465e3a115bf',
  'games/klok/klok.css': '7fe44ef066a3613b',
  'games/klok/klok.js': 'ebfd788b0f380b13',
  'games/klok/meta.js': '0a911af66398ee89',
  'games/klok/strings.js': '8e128b7ab9183111',
  'games/klok/time.js': '6aeeadcfbb1c4197',
  'games/letters/art.js': 'b59fc0385be46ace',
  'games/letters/bank.js': '3d8a4091dbea1333',
  'games/letters/letters.css': '5b880b5f69f7bd24',
  'games/letters/letters.js': 'a8a56faead85a2a5',
  'games/letters/meta.js': 'a6b8e00892af3959',
  'games/letters/older.js': '121bb23e61edb6bc',
  'games/letters/pairs.js': 'ad8dc714b08d063f',
  'games/letters/pictures.js': '83c643b3d492b177',
  'games/letters/pictures-more.js': 'ad04da4500e9c4a9',
  'games/letters/round.js': '3421e92fceb85ec6',
  'games/letters/strings.js': '99aaaca28a620a98',
  'games/letters/words.js': '8280f7169033cac5',
  'games/verstop/art.js': 'fef622c0199e60cd',
  'games/verstop/meta.js': '9baf3268ca5735ef',
  'games/verstop/rules.js': 'd58e8d3c77f6179c',
  'games/verstop/strings.js': 'f6c24dc832362d73',
  'games/verstop/verstop.css': '44422e52c21df97a',
  'games/verstop/verstop.js': '7e39bed17819218f',
  'games/treintje/art.js': '29309c9b1921d6d0',
  'games/treintje/check.js': 'cdbdf57f8db42cf0',
  'games/treintje/generate.js': '09bee807ab4ad177',
  'games/treintje/meta.js': '96ea485f7a5a3c22',
  'games/treintje/rules.js': '73af879b37abaea4',
  'games/treintje/strings.js': 'aac96f32d553799c',
  'games/treintje/treintje.css': 'ca2070d8bb915c61',
  'games/treintje/treintje.js': '8522f0fc99c7eab4',
  'games/blokken/art.js': '866130fe772cf4f6',
  'games/blokken/blokken.css': '6ef12f6699d4a856',
  'games/blokken/blokken.js': '159b86ad854b73a6',
  'games/blokken/meta.js': '6d4eb110ce0f3fb8',
  'games/blokken/rules.js': 'a51a2e8afebbd780',
  'games/blokken/strings.js': 'ad907c0793614bbe',
  'games/mollen/art.js': '9daf37c323ff34c6',
  'games/mollen/meta.js': '4be0c7dfb76e65d8',
  'games/mollen/mollen.css': '533885a3bbaf3699',
  'games/mollen/mollen.js': 'aa2ee2389b76265a',
  'games/mollen/rules.js': '9429fa5b516cdc4c',
  'games/mollen/strings.js': '45688b5ab5de077b',
  'games/sps/art.js': '5784e357b7f9882c',
  'games/sps/meta.js': 'b0a1e6a6cf11849f',
  'games/sps/rules.js': '0261d5f094557d29',
  'games/sps/sps.css': 'ec9f5e8da60e1a09',
  'games/sps/sps.js': '37f9cbbed5d3d223',
  'games/sps/strings.js': '96fd81f7438f65f2',
  'games/kralen/art.js': '7aaa0f33940ff723',
  'games/kralen/kralen.css': 'aaf850544530a777',
  'games/kralen/kralen.js': 'aa0aa5e7638f91d8',
  'games/kralen/meta.js': 'd370058e0d07c10c',
  'games/kralen/rules.js': '33700e448f61a8af',
  'games/kralen/strings.js': 'e00271d311c4ee05',
  'games/gevoelens/art.js': '3d9da9748188dddc',
  'games/gevoelens/extras.js': '3a642b304426cf2d',
  'games/gevoelens/gevoelens.css': '6d48a224baf72ae7',
  'games/gevoelens/gevoelens.js': '9bd82fee8037d1d7',
  'games/gevoelens/meta.js': '5d70f06957a70164',
  'games/gevoelens/pics.js': '2bd63bd126171736',
  'games/gevoelens/rules.js': '0165d20ba949ab37',
  'games/gevoelens/strings.js': '82eb7c6597f206af',
  'games/planeten/art.js': '880f8dbcc8317548',
  'games/planeten/facts.js': '2f880d71e9f4e319',
  'games/planeten/meta.js': 'b4699577a3fc8d48',
  'games/planeten/orbit.js': '5c3ff67aa6e4423b',
  'games/planeten/planet-art.js': 'ae809849c3d758cb',
  'games/planeten/planeten.css': '1649db4dbeec9b28',
  'games/planeten/planeten.js': '5e6bf6d645568571',
  'games/planeten/rules.js': '0e399c11fabcb61e',
  'games/planeten/strings.js': '46392e71e2382c54',
  'games/verhalen/art-esopet.js': 'a7b11f108039930a',
  'games/verhalen/art-ll.js': '43fcaf208dd1d02b',
  'games/verhalen/art.js': '0988799964c26764',
  'games/verhalen/draw.js': 'd63c8183bfd7f436',
  'games/verhalen/meta.js': 'da7944aa98b52cf1',
  'games/verhalen/scenes.js': '329391660511c199',
  'games/verhalen/stories.js': '17b74e5713921e8b',
  'games/verhalen/strings.js': '9ff6d156caeebbac',
  'games/verhalen/verhalen.css': '07a89ff88d80d6e2',
  'games/verhalen/verhalen.js': 'fca750bf17beacbf',
  'games/verf/art.js': 'd05855e4b6463877',
  'games/verf/meta.js': '11fb9b5edf4065b0',
  'games/verf/mix.js': '1d3ed336fb4fe7e3',
  'games/verf/rules.js': '91d777853103ee44',
  'games/verf/strings.js': '65708f88e765dc7e',
  'games/verf/verf.css': 'b30ef7edb57e7a05',
  'games/verf/verf.js': '362b5c1b48cfa6ae',
  'games/woordzoeker/art.js': 'a9c248995da24226',
  'games/woordzoeker/meta.js': '663b24ac0ad01dcf',
  'games/woordzoeker/rules.js': '1e539861131d7fdf',
  'games/woordzoeker/strings.js': 'f5cc2c6afad44126',
  'games/woordzoeker/woordzoeker.css': 'a57f035f12e2ef5c',
  'games/woordzoeker/woordzoeker.js': '089b0c9e3d66c938',
  'games/aankleden/aankleden.css': '332e7da0c3ac3fd7',
  'games/aankleden/aankleden.js': '8c52f2aefa128ab3',
  'games/aankleden/art.js': 'f602effbce3580fe',
  'games/aankleden/catalog.js': 'de477478b98650c8',
  'games/aankleden/fit.js': '03bb3f4ace78f332',
  'games/aankleden/items-art.js': '338996bf532bdbf0',
  'games/aankleden/meta.js': 'a5d2fce180ff282f',
  'games/aankleden/print.js': 'c41a2419b680919b',
  'games/aankleden/strings.js': 'e523cd39320464c2',
  'games/aankleden/wardrobe.js': '599c26df000ccc5c',
  'games/tuintje/art.js': 'b28d1e3e2d3e80f6',
  'games/tuintje/garden-art.js': '89fb2964917c5782',
  'games/tuintje/garden.js': '92d2fdce7411f3a3',
  'games/tuintje/meta.js': '0d4ceefe88be379a',
  'games/tuintje/strings.js': '8cf24c6142275ada',
  'games/tuintje/tuintje.css': '3e05002aea938930',
  'games/tuintje/tuintje.js': 'fe9ae2229bc2927e',
  'games/zweeds/art.js': 'f38ecc7907014021',
  'games/zweeds/clues.js': 'be0892194d9ab747',
  'games/zweeds/meta.js': '5d12475de05f8506',
  'games/zweeds/rules.js': '929735a1caef24a2',
  'games/zweeds/strings.js': '05814a585c6741e6',
  'games/zweeds/zweeds.css': 'ad8c360ec1f259db',
  'games/zweeds/zweeds.js': '80e19528caa86dff',
  'games/kermis/art.js': '05fad2f46bd2bbb5',
  'games/kermis/colours.js': 'a1b265ca701130dc',
  'games/kermis/kermis.css': '7c0d68391bca49f4',
  'games/kermis/kermis.js': '28c4d4e2d5aab77d',
  'games/kermis/meta.js': '067b49fef2f5a0ff',
  'games/kermis/rules.js': '84d9381761fcb7f0',
  'games/kermis/strings.js': 'fb98d9e31374f050',
  'games/keuken/art.js': '3e497b34eaf77013',
  'games/keuken/dishes.js': 'ae54bd46c0bd44db',
  'games/keuken/keuken.css': '7587e6334dc17ee5',
  'games/keuken/keuken.js': 'b62d08087595155c',
  'games/keuken/meta.js': 'c9da0cd7dc932da0',
  'games/keuken/rules.js': '2f7dc2290431a1be',
  'games/keuken/strings.js': '1874b78b6f2436b4',
  'games/kangoeroe/art.js': 'efebcd9fa1fe5183',
  'games/kangoeroe/hops.js': 'af9569a8fa1ae62b',
  'games/kangoeroe/kangoeroe.css': '218e882df22936ac',
  'games/kangoeroe/kangoeroe.js': '9afb225024b5d799',
  'games/kangoeroe/meta.js': '798aa34dbe1f1478',
  'games/kangoeroe/strings.js': 'db065a44ca0274c5',
  'games/winkel/art.js': '3009d3a4ce198fe2',
  'games/winkel/meta.js': '737bab8f2dda38ae',
  'games/winkel/rules.js': '68c1db51647cf095',
  'games/winkel/strings.js': 'a1d8f93065f17a1c',
  'games/winkel/winkel.css': '35fee98a2da5d815',
  'games/winkel/winkel.js': 'f1bcc93bca1b9e52',
  'games/kaart/art.js': '6d3ff79d5229b08a',
  'games/kaart/icons.js': '49b72915d91417a7',
  'games/kaart/kaart.css': 'bf3109813d8349f0',
  'games/kaart/kaart.js': '9be3aba4c1161157',
  'games/kaart/map.js': 'bb868fc3a41d98b4',
  'games/kaart/names-de.js': 'b00115d72fd264ff',
  'games/kaart/meta.js': 'ea54663790081803',
  'games/kaart/packs.js': '133d3710e9d0b96b',
  'games/kaart/packs/continents.js': '7c8430f3ef7217e0',
  'games/kaart/packs/europe.js': '5d5881764e7a55ec',
  'games/kaart/packs/nl.js': '3184fb7b305db38d',
  'games/kaart/packs/uk.js': '53be714b730f7772',
  'games/kaart/packs/us.js': '43cb4d353c954abe',
  'games/kaart/rounds.js': 'd8e9fc3af8664715',
  'games/kaart/strings.js': '19c48cfe32bf6031',
  'games/doolhof/art.js': 'ec94192ff2aead87',
  'games/doolhof/doolhof.css': '50520444fe05c146',
  'games/doolhof/doolhof.js': '3c44ca075c61a005',
  'games/doolhof/maze.js': '4b828d3c71a97584',
  'games/doolhof/meta.js': 'c29329ab18f65047',
  'games/doolhof/rules.js': 'eb704f01f12ecf1e',
  'games/doolhof/strings.js': 'dd0486bf2a45fb3a',
  'games/piano/art.js': '84c36b3f46b4266d',
  'games/piano/meta.js': '718fac9ac4028cab',
  'games/piano/piano.css': '5fe1245d0e81aae6',
  'games/piano/piano.js': 'bc3cc3ad5fa3c1c4',
  'games/piano/songs.js': 'f494b77741964a8e',
  'games/piano/strings.js': 'cf4ce06ea2e5f54d',
  'games/drums/art.js': '9890704dc5b61965',
  'games/drums/drums.css': 'fd2b0ecae50d67ff',
  'games/drums/drums.js': 'de32a4484b5c912c',
  'games/drums/kit.js': '61c2507b5bcba48b',
  'games/drums/meta.js': '3184414d46ef2004',
  'games/drums/sound.js': '54d784412cfb7f05',
  'games/drums/strings.js': '5636c550d943a0d3',
  'games/papegaai/art.js': 'df7c34ace9c45c0f',
  'games/papegaai/capture-worklet.js': 'cc542a58d36b1204',
  'games/papegaai/effects.js': '10dec0ac33a5e1a1',
  'games/papegaai/meta.js': '98bdb8f13ce9cfad',
  'games/papegaai/papegaai.css': '541ea6341e0c9f1b',
  'games/papegaai/papegaai.js': '9c96c9df7f601854',
  'games/papegaai/sound.js': '37be8a34ddc2ba99',
  'games/papegaai/strings.js': '1d3a9faa6d6e811b',
  'games/lachspiegel/art.js': 'e902623f960d0358',
  'games/lachspiegel/effects.js': '8c012c0d62275b5f',
  'games/lachspiegel/lachspiegel.css': '0ba57d6f5c17bf02',
  'games/lachspiegel/lachspiegel.js': 'ad2392d7c7b3520d',
  'games/lachspiegel/meta.js': '8abecd0a3149d5bf',
  'games/lachspiegel/strings.js': '54aea043fe4dfa56',
  'games/disco/art.js': 'd4d447b9a3e588b8',
  'games/disco/disco.css': 'cbba598178aed3b0',
  'games/disco/disco.js': 'd92f8b46e30b6c21',
  'games/disco/meta.js': '30871ccf602f1ee4',
  'games/disco/songs.js': 'aa8d7b8513a4c721',
  'games/disco/strings.js': 'ecc7a816dfbd1909',
  'games/dj/art.js': 'd466b1bc08c8f060',
  'games/dj/dj.css': 'd4475feb0a2d16fd',
  'games/dj/dj.js': '803df71f483a2a48',
  'games/dj/meta.js': '87e567105957d049',
  'games/dj/mix.js': '48b5a402241eaa68',
  'games/dj/scratch.js': 'ec77e02468cf238e',
  'games/dj/strings.js': '9c1220e109c57270',
  'games/afval/afval.css': '472b5dd2b27f20c3',
  'games/afval/afval.js': '41a61b954708a492',
  'games/afval/art.js': '9ecf3b17bfbca539',
  'games/afval/items.js': '4ad87430c1bbe22b',
  'games/afval/meta.js': '90ee9e122d5ea1d7',
  'games/afval/rules.js': '23392c2d846a718a',
  'games/afval/strings.js': 'ee5c4346f199a5c1',
  'games/schenken/art.js': '4cb6da64acbe8c43',
  'games/schenken/levels.js': '539732fe1c74b0e1',
  'games/schenken/meta.js': '0e498adab1f6a4b2',
  'games/schenken/rules.js': '20c53e472464082b',
  'games/schenken/schenken.css': '10668a51a7b6c051',
  'games/schenken/schenken.js': 'f9b7fb7e026483e0',
  'games/schenken/strings.js': '9e31d749ccdad95d',
  'games/schenken/table.js': '89f32cd83f5f7bb5',
  'games/beweeg/art.js': 'a0fd56fa5d5dd996',
  'games/beweeg/beweeg.css': '9b3ba64fad4a9828',
  'games/beweeg/beweeg.js': 'fdd7884930d07a55',
  'games/beweeg/meta.js': 'a6d1aa1be4f86317',
  'games/beweeg/plan.js': '8828aa879227c8d3',
  'games/beweeg/strings.js': 'da5cfe521bbe62df',
  'manifest.webmanifest': '9f589c4b443b3cfa',
  'icons/favicon-32.png': '60683993f9782918',
  'icons/apple-touch-icon.png': 'b5d1b40fee6ff9e5',
  'icons/icon-192.png': '45e6db48795318ba',
  'icons/icon-512.png': '34685adde7b951ac',
  'icons/icon-maskable-512.png': '86f6b8951a7d093d',
  'img/share.png': 'f8260b445a194c70',
  'robots.txt': '67acc06faa792d23',
  'sitemap.xml': 'aa7ca95ae29c1827',
  'css/legal.css': '8ddb3afc820903b1',
  'js/legal-redirect.js': 'f8985a6e6cc5e830',
  'js/store-links.js': '07e769837c286085',
  'nl/privacy/index.html': '28251f1ff72168b4',
  'en/privacy/index.html': 'df1b2d571e7980fd',
  'nl/voorwaarden/index.html': 'e63ddad70a4e3c31',
  'en/terms/index.html': '54114e73ec04ee8d',
  'nl/vragen/index.html': '2f9525ee6124e9c3',
  'en/help/index.html': '596fba939a95aa98',
  'privacy/index.html': '3435d2adb3cc6c74',
  'privacy/en.html': '8937632de04cf6e0',
  'terms/index.html': '53aa76170c75d6f1',
  'voorwaarden/index.html': 'b63355b7f8b24ade',
  'nl/plannen/index.html': '5fe9ecf7fcc1576e',
  'en/roadmap/index.html': '18ebdc022c5a88dd',
  'plannen/index.html': '954508d19e939020',
  'roadmap/index.html': '2106b4b41183e174',
};

// Filling the cache without a burst on the server (Mark, 6 Dec 2026: bazibo.nl's host answered his
// address with 403 after an update fetched all ~390 files at once, past every cache):
// - at most BATCH requests at a time;
// - a file whose bytes this version already has (HASHES: an older version's cache, or this version's
//   own from an install that stopped half way) is copied, not fetched: an update fetches only what
//   changed;
// - a fetch may first come from the browser's HTTP cache, and only bytes that match HASHES count: a
//   stale copy (the old version) is fetched again past that cache (`cache: 'reload'`), so the new
//   cache never holds old files. Only a page (HTML) that the server sends changed twice (a CDN that
//   rewrites a page) is kept as it comes; any other file must match, or it counts as a failure;
// - a failure (403, 429, 5xx, no network, a body that broke off, other bytes) pauses every request,
//   longer after each failure of that file (PAUSE_MS, doubled); after TRIES failures of one file, or
//   STRIKES failures in all, the install stops: no new requests, the old version keeps running, and
//   the browser tries again on a later visit.
const BATCH = 6;
const TRIES = 4;
const STRIKES = 12;
const PAUSE_MS = 1500;

const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
/** The first 16 hex characters of the SHA-256 of a response's body; `keep` leaves the response unread. */
async function sumOf(res, keep = true) {
  const buf = await (keep ? res.clone() : res).arrayBuffer();
  return hex(await crypto.subtle.digest('SHA-256', buf)).slice(0, 16);
}
/** A response not kept: its body is let go. */
function drop(res) {
  try {
    res?.body?.cancel?.().catch(() => {});
  } catch {
    /* already read */
  }
}
// by its name, never by what the server says it is (a portal page that answers for a script is no page)
const isPage = (url) => url === './' || url.endsWith('.html');

async function precache() {
  const cache = await caches.open(VERSION);
  const olds = await Promise.all((await caches.keys()).filter((k) => k !== VERSION).map((k) => caches.open(k)));
  const queue = ASSETS.slice();
  let pauseUntil = 0;
  let strikes = 0;
  let failed = null;
  const pause = (ms) => (pauseUntil = Math.max(pauseUntil, Date.now() + ms));
  // waits until no pause holds (a pause can grow while waiting), in short steps so a stop is seen soon
  async function waitOut() {
    for (;;) {
      if (failed) throw failed;
      const wait = pauseUntil - Date.now();
      if (wait <= 0) return;
      await new Promise((done) => setTimeout(done, Math.min(wait, 500)));
    }
  }
  async function matches(res, want, keep) {
    try {
      return !!res && res.ok && (await sumOf(res, keep)) === want;
    } catch {
      return false; // a broken entry: fetched instead
    }
  }

  async function one(url) {
    const want = HASHES[url];
    try {
      if (await matches(await cache.match(url), want, false)) return;
    } catch {
      /* fetched below */
    }
    for (const old of olds) {
      let res;
      try {
        res = await old.match(url);
      } catch {
        continue;
      }
      if (await matches(res, want, true)) return cache.put(url, res);
      drop(res);
    }
    let mode = 'default';
    let fails = 0;
    let changed = 0;
    for (;;) {
      await waitOut();
      let res = null;
      try {
        res = await fetch(new Request(url, { cache: mode }));
      } catch {
        /* no network: a failure */
      }
      if (failed) {
        drop(res);
        throw failed;
      }
      let sum = null;
      if (res?.ok) {
        try {
          sum = await sumOf(res);
        } catch {
          /* the body broke off: a failure */
        }
      }
      if (sum === want) return cache.put(url, res);
      if (sum !== null) {
        if (mode === 'default') {
          drop(res);
          mode = 'reload'; // a stale copy from the HTTP cache: past it, at once
          continue;
        }
        if (isPage(url) && ++changed >= 2) return cache.put(url, res); // a page the server rewrites: as it comes
      }
      const why = sum !== null ? 'other bytes' : res ? res.status : 'no network';
      drop(res);
      fails += 1;
      strikes += 1;
      if (fails >= TRIES || strikes >= STRIKES) throw new Error(`precache: ${url} failed ${fails} times (${why}), ${strikes} failures in all`);
      mode = 'reload';
      pause(PAUSE_MS * 2 ** (fails - 1));
    }
  }

  async function worker() {
    while (queue.length && !failed) {
      const url = queue.shift();
      try {
        await one(url);
      } catch (e) {
        failed = failed || e;
      }
    }
  }
  await Promise.all(Array.from({ length: BATCH }, worker));
  if (failed) throw failed;
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

// A page that answers within this long reloads itself at a calm moment (main.js); a visible one that
// does not (a build from before this worker, 27 Nov 2026) is reloaded by the worker, so it never keeps
// running old code. A hidden page is left alone (it may be a new build that is merely suspended).
// The fallback can go once the builds from before the handshake are gone.
const ANSWER_MS = 3000;

/** The address to reload: a #fragment would make it a same-document jump, not a reload, so it is
 *  dropped; the mail's `#unlock=<code>` travels as `?unlock=` (main.js takes either, and this worker
 *  serves the page from its cache, so it reaches no server log). */
function reloadUrl(href) {
  const url = new URL(href);
  if (!url.hash) return url.href;
  const code = new URLSearchParams(url.hash.slice(1)).get('unlock');
  url.hash = '';
  if (code) url.search = `${url.search ? `${url.search}&` : '?'}unlock=${encodeURIComponent(code)}`;
  return url.href.replace(/#$/, '');
}

function tellOrReload(client) {
  return new Promise((done) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.close();
      if (client.visibilityState === 'visible') {
        // not awaited: the reload's own fetch must not wait on this worker's event
        Promise.resolve()
          .then(() => client.navigate(reloadUrl(client.url)))
          .catch(() => {});
      }
      done();
    }, ANSWER_MS);
    channel.port1.onmessage = () => {
      clearTimeout(timer);
      channel.port1.close();
      done();
    };
    try {
      client.postMessage({ type: 'bazibo-updated', version: VERSION }, [channel.port2]);
    } catch {
      /* the timer reloads it */
    }
  });
}

// The pages are told after activation has finished, never inside it: until `activate` settles, the
// browser holds every fetch, so a reload started from within it would wait minutes for this worker.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter((k) => k !== VERSION);
      await Promise.all(old.map((k) => caches.delete(k)));
      await self.clients.claim();
      if (!old.length) return; // the first install: the open page already runs this version
      setTimeout(() => {
        self.clients
          .matchAll({ type: 'window' })
          .then((pages) => Promise.all(pages.map(tellOrReload)))
          .catch(() => {});
      }, 0);
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
