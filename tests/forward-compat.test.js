// A rollback (promote.yml with an older commit, docs/how-to/web-release.md) runs older code on a save
// that newer code wrote. Mark, 6 Dec 2026: "voortaan een rollback kunnen uitvoeren is essentieel."
// So this version, which will be "the older version" after the next release, must keep everything it
// does not know when it loads and saves: games it does not have, settings, fields, pieces of a garden
// or an outfit. Nothing may be dropped silently, or a rollback wipes a child's progress.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../web/js/storage.js';
import { sanitizePayload, mergeTransfer, replaceTransfer, payloadOf, encodeSave, decodeText } from '../web/js/transfer.js';
import { decode, encode, unknownPlants, unknownOwnKinds, cleanOwnKinds, ITEMS as GARDEN_ITEMS } from '../web/games/tuintje/garden.js';
import { cleanOutfit, unknownPieces, KEPT_MAX, ITEMS as CLOTHES } from '../web/games/aankleden/catalog.js';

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
    tuintje: { plants: { p0: 'zonnebloem:20:70', p1: 'raket:50:60' }, ownKinds: { eigen1: 'tulp', eigen7: 'roos' }, season: 'winter' },
    aankleden: { outfits: { blokje: ['vleugels', 'cape'], kat: ['strik'] }, prints: { mijnshirt: 'd1', mijnpet: 'd2' }, music: true },
  },
};

test('a newer save keeps everything this version does not know, through every kind of write', async () => {
  const prefs = fakePreferences({ [store.SAVE_KEY]: JSON.stringify(FUTURE) });
  assert.equal(await store.init({ backend: store.preferencesBackend(prefs), legacyStorage: noLegacy }), 'newer');
  // every write function of storage.js, as the games and the shell use them
  store.saveSettings({ muted: true, lang: 'en' });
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
  assert.deepEqual(saved.settings.favorites, ['tuintje', 'ruimte'], 'the list of the parked home-screen feature stays as it was');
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
  assert.equal(store.deleteDrawing('tekenen', 'd1', 15), true);
  await store.flushed();
  const gone = JSON.parse(prefs.dump()[store.SAVE_KEY]).games.tekenen.drawings.d1;
  assert.equal(gone.gone, true);
  assert.equal(gone.title, 'mijn huis', 'a drawing thrown away keeps its unknown fields');
  assert.equal(gone.s, undefined);
  assert.deepEqual(saved.games.tuintje, FUTURE.games.tuintje, 'a game section nobody wrote to is untouched');
  assert.deepEqual(saved.games.aankleden, FUTURE.games.aankleden);

  // a page thrown away keeps its unknown fields too, and so does one cleared and coloured again
  assert.equal(store.deleteArt('kleuren', 'zon', 20), true);
  await store.flushed();
  let zon = JSON.parse(prefs.dump()[store.SAVE_KEY]).games.kleuren.art.zon;
  assert.equal(zon.gone, true);
  assert.equal(zon.brush, 'big');
  store.saveArt('kleuren', 'zon', { f: { a: 4 }, t: 22 });
  await store.flushed();
  zon = JSON.parse(prefs.dump()[store.SAVE_KEY]).games.kleuren.art.zon;
  assert.deepEqual([zon.f, zon.gone, zon.brush], [{ a: 4 }, undefined, 'big']);
});

test('Mijn tuintje: things a newer version planted stay in the garden when this version saves it', () => {
  const known = GARDEN_ITEMS[0].id;
  const raw = { p0: `${known}:20:70`, p1: 'raket:50:60', p2: 'eigen7:30:80', p3: 'eigen1:40:75', p4: 'kapot', p5: `${known}:60:70`, p6: 'eigen2:50:80' };
  const kinds = cleanOwnKinds({ eigen1: 'tulp', eigen7: 'roos' });
  const ownOk = (id) => !!kinds[id];
  const garden = decode(raw, ownOk);
  const keptKinds = unknownOwnKinds({ eigen1: 'tulp', eigen7: 'roos', eigen3: 'orchidee' });
  const raw3 = { ...raw, p7: 'eigen3:20:90' };
  const kept = unknownPlants(raw3, ownOk, (id) => id in keptKinds);
  assert.deepEqual(kept, ['raket:50:60', 'eigen7:30:80', 'eigen3:20:90'], 'unknown things, and an own flower of a kind this version does not know, as stored');
  assert.ok(!kept.includes('eigen2:50:80'), 'an own flower without any kind is nobody\'s: not kept');
  assert.ok(garden.every((p) => p.id !== 'raket' && p.id !== 'eigen7'), 'not drawn here');
  const out = encode(garden, kept);
  assert.deepEqual(Object.values(out).slice(-kept.length), kept, 'written back after the known ones');
  assert.equal(Object.keys(out).length, garden.length + kept.length);
  assert.deepEqual(unknownOwnKinds({ eigen1: 'tulp', eigen7: 'roos', eigen2: 'nieuw', eigen3: '', __proto__x: 'a', eigen4: 'Roos!' }), { eigen7: 'roos', eigen2: 'nieuw' }, 'only ids and kinds of the right shape, never empty');
  assert.deepEqual(encode([], []), {});
});

test('Mijn tuintje: a look of a known thing (the female blackbird) is known, never kept twice', () => {
  const raw = { p0: 'merel:20:40', p1: 'merelv:40:40', p2: 'raket:50:60' };
  const garden = decode(raw);
  const kept = unknownPlants(raw);
  assert.deepEqual(garden.map((p) => p.id), ['merel', 'merelv'], 'drawn here');
  assert.deepEqual(kept, ['raket:50:60'], 'only what this version cannot draw is kept');
  assert.equal(Object.keys(encode(garden, kept)).length, 3, 'saving does not double the blackbird');
});

