import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFavorites, shownFavorites, isFavorite, toggleFavorite, mergeFavorites, favKey, isFavKey, FAV_MAX } from '../web/js/favorites.js';
import { readFileSync } from 'node:fs';
import { RELEASE } from '../web/js/release.js';
import { keptList } from '../web/js/transfer.js';
import { GAMES } from '../web/js/games.js';
import * as store from '../web/js/storage.js';

// "Mijn spelletjes" (Mark, 4 Dec 2026; back on acceptance on his mail of 14 Dec 2026): starred games pinned at
// the top of the home screen, behind the release flag 'home-mijn-spelletjes'.

const KNOWN = GAMES.map((g) => g.id);

test('add and remove: a new star goes to the end, unstarring takes it out, the list is new', () => {
  const none = [];
  const one = toggleFavorite(none, 'treintje');
  assert.deepEqual(one, ['treintje']);
  assert.deepEqual(none, [], 'the old list is not changed');
  const three = toggleFavorite(toggleFavorite(one, 'piano'), 'bubbels');
  assert.deepEqual(three, ['treintje', 'piano', 'bubbels'], 'in the order they were starred');
  assert.ok(isFavorite(three, 'piano'));
  assert.deepEqual(toggleFavorite(three, 'piano'), ['treintje', 'bubbels']);
  assert.deepEqual(toggleFavorite(toggleFavorite(three, 'piano'), 'piano'), ['treintje', 'bubbels', 'piano'], 'starred again: at the end');
  assert.deepEqual(toggleFavorite(three, '__proto__'), three, 'not a game id: nothing changes');
  assert.deepEqual(toggleFavorite(three, 'Treintje'), three);
});

test('reading: only ids of the right shape, each once, in order; anything else is an empty list', () => {
  for (const raw of [undefined, null, 'treintje', 42, { 0: 'treintje' }]) assert.deepEqual(readFavorites(raw), []);
  assert.deepEqual(readFavorites(['piano', 'piano', 7, null, '', 'BIG', 'a b', 'constructor', 'toString', 'x'.repeat(40), 'treintje']), ['piano', 'treintje']);
  const many = Array.from({ length: FAV_MAX + 20 }, (_, i) => `g${i}`);
  assert.equal(readFavorites(many).length, FAV_MAX);
  assert.ok(FAV_MAX >= GAMES.length, 'room to star every game');
});

test('unknown or removed game ids are kept in the list but never shown', () => {
  const list = ['treintje', 'raket', 'piano', 'oud-spel'];
  assert.deepEqual(shownFavorites(list, KNOWN), ['treintje', 'piano']);
  // starring another game keeps the unknown ones (a newer version may have written them)
  assert.deepEqual(toggleFavorite(list, 'bubbels'), ['treintje', 'raket', 'piano', 'oud-spel', 'bubbels']);
  assert.deepEqual(shownFavorites(['raket'], KNOWN), [], 'only unknown ones: no section');
});

test('merge (Voortgang overzetten): this device\'s first, then the new ones, each once', () => {
  assert.deepEqual(mergeFavorites(['piano', 'treintje'], ['treintje', 'bubbels']), ['piano', 'treintje', 'bubbels']);
  assert.deepEqual(mergeFavorites(undefined, ['bubbels']), ['bubbels']);
  assert.deepEqual(mergeFavorites(['piano'], 'rubbish'), ['piano']);
});

test('persist: the list is kept in the save (settings.favorites), survives a restart, keeps the other settings', async () => {
  const m = new Map();
  const ls = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  await store.init({ backend: store.localStorageBackend(ls), legacyStorage: ls });
  assert.deepEqual(store.loadFavorites(), []);
  store.saveSettings({ muted: true, lang: 'en' });
  store.saveFavorites(toggleFavorite(toggleFavorite(store.loadFavorites(), 'treintje'), 'piano'));
  store.saveSettings({ muted: true, lang: 'nl' }); // the language later: the stars stay
  await store.flushed();
  assert.deepEqual(JSON.parse(m.get(store.SAVE_KEY)).settings, { muted: true, lang: 'nl', favorites: ['treintje', 'piano'] });
  // a restart reads it back
  await store.init({ backend: store.localStorageBackend(ls), legacyStorage: ls });
  assert.deepEqual(store.loadFavorites(), ['treintje', 'piano']);
  store.saveFavorites(toggleFavorite(store.loadFavorites(), 'treintje'));
  await store.flushed();
  await store.init({ backend: store.localStorageBackend(ls), legacyStorage: ls });
  assert.deepEqual(store.loadFavorites(), ['piano']);
  // a stored list of the wrong shape reads as cleaned, never throws
  m.set(store.SAVE_KEY, JSON.stringify({ version: 1, games: {}, settings: { favorites: ['piano', 3, 'piano', '__proto__'] }, purchase: {} }));
  await store.init({ backend: store.localStorageBackend(ls), legacyStorage: ls });
  assert.deepEqual(store.loadFavorites(), ['piano']);
});

test('mergeSaves: the session\'s stars only when it starred something (it starts without a list), after the stored ones, never its sound or language with it', () => {
  const stored = { version: 1, games: {}, settings: { muted: true, lang: 'en', favorites: ['piano'] }, purchase: {} };
  assert.deepEqual(store.mergeSaves(stored, { games: {}, settings: { muted: false, lang: 'nl' } }, true).settings.favorites, ['piano']);
  const starred = store.mergeSaves(stored, { games: {}, settings: { muted: false, lang: null, favorites: ['bubbels'] } }, false);
  assert.deepEqual(starred.settings, { muted: true, lang: 'en', favorites: ['piano', 'bubbels'] }, 'a failed read never loses a star');
});

test('tile keys: a game is its id, a book of the Boekenplank <game>-<book>, the same shape a transfer carries', () => {
  assert.equal(favKey('treintje'), 'treintje');
  assert.equal(favKey('verhalen', 'wereld'), 'verhalen-wereld');
  assert.equal(favKey('verhalen', null), 'verhalen');
  for (const g of GAMES) {
    assert.ok(isFavKey(g.id), g.id);
    for (const b of g.shelves || []) assert.ok(isFavKey(favKey(g.id, b.id)), `${g.id} ${b.id}`);
  }
  const list = ['verhalen-wereld', 'treintje', 'verhalen-esopet'];
  assert.deepEqual(keptList(list), readFavorites(list), 'Voortgang overzetten keeps exactly what is stored');
  assert.deepEqual(shownFavorites(list, ['treintje', 'verhalen-wereld']), ['verhalen-wereld', 'treintje'], 'a book whose flag is off is kept, not shown');
});

test('the release flag: live (true, or false after a kill), and with it off nothing of Mijn spelletjes is in the page or built', () => {
  // live on Mark's "Super, mag allemaal live" (mail of 15 Dec 2026, 10:06); never back to 'test'
  assert.ok(RELEASE['home-mijn-spelletjes'] === true || RELEASE['home-mijn-spelletjes'] === false, 'true, or false after a kill');
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /fav-|Mijn spelletjes|My games/, 'nothing of it ships in the HTML (no flash before the script)');
  const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
  const calls = main.match(/setupFavorites\(/g) || [];
  assert.equal(calls.length, 1, 'set up in one place');
  const at = main.indexOf('setupFavorites({');
  assert.match(main.slice(main.lastIndexOf('\n', main.lastIndexOf('if (', at)), at), /if \(isOn\('home-mijn-spelletjes'\)\) \{/, 'only with the flag on');
  const ui = readFileSync(new URL('../web/js/home-favorites.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon/, 'only the save, through storage.js');
});
