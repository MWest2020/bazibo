// A rollback (promote.yml with an older commit, docs/how-to/web-release.md) runs older code on a save
// that newer code wrote. Mark, 6 Dec 2026: "voortaan een rollback kunnen uitvoeren is essentieel."
// So this version, which will be "the older version" after the next release, must keep everything it
// does not know when it loads and saves: games it does not have, settings, fields, pieces of a garden
// or an outfit. Nothing may be dropped silently, or a rollback wipes a child's progress.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../web/js/storage.js';
import { sanitizePayload, mergeTransfer, replaceTransfer } from '../web/js/transfer.js';
import { decode, encode, unknownPlants, unknownOwnKinds, cleanOwnKinds, ITEMS as GARDEN_ITEMS } from '../web/games/tuintje/garden.js';
import { cleanOutfit, unknownPieces, ITEMS as CLOTHES } from '../web/games/aankleden/catalog.js';

function fakePreferences(initial = {}) {
  const m = new Map(Object.entries(initial));
  return {
    get: async ({ key }) => ({ value: m.has(key) ? m.get(key) : null }),
    set: async ({ key, value }) => void m.set(key, value),
    dump: () => Object.fromEntries(m),
  };
}
const noLegacy = { getItem: () => null, setItem() {}, removeItem() {} };
const DRAW_A = 'sDBA' + 'AAAA' + 'BAAA' + 'BABA';
const DRAW_B = 'sDBA' + 'AAAA' + 'BBBB' + 'BABA';
const DRAW_C = 'sDBA' + 'BBBB' + 'AAAA' + 'BABA';
const clone = (v) => JSON.parse(JSON.stringify(v));

// What a newer version could have written: a version number this one does not know, a game it does
// not have, new fields everywhere it reads and writes.
const FUTURE = {
  version: 7,
  future: { sync: 'off', n: 3 },
  settings: { muted: false, lang: 'nl', favorites: ['tuintje', 'ruimte'], theme: 'dark', textSize: 2 },
  purchase: { owned: false, store: 'play' },
  webUnlock: { code: 'BZB1.test', activated: true, retried: false, device: 'abc' },
  games: {
    ruimte: { stars: { 'r-1': 3 }, rocket: { colour: 'red', parts: [1, 2] }, deep: { a: { b: { c: 1 } } } },
    bubbels: { stars: { 1: 3, 99: 2 }, newMode: 'zen' },
    kleuren: { art: { zon: { f: { a: 1 }, t: 5, done: true, layers: [1, 2], brush: 'big' } }, palette: 'pastel' },
    tekenen: { drawings: { d1: { s: DRAW_A, t: 5, title: 'mijn huis' } }, paper: 'grid' },
    tuintje: { plants: { p0: 'zon:20:70', p1: 'raket:50:60' }, ownKinds: { eigen1: 'tulp', eigen7: 'roos' }, season: 'winter' },
    aankleden: { outfits: { blokje: ['vleugels', 'cape'], kat: ['strik'] }, prints: { mijnshirt: 'd1', mijnpet: 'd2' }, music: true },
  },
};

