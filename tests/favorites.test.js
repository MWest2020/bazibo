import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFavorites, shownFavorites, isFavorite, toggleFavorite, mergeFavorites, FAV_MAX } from '../web/js/favorites.js';
import { GAMES } from '../web/js/games.js';
import * as store from '../web/js/storage.js';

// "Mijn spelletjes" (Mark, 4 Dec 2026): starred games pinned at the top of the home screen.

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

test('mergeSaves: the session\'s list only when it starred something (it starts without one)', () => {
  const stored = { version: 1, games: {}, settings: { muted: false, lang: 'nl', favorites: ['piano'] }, purchase: {} };
  assert.deepEqual(store.mergeSaves(stored, { games: {}, settings: { muted: false, lang: 'en' } }, true).settings.favorites, ['piano']);
  assert.deepEqual(store.mergeSaves(stored, { games: {}, settings: { muted: false, lang: 'nl', favorites: ['bubbels'] } }, true).settings.favorites, ['bubbels']);
  assert.deepEqual(store.mergeSaves(stored, { games: {}, settings: { muted: false, lang: 'nl', favorites: ['bubbels'] } }, false).settings.favorites, ['piano']);
});