test('Aankleden: pieces a newer version had stay on, before the ones this version knows', () => {
  const known = CLOTHES[0].id;
  const list = ['vleugels', known, 'superpak', 42, '__proto__', 'Hoofd'];
  assert.deepEqual(unknownPieces(list), ['vleugels', 'superpak'], 'only ids of the right shape');
  assert.deepEqual(cleanOutfit(list), [known]);
  assert.deepEqual(unknownPieces('kapot'), []);
  const many = Array.from({ length: 30 }, (_, i) => `nieuw${i}`);
  assert.equal(unknownPieces(many).length, KEPT_MAX, 'a bounded number, so an outfit stays inside 32 and the transfer\'s 16');
  assert.ok(KEPT_MAX + 8 <= 16);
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
  assert.deepEqual(merged.games.kleuren.art.zon.layers, [1, 2], 'a merged colouring page keeps the fields this version does not know');
  assert.equal(merged.games.kleuren.art.zon.brush, 'big');
  // a newer drawing coming in keeps the unknown fields of mine under its own
  const incoming = { games: { tekenen: { drawings: { d1: { s: DRAW_B, t: 99 } } } }, settings: {} };
  const withDrawing = mergeTransfer(stored, incoming);
  assert.deepEqual([withDrawing.games.tekenen.drawings.d1.s, withDrawing.games.tekenen.drawings.d1.title], [DRAW_B, 'mijn huis']);
  const deleted = mergeTransfer(stored, { games: { tekenen: { drawings: { d1: { t: 99, gone: true } } } }, settings: {} });
  assert.deepEqual([deleted.games.tekenen.drawings.d1.gone, deleted.games.tekenen.drawings.d1.s, deleted.games.tekenen.drawings.d1.title], [true, undefined, 'mijn huis']);
  const replaced = replaceTransfer(stored, payload);
  assert.deepEqual(replaced.future, FUTURE.future);
  assert.equal(replaced.settings.theme, 'dark');
  assert.equal(replaced.purchase.store, 'play');
});

// Mijn spelletjes was taken out of the code on 7 Dec 2026 (Mark: "tijdelijk volledig weg", to come
// back in a controlled way). The lists children already made must survive this version untouched:
// it shows nothing of them, but loads, saves and transfers them as they are.
test('a save of this version with settings.favorites keeps the list through load, every write, a reload and a transfer', async () => {
  const LIST = ['treintje', 'piano', 'ruimte'];
  const doc = { version: store.VERSION, games: { bubbels: { stars: { 1: 2 } } }, settings: { muted: false, lang: 'nl', favorites: LIST }, purchase: { owned: false } };
  const prefs = fakePreferences({ [store.SAVE_KEY]: JSON.stringify(doc) });
  await store.init({ backend: store.preferencesBackend(prefs), legacyStorage: noLegacy });
  assert.deepEqual(store.snapshot().settings.favorites, LIST, 'loaded as it was');
  store.saveSettings({ muted: true, lang: 'en' });
  store.saveMicGatePassed();
  store.recordStars('bubbels', '2', 3);
  store.saveGameOption('bubbels', 'lastLevel', 2);
  await store.flushed();
  const saved = JSON.parse(prefs.dump()[store.SAVE_KEY]);
  assert.deepEqual(saved.settings.favorites, LIST, 'saved back as it was');
  assert.deepEqual([saved.settings.muted, saved.settings.lang, saved.games.bubbels.stars[2]], [true, 'en', 3], 'the writes themselves landed');
  // the next start reads it again
  const again = fakePreferences({ [store.SAVE_KEY]: prefs.dump()[store.SAVE_KEY] });
  await store.init({ backend: store.preferencesBackend(again), legacyStorage: noLegacy });
  assert.deepEqual(store.snapshot().settings.favorites, LIST, 'still there after a reload');

  // Voortgang overzetten: the list travels in the code, and a receiver keeps it
  const sent = await decodeText(await encodeSave(store.snapshot()));
  assert.deepEqual(sent.settings.favorites, LIST, 'it travels in the code');
  assert.deepEqual(sanitizePayload(payloadOf(store.snapshot())).settings.favorites, LIST);
  const blank = { version: store.VERSION, games: {}, settings: { muted: false, lang: 'nl' }, purchase: { owned: false } };
  assert.deepEqual(replaceTransfer(blank, sent).settings.favorites, LIST, 'replace takes it');
  assert.deepEqual(mergeTransfer(blank, sent).settings.favorites, LIST, 'merge takes it');
  const own = { ...blank, settings: { ...blank.settings, favorites: ['kwartet', 'piano'] } };
  assert.deepEqual(mergeTransfer(own, sent).settings.favorites, ['kwartet', 'piano', 'treintje', 'ruimte'], "merge keeps the receiver's first");
  const plain = sanitizePayload(payloadOf(blank));
  assert.deepEqual(replaceTransfer(own, plain).settings.favorites, ['kwartet', 'piano'], 'a code without the list leaves the receiver\'s alone');
  // and the receiver, applying it, saves it
  assert.equal(await store.applyTransfer(replaceTransfer(blank, sent)), true);
  await store.flushed();
  assert.deepEqual(JSON.parse(again.dump()[store.SAVE_KEY]).settings.favorites, LIST, 'saved on the receiving device');
});