test('a newer save keeps everything this version does not know, through every kind of write', async () => {
  const prefs = fakePreferences({ [store.SAVE_KEY]: JSON.stringify(FUTURE) });
  assert.equal(await store.init({ backend: store.preferencesBackend(prefs), legacyStorage: noLegacy }), 'newer');
  // every write function of storage.js, as the games and the shell use them
  store.saveSettings({ muted: true, lang: 'en' });
  store.saveFavorites(['tuintje', 'ruimte', 'verf']);
  store.saveMicGatePassed();
  store.recordStars('bubbels', '2', 3);
  store.saveProgress('bubbels', { stars: { 3: 1 } });
  store.recordRandomSolved('bubbels', 't1');
  store.saveGameOption('bubbels', 'lastLevel', 3);
  store.saveArt('kleuren', 'zon', { f: { a: 2, b: 3 }, done: false, t: 10 });
  store.saveArt('kleuren', 'maan', { f: { a: 1 }, t: 11 });
  assert.equal(store.saveDrawing('tekenen', 'd1', DRAW_B, 12), true);
  assert.equal(store.saveDrawing('tekenen', 'd2', DRAW_C, 13), true);
  store.deleteDrawing('tekenen', 'd2', 14);
  store.saveWebUnlock({ code: 'BZB1.test', activated: true, retried: true });
  store.fullCache.set(true);
  await store.flushed();
  const saved = JSON.parse(prefs.dump()[store.SAVE_KEY]);

  assert.equal(saved.version, 7, 'the newer version number stays');
  assert.deepEqual(saved.future, FUTURE.future, 'an unknown top-level field stays');
  assert.deepEqual(saved.games.ruimte, FUTURE.games.ruimte, 'a game this version does not have stays as it was');
  assert.equal(saved.settings.theme, 'dark');
  assert.equal(saved.settings.textSize, 2);
  assert.deepEqual(saved.settings.favorites, ['tuintje', 'ruimte', 'verf'], 'a starred game this version does not have stays');
  assert.equal(saved.purchase.store, 'play');
  assert.equal(saved.webUnlock.device, 'abc', 'a field kept with the same code stays');
  assert.equal(saved.games.bubbels.newMode, 'zen');
  assert.equal(saved.games.bubbels.stars[99], 2, 'a level this version does not have keeps its stars');
  assert.equal(saved.games.kleuren.palette, 'pastel');
  assert.deepEqual(saved.games.kleuren.art.zon.layers, [1, 2], 'a page coloured again keeps its unknown fields');
  assert.equal(saved.games.kleuren.art.zon.brush, 'big');
  assert.deepEqual(saved.games.kleuren.art.zon.f, { a: 2, b: 3 });
  assert.equal(saved.games.tekenen.paper, 'grid');
  assert.equal(saved.games.tekenen.drawings.d1.title, 'mijn huis', 'a drawing saved again keeps its unknown fields');
  assert.equal(saved.games.tekenen.drawings.d1.s, DRAW_B);
  assert.deepEqual(saved.games.tuintje, FUTURE.games.tuintje, 'a game section nobody wrote to is untouched');
  assert.deepEqual(saved.games.aankleden, FUTURE.games.aankleden);

  // a page thrown away keeps its unknown fields too
  store.deleteArt('kleuren', 'zon', 20);
  store.saveArt('kleuren', 'zon', { f: {}, t: 21 });
  await store.flushed();
  const after = JSON.parse(prefs.dump()[store.SAVE_KEY]);
  assert.equal(after.games.kleuren.art.zon.gone, true);
  assert.equal(after.games.kleuren.art.zon.brush, 'big');
});

test('Mijn tuintje: things a newer version planted stay in the garden when this version saves it', () => {
  const known = GARDEN_ITEMS[0].id;
  const raw = { p0: `${known}:20:70`, p1: 'raket:50:60', p2: 'eigen7:30:80', p3: 'eigen1:40:75', p4: 'kapot', p5: `${known}:60:70` };
  const kinds = cleanOwnKinds({ eigen1: 'tulp', eigen7: 'roos' });
  const ownOk = (id) => !!kinds[id];
  const garden = decode(raw, ownOk);
  const kept = unknownPlants(raw, ownOk);
  assert.deepEqual(kept, ['raket:50:60', 'eigen7:30:80'], 'unknown things and own flowers this version does not know, as stored');
  assert.ok(garden.every((p) => p.id !== 'raket' && p.id !== 'eigen7'), 'not drawn here');
  const out = encode(garden, kept);
  assert.deepEqual(Object.values(out).slice(-2), kept, 'written back after the known ones');
  assert.equal(Object.keys(out).length, garden.length + kept.length);
  assert.deepEqual(unknownOwnKinds({ eigen1: 'tulp', eigen7: 'roos', eigen2: 'nieuw' }), { eigen7: 'roos', eigen2: 'nieuw' });
  assert.deepEqual(encode([], []), {});
});

test('Aankleden: pieces a newer version had stay on, before the ones this version knows', () => {
  const known = CLOTHES[0].id;
  const list = ['vleugels', known, 'superpak', 42];
  assert.deepEqual(unknownPieces(list), ['vleugels', 'superpak']);
  assert.deepEqual(cleanOutfit(list), [known]);
  assert.deepEqual(unknownPieces('kapot'), []);
});

test('Voortgang overzetten keeps a game section this version does not know, and the receiver keeps its own unknown data', () => {
  const payload = sanitizePayload(clone(FUTURE));
  assert.deepEqual(payload.games.ruimte.stars, { 'r-1': 3 });
  assert.deepEqual(payload.games.ruimte.rocket, { colour: 'red', parts: [1, 2] }, 'a small flat option of an unknown game travels');
  assert.deepEqual(payload.games.tuintje.plants, FUTURE.games.tuintje.plants, 'unknown garden things travel');
  assert.deepEqual(payload.games.aankleden.outfits, FUTURE.games.aankleden.outfits, 'unknown friends and pieces travel');
  const stored = clone(FUTURE);
  const merged = mergeTransfer(stored, payload);
  assert.deepEqual(merged.future, FUTURE.future);
  assert.equal(merged.settings.theme, 'dark');
  assert.deepEqual(merged.games.ruimte.deep, FUTURE.games.ruimte.deep, 'the receiver keeps its own unknown values');
  const replaced = replaceTransfer(stored, payload);
  assert.deepEqual(replaced.future, FUTURE.future);
  assert.equal(replaced.settings.theme, 'dark');
  assert.equal(replaced.purchase.store, 'play');
});
