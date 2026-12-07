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

test('every game has its tile picture (Bubbels and Tekenen are canvases drawn in the page)', () => {
  const pics = tilePictures();
  for (const g of GAMES) {
    if (g.id === 'bubbels' || g.id === 'tekenen') continue;
    assert.ok(typeof pics[g.id] === 'string' && pics[g.id].length > 50, `${g.id}: no tile picture`);
    assert.match(pics[g.id], /aria-hidden="true"|<span class="mini-/, `${g.id}: the picture is not hidden from screen readers`);
  }
  for (const id of Object.keys(pics)) assert.ok(GAMES.some((g) => g.id === id), `${id}: a picture for a game that is not in GAMES`);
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
