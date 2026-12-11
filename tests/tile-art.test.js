// The home tiles' pictures (web/js/tile-art.js) are made by tools/gen-tile-art.mjs from each game's
// own art code; the file must be exactly what the tool writes now (run `npm run tiles`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tileArtModule, tilePictures } from '../tools/gen-tile-art.mjs';
import { GAMES } from '../web/js/games.js';

test('web/js/tile-art.js is what tools/gen-tile-art.mjs writes (npm run tiles)', () => {
  const file = readFileSync(new URL('../web/js/tile-art.js', import.meta.url), 'utf8');
  assert.equal(file, tileArtModule(), 'web/js/tile-art.js is stale: run `npm run tiles` and `npm run stamp`');
});

// a game with books (Verhalen: `shelves` in its meta) has a tile per book, `<game>-<book>`, and none of its own
const tileIds = (g) => (g.shelves ? g.shelves.map((sh) => `${g.id}-${sh.id}`) : [g.id]);

test('every game has its tile picture, a game with books one per book (Bubbels and Tekenen are canvases drawn in the page)', () => {
  const pics = tilePictures();
  for (const g of GAMES) {
    if (g.id === 'bubbels' || g.id === 'tekenen') continue;
    for (const id of tileIds(g)) {
      assert.ok(typeof pics[id] === 'string' && pics[id].length > 50, `${id}: no tile picture`);
      assert.match(pics[id], /aria-hidden="true"|<span class="mini-/, `${id}: the picture is not hidden from screen readers`);
    }
  }
  for (const id of Object.keys(pics)) assert.ok(GAMES.some((g) => tileIds(g).includes(id)), `${id}: a picture for a game that is not in GAMES`);
});

test('web/index.html preloads exactly the home screen\'s modules, and no game\'s code (npm run tiles)', async () => {
  const { withPreload, homeModules } = await import('../tools/gen-preload.mjs');
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.equal(html, withPreload(html), 'the modulepreload list in web/index.html is stale: run `npm run tiles` and `npm run stamp`');
  const mods = homeModules();
  assert.equal(mods[0], 'js/main.js');
  // the games' controllers come on demand (web/js/game-loaders.js), never in the first load
  for (const m of mods) assert.doesNotMatch(m, /^games\/(\w+)\/\1\.js$/, `${m}: a game's code in the first load`);
  const loaders = readFileSync(new URL('../web/js/game-loaders.js', import.meta.url), 'utf8');
  for (const g of GAMES) assert.match(loaders, new RegExp(`\\b${g.id}: \\(\\) => import\\('\\.\\./games/${g.id}/`), `${g.id}: no loader in game-loaders.js`);
});

test('the splash: the mark from logo.js in index.html before any script, its styles first, style.css after it', async () => {
  const { splashBlock } = await import('../tools/gen-preload.mjs');
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes(splashBlock()), 'the splash mark in web/index.html is stale: run `npm run tiles`');
  const head = html.slice(0, html.indexOf('</head>'));
  assert.match(head, /<meta name="color-scheme" content="light">/);
  assert.match(head, /<link rel="stylesheet" href="css\/splash\.css">/);
  assert.doesNotMatch(head, /<link rel="stylesheet" href="css\/style\.css">/, 'style.css as a blocking sheet would hold back the splash');
  const body = html.slice(html.indexOf('<body>'));
  const styles = '<link id="app-styles" rel="stylesheet" href="css/style.css" media="print" data-app-styles>';
  // style.css before every game's sheet: a game's rules win over the shell's at equal specificity
  assert.ok(head.includes(styles), 'style.css (print media until main.js) in the head');
  assert.ok(head.indexOf(styles) < head.indexOf('href="games/'), 'style.css before the games\' sheets');
  // no stylesheet holds back the first paint but the splash's own: every other one is print media until main.js
  for (const m of html.matchAll(/<link [^>]*rel="stylesheet"[^>]*>/g)) {
    if (m[0].includes('css/splash.css')) continue;
    assert.match(m[0], /media="print" data-app-styles/, `${m[0]}: would hold back the splash`);
  }
  assert.ok(body.indexOf('id="splash"') < body.indexOf('<main id="app">'), 'the splash first in the body');
  const css = readFileSync(new URL('../web/css/splash.css', import.meta.url), 'utf8');
  assert.match(css, /animation: splash-show 0\.2s ease-out 0\.3s forwards/, 'the spinner shows only after 300 ms');
  assert.match(css, /prefers-reduced-motion: reduce/);
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /for \(const link of APP_STYLES\) link\.media = 'all';/);
  assert.match(main, /await stylesIn\([^\n]*\n\s*layoutTiles\(\);\s*document\.documentElement\.dataset\.home = '1';\s*hideSplash\(\);/);
});
