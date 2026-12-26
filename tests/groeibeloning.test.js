import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FLAG, GAMES, SKINS, DEFAULT_SKIN, MAX_SET, NOOP, carry, cleanDone, cleanPlants, createGrowth, furthest, growHandle, kindOf, readOn, readSkin, stageAfter } from '../web/js/groeibeloning.js';
import { growSvg, grownSvg } from '../web/js/groeibeloning-art.js';
import { RELEASE } from '../web/js/release.js';
import { GROUPS as TILE_GROUPS } from '../web/js/settings-tiles.js';
import { allStrings } from '../web/js/i18n.js';
import * as store from '../web/js/storage.js';
import { payloadOf, sanitizePayload, mergeTransfer, replaceTransfer } from '../web/js/transfer.js';
import { backAction } from '../web/js/back.js';

// Groeiend plantje of diertje (Mark's brief of 26 Dec 2026, "KLAAR ALS": growth per exercise, a wrong answer, stopping
// and going on, grown at the end, the switch on and off, kept after a restart), behind the release flag 'ouders-groeien'.

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

function fakePreferences(initial = {}) {
  const m = new Map(Object.entries(initial));
  return { get: async ({ key }) => ({ value: m.has(key) ? m.get(key) : null }), set: async ({ key, value }) => void m.set(key, value) };
}

/** A store, a view and the words for createGrowth, all in memory; `state` is what a parent chose. */
function rig({ on = true, skin = 'zonnebloem', plants = {} } = {}) {
  const state = { on, skin, plants: { ...plants }, done: [] };
  const shown = [];
  const said = [];
  const hidden = [];
  const fakeStore = {
    loadGrowPlants: () => cleanPlants(state.plants),
    saveGrowPlant: (k, e) => void (state.plants[k] = e),
    saveGrowDone: (s) => void (state.done.includes(s) || state.done.push(s)),
  };
  const view = { show: (key, anchor, v) => shown.push({ key, anchor, ...v }), hide: (key) => hidden.push(key), say: (w) => said.push(w), art: (s) => `<art ${s}>` };
  const words = { step: (kind, n, total) => `${kind} ${n}/${total}`, end: (kind) => `end ${kind}` };
  const make = () => createGrowth({ store: fakeStore, on: () => state.on, skin: () => state.skin, view, words });
  return { state, shown, said, hidden, make, grow: make() };
}

test('the release flag: test; set up in one place, only with the flag on; nothing in the HTML; no network, timers or sound', () => {
  assert.ok(RELEASE[FLAG] === 'test' || RELEASE[FLAG] === true || RELEASE[FLAG] === false, "'test' until Mark's live");
  const main = read('../web/js/main.js');
  assert.equal((main.match(/setupGroei\(/g) || []).length, 1);
  const at = main.indexOf('groei = setupGroei(');
  assert.match(main.slice(main.lastIndexOf('if (', at), at), /^if \(isOn\('ouders-groeien'\)\) \{/);
  assert.match(main, /if \(GROW_GAMES\.includes\(gameId\)\) shell\.grow = \(key = gameId\) => groei\?\.grow\(key\) \|\| null;/, 'without groei a game gets nothing');
  const html = read('../web/index.html');
  assert.doesNotMatch(html.replace(/<link rel="modulepreload"[^>]*>/g, ''), /groeibeloning|groeien|grow-|growOn/i, 'only its modules in the preload list (groei is Groeitegels)');
  for (const f of ['groeibeloning.js', 'groeibeloning-ui.js', 'groeibeloning-art.js']) {
    const src = read(`../web/js/${f}`);
    assert.doesNotMatch(src, /localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon|WebSocket/, `${f}: only the save, through storage.js`);
    assert.doesNotMatch(src, /setInterval|setTimeout|Date\.now|performance\.now/, `${f}: no clock, no timer`);
    assert.doesNotMatch(src, /audio\.js|sfx\.|new Audio|AudioContext|vibrate/, `${f}: never a sound`);
    assert.doesNotMatch(src, /Math\.random|randomCard/, `${f}: nothing random`);
    assert.doesNotMatch(src.replace(/^\s*\/\/.*$/gm, ''), /\b(coin|points?|streak|leaderboard|notification|purchase|unlock|owned)\b/i, `${f}: no coins, points, streaks, notifications or link to the payment`);
  }
  const ui = read('../web/js/groeibeloning-ui.js');
  assert.match(ui, /open\.addEventListener\('click', \(\) => \{[\s\S]*?askParent\(\(\) => \{[\s\S]*?show\('groeien'\)/, 'the screen only after the gate');
  assert.equal(backAction({ screen: 'groeien' }), 'settings');
});

test('Settings › Voor ouders: the tile asks the gate; its strings in all eight languages', () => {
  const parents = TILE_GROUPS.find((g) => g.id === 'parents');
  const tile = parents.tiles.find((x) => x.id === 'groeien');
  assert.ok(tile && tile.gate === true && tile.press === '#btn-groeien');
  const keys = ['grow.title', 'grow.lead', 'grow.textOn', 'grow.textOff', 'grow.open', 'grow.pick', 'grow.how', 'settings.tile.groeien', 'settings.tile.groeienSub',
    ...SKINS.map((s) => `grow.skin.${s}`), ...['plant', 'kuiken', 'draak'].flatMap((k) => [`grow.live.${k}`, `grow.end.${k}`])];
  for (const lang of ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr']) {
    const s = allStrings()[lang];
    for (const k of keys) assert.ok(typeof s[k] === 'string' && s[k].length, `${lang} ${k}`);
    for (const k of ['plant', 'kuiken', 'draak']) {
      assert.match(s[`grow.live.${k}`], /\{n\}/);
      assert.match(s[`grow.live.${k}`], /\{total\}/);
      assert.doesNotMatch(s[`grow.live.${k}`], /\{(n|total)\}[^\s.,:/!?)]/, `${lang}: never a suffix on a placeholder`);
    }
  }
  const nl = allStrings().nl;
  assert.equal(nl['grow.end.plant'], 'Je plantje is klaar!', "Mark's own words");
  assert.equal(nl['grow.live.plant'], 'Je plantje groeit, stap {n} van {total}.');
  assert.equal(nl['grow.end.kuiken'], 'Je kuikentje is uit het ei!');
  assert.equal(nl['grow.end.draak'], 'Je draakje is uit het ei!');
});

test('KLAAR ALS: one step per exercise done, as many steps as the set is long, grown at the last one', () => {
  for (const total of [3, 5, 6, 8, 10]) {
    const r = rig();
    const h = r.grow('tafels');
    h.start(total, 'dots');
    assert.deepEqual(h.state(), { total, stage: 0, done: 0, base: 0, bloomed: false }, 'a seed at the start');
    assert.equal(r.shown.at(-1).anchor, 'dots');
    for (let k = 1; k <= total; k++) {
      h.step();
      assert.equal(h.state().stage, k, `step ${k} of ${total}`);
      assert.equal(r.shown.at(-1).stage, k);
      assert.equal(r.shown.at(-1).grew, true, 'drawn growing');
    }
    assert.equal(h.state().bloomed, true, 'grown at the last exercise');
    assert.deepEqual(r.said, Array.from({ length: total - 1 }, (_, k) => `plant ${k + 1}/${total}`), 'the screen reader hears each step; the last is the end card');
    h.step();
    assert.equal(h.state().stage, total, 'nothing beyond grown');
    assert.deepEqual(r.state.plants.tafels, { s: 0, n: total }, 'grown: the next set starts with a new seed');
    assert.deepEqual(r.state.done, ['zonnebloem'], 'grown once (never a count)');
  }
});

test('KLAAR ALS: a wrong answer changes nothing; after trying again it grows on', () => {
  // the games call step() only when an exercise is done; a mistake calls nothing, so the plant stands still
  const r = rig();
  const h = r.grow('klok');
  h.start(5, 'dots');
  h.step();
  const before = { ...h.state() };
  const drawn = r.shown.length;
  // ... a wrong answer here: the game calls nothing ...
  assert.deepEqual(h.state(), before);
  assert.equal(r.shown.length, drawn, 'not drawn again: no animation on a mistake');
  h.step(); // tried again, right
  assert.equal(h.state().stage, 2);
  // the games: a step only where an exercise is done (right, or shown after the tries), never in a wrong path
  for (const [file, wrongFn] of [['tafels/tafels.js', /\/\/ not this one[\s\S]*?\n {2}\}\n/], ['kralen/kralen.js', /game\.tried\.add\(k\);[\s\S]*?\n {2}\}\n/]]) {
    const src = read(`../web/games/${file}`);
    const m = src.match(wrongFn);
    assert.ok(m, file);
    assert.doesNotMatch(m[0], /grow\./, `${file}: nothing grows on a mistake`);
  }
});

test('KLAAR ALS: stopped halfway, the plant stands the same next time (also after a restart); never smaller', () => {
  const r = rig();
  const h = r.grow('kangoeroe');
  h.start(8, 'dots');
  for (let k = 0; k < 3; k++) h.step();
  assert.deepEqual(r.state.plants.kangoeroe, { s: 3, n: 8 }, 'kept after every step');
  // the app closed and opened again: a new createGrowth over the same save
  const again = r.make()('kangoeroe');
  again.start(8, 'dots');
  assert.equal(again.state().stage, 3, 'where it stood');
  again.step();
  assert.equal(again.state().stage, 4, 'and grows on');
  // a set of another length starts at the same share or a little more, never less
  for (const [s, n, total] of [[3, 8, 5], [1, 10, 8], [5, 6, 10], [2, 3, 3]]) assert.ok(carry({ s, n }, total) / total >= s / n - 1e-9, `${s}/${n} in ${total}`);
  // but only ever grown by a set's last exercise: at most one step before
  assert.equal(carry({ s: 9, n: 10 }, 5), 4);
  const late = rig({ plants: { klok: { s: 9, n: 10 } } }).grow('klok');
  late.start(10, 'dots');
  for (let k = 1; k < 10; k++) {
    late.step();
    assert.equal(late.state().stage, 9, 'waits one step before grown');
  }
  late.step();
  assert.equal(late.state().stage, 10);
  assert.equal(stageAfter(0, 3, 5), 3);
  assert.equal(stageAfter(4, 3, 5), 4);
  assert.equal(stageAfter(4, 5, 5), 5);
  assert.equal(stageAfter(4, 5, 10), 7, 'the steps left are spread over the set');
  assert.equal(stageAfter(4, 1, 10), 5, 'and it grows at once');
  // a step that shows no change is neither drawn nor said
  const quiet = rig({ plants: { klok: { s: 9, n: 10 } } });
  const qh = quiet.grow('klok');
  qh.start(10, 'dots');
  qh.step();
  assert.deepEqual(quiet.said, []);
  assert.equal(quiet.shown.length, 1, 'only the start');
  // a merge of two saves keeps the plant that had grown further
  assert.deepEqual(furthest({ s: 2, n: 10 }, { s: 3, n: 8 }), { s: 3, n: 8 });
  assert.deepEqual(furthest({ s: 5, n: 10 }, undefined), { s: 5, n: 10 });
});

test('KLAAR ALS: at the end the calm line and the grown picture on the end card; no new set starts by itself', () => {
  for (const [skin, kind] of [['zonnebloem', 'plant'], ['tulp', 'plant'], ['cactus', 'plant'], ['kuiken', 'kuiken'], ['draak', 'draak']]) {
    const r = rig({ skin });
    const h = r.grow('kralen');
    h.start(6, 'dots');
    for (let k = 0; k < 6; k++) h.step();
    const go = () => {};
    const opts = { title: 'Goed gedaan', text: 'Alle kralen', buttons: [['Nog een keer', 'big primary', go]] };
    const out = h.endCard(opts);
    assert.equal(out.note, `end ${kind}`);
    assert.equal(out.noteArt, `<art ${skin}>`);
    assert.deepEqual(out.marks, { note: FLAG }, 'the red mark on acceptance');
    assert.equal(out.buttons, opts.buttons, 'the same buttons: the child chooses, nothing starts');
    assert.deepEqual([out.title, out.text], [opts.title, opts.text]);
  }
  // a game that counted one exercise less: the set is over, so it is grown
  const r = rig();
  const h = r.grow('verf');
  h.start(5, 'dots');
  for (let k = 0; k < 4; k++) h.step();
  h.endCard({});
  assert.equal(h.state().stage, 5);
  assert.equal(r.shown.at(-1).stage, 5);
  // a note already there keeps its place
  assert.equal(r.grow('winkel').endCard({ note: 'x' }).note, 'x', 'no set: unchanged');
  // every game ends its end card through endCard, and none starts a new set from it
  for (const file of ['tafels/tafels.js', 'tafels/blik-ui.js', 'klok/klok.js', 'kangoeroe/kangoeroe.js', 'letters/letters.js', 'kermis/kermis.js', 'kralen/kralen.js', 'winkel/winkel.js', 'keuken/keuken.js', 'verf/verf.js', 'kaart/kaart.js']) {
    const src = read(`../web/games/${file}`);
    assert.match(src, /const grow = growHandle\(shell, '[a-z-]+'\);/, file);
    assert.match(src, /grow\.start\(/, file);
    assert.match(src, /grow\.step\(\)/, file);
    assert.match(src, /shell\.showOverlay\(\s*grow\.endCard\(\{/, file);
  }
});

test('KLAAR ALS: the switch: on by default; off means no plant, no line, no step stored and nothing erased', () => {
  assert.equal(readOn(undefined), true, 'nothing stored = on');
  assert.equal(readOn(true), true);
  assert.equal(readOn(false), false);
  assert.equal(readSkin(undefined), DEFAULT_SKIN);
  assert.equal(readSkin('draak'), 'draak');
  assert.equal(readSkin('unicorn'), DEFAULT_SKIN);
  const r = rig({ on: false, plants: { letters: { s: 2, n: 8 } } });
  const h = r.grow('letters');
  h.start(8, 'dots');
  h.step();
  const opts = { title: 'x', buttons: [] };
  assert.equal(h.endCard(opts), opts, 'the end card exactly as without');
  assert.deepEqual(r.shown, [], 'never drawn');
  assert.deepEqual(r.said, [], 'never said');
  assert.deepEqual(r.state.plants, { letters: { s: 2, n: 8 } }, 'off erases nothing and stores nothing');
  assert.deepEqual(r.hidden, ['letters'], 'and takes away a plant that was there');
  // switched off in the middle of a set: steps do nothing; back on, it stands where it was
  const r2 = rig();
  const h2 = r2.grow('keuken');
  h2.start(6, 'dots');
  h2.step();
  r2.state.on = false;
  h2.step();
  assert.equal(h2.state().stage, 1);
  r2.state.on = true;
  r2.grow.redrawAll();
  assert.equal(r2.shown.at(-1).stage, 1);
  assert.equal(r2.shown.at(-1).grew, false, 'drawn as it stands, no animation');
  // Kleurenkermis's race and two children: no plant
  const kermis = read('../web/games/kermis/kermis.js');
  assert.match(kermis, /if \(m !== 'race' && n === 1\) grow\.start\(ROUND_LEN, \$\('#kk-dots'\)\);\n\s+else grow\.off\(\);/);
  // the flag off: the shell gives no grow, and a game's handle does nothing
  assert.equal(growHandle({}, 'tafels'), NOOP);
  assert.equal(growHandle({ grow: () => null }, 'tafels'), NOOP);
  assert.equal(NOOP.endCard(opts), opts);
  // only the learning games with a set; never Gevoelens (Mark, 26 Dec 2026), never Afval (it has its own growing flower)
  assert.ok(!GAMES.includes('gevoelens') && !GAMES.includes('afval'));
  for (const id of ['gevoelens', 'afval']) assert.doesNotMatch(read(`../web/games/${id}/${id}.js`), /grow(Handle|\.)/);
});

test('KLAAR ALS: kept after a restart, on this device only (never in Voortgang overzetten)', async () => {
  const prefs = fakePreferences();
  const backend = store.preferencesBackend(prefs);
  await store.init({ backend, legacyStorage: null, retryDelayMs: 0 });
  assert.equal(store.loadGrowOn(), undefined, 'nothing stored: on (readOn)');
  store.saveGrowOn(false);
  store.saveGrowSkin('kuiken');
  store.saveGrowPlant('tafels', { s: 4, n: 10 });
  store.saveGrowDone('tulp');
  store.saveGrowOn('nee');
  store.saveGrowSkin('unicorn');
  store.saveGrowPlant('tafels', { s: 10, n: 10 });
  store.saveGrowPlant('Bad Key', { s: 1, n: 2 });
  store.saveGrowPlant('klok', { s: 1, n: MAX_SET + 1 });
  await new Promise((r) => setTimeout(r, 10));
  await store.init({ backend, legacyStorage: null, retryDelayMs: 0 }); // the app opened again
  assert.equal(store.loadGrowOn(), false);
  assert.equal(store.loadGrowSkin(), 'kuiken');
  assert.deepEqual(store.loadGrowPlants(), { tafels: { s: 4, n: 10 } });
  assert.deepEqual(store.loadGrowDone(), ['tulp']);
  const snap = store.snapshot();
  const payload = payloadOf(snap);
  for (const k of ['growOn', 'growSkin', 'growPlants', 'growDone']) assert.equal(k in (payload.settings || {}), false, `${k} not in a transfer`);
  const clean = sanitizePayload({ ...payload, settings: { muted: false, lang: 'nl', growOn: true, growPlants: { tafels: { s: 9, n: 10 } } } });
  assert.equal('growOn' in (clean.settings || {}), false);
  const mine = { version: 1, games: {}, settings: { growOn: false, growPlants: { tafels: { s: 4, n: 10 } } }, purchase: {} };
  for (const merged of [mergeTransfer(mine, clean), replaceTransfer(mine, clean)]) {
    assert.equal(merged.settings.growOn, false);
    assert.deepEqual(merged.settings.growPlants, { tafels: { s: 4, n: 10 } });
  }
  // a session that could not read the save: a parent's choice made meanwhile wins; a plant keeps its furthest step
  const stored = { version: 1, games: {}, settings: { growOn: true, growSkin: 'tulp', growPlants: { tafels: { s: 6, n: 10 }, klok: { s: 1, n: 5 } }, growDone: ['tulp'] }, purchase: {} };
  const merged = store.mergeSaves(stored, { games: {}, settings: { growOn: false, growSkin: 'draak', growPlants: { tafels: { s: 2, n: 10 }, klok: { s: 3, n: 5 } }, growDone: ['draak'] } }, false);
  assert.equal(merged.settings.growOn, false);
  assert.equal(merged.settings.growSkin, 'draak');
  assert.deepEqual(merged.settings.growPlants, { tafels: { s: 6, n: 10 }, klok: { s: 3, n: 5 } });
  assert.deepEqual(merged.settings.growDone, ['tulp', 'draak']);
  assert.deepEqual(cleanDone(['draak', 'x', 'tulp']), ['tulp', 'draak']);
  const future = { version: 1, games: {}, settings: { growPlants: { 'a-much-longer-game-key-of-later': { s: 1, n: 99 }, tafels: { s: 1, n: 10 } } }, purchase: {} };
  assert.deepEqual(store.mergeSaves(future, { games: {}, settings: { growPlants: { tafels: { s: 5, n: 10 } } } }, false).settings.growPlants, { 'a-much-longer-game-key-of-later': { s: 1, n: 99 }, tafels: { s: 5, n: 10 } }, 'what this version does not know stays');
  assert.deepEqual(cleanPlants({ a: { s: 1, n: 3 }, B: { s: 1, n: 3 }, c: { s: 3, n: 3 }, d: 'x' }), { a: { s: 1, n: 3 } });
  // the save module keeps what it does not know
  const doc = read('../docs/reference/save-data.md');
  assert.match(doc, /growPlants/);
});

test('the pictures: house style, no ids, url(#), styles, classes or text; every step shows a little more', () => {
  for (const skin of SKINS) {
    for (const total of [3, 5, 6, 8, 10, 41, 50, 64]) {
      let prev = null;
      for (let k = 0; k <= total; k++) {
        const svg = growSvg(skin, k, total);
        assert.match(svg, /^<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">/);
        assert.doesNotMatch(svg, /\sid=|url\(#|<use|\sstyle=|\sclass=|<text|NaN|undefined/, `${skin} ${k}/${total}`);
        assert.ok(svg.includes('#28245c'), 'the ink outline');
        assert.notEqual(svg, prev, `${skin}: step ${k} of ${total} differs from the step before`);
        prev = svg;
      }
    }
    assert.equal(grownSvg(skin), growSvg(skin, 4, 4));
    assert.notEqual(grownSvg(skin), growSvg(skin, 3, 4));
  }
  assert.equal(kindOf('tulp'), 'plant');
  assert.equal(kindOf('kuiken'), 'kuiken');
  assert.equal(kindOf('draak'), 'draak');
  // the egg never looks cracked at the start, and the chick is only there once grown
  assert.doesNotMatch(growSvg('kuiken', 0, 5), /stroke-width="1.8"/);
  assert.doesNotMatch(growSvg('kuiken', 4, 5), /#ffd166/);
  assert.match(growSvg('kuiken', 5, 5), /#ffd166/);
});

test('Aankleden: what a child grew becomes a piece there, deterministically, once grown and only with the flag on', async () => {
  const { useFlags } = await import('../web/js/release.js');
  const { tabItems, tabOf, itemById, GROW_PIECES, cleanOutfit } = await import('../web/games/aankleden/catalog.js');
  const { meta, grownHere } = await import('../web/games/aankleden/meta.js');
  const { friendSvg, dressedDancerSvg, buddyOn, accessoryOn, BUDDY } = await import('../web/games/aankleden/art.js');
  const { VIEWBOX, FRIENDS, ankles } = await import('../web/games/aankleden/fit.js');
  assert.deepEqual(Object.values(GROW_PIECES).sort(), [...SKINS].sort(), 'one piece per skin');
  const prefs = fakePreferences();
  await store.init({ backend: store.preferencesBackend(prefs), legacyStorage: null, retryDelayMs: 0 });
  try {
    useFlags({ ...RELEASE, [FLAG]: true }, false);
    for (const id of Object.keys(GROW_PIECES)) {
      assert.equal(grownHere(id), false, `${id}: nothing grown yet`);
      assert.equal(meta.isLocked(id, true), true, `${id}: hidden, also in the full version (never bought)`);
      assert.ok(!tabItems(tabOf(id), grownHere).includes(id), `${id}: not in the catalog, not even as a padlock`);
    }
    store.saveGrowDone('kuiken');
    assert.equal(grownHere('kuikenmaatje'), true);
    assert.equal(meta.isLocked('kuikenmaatje', false), false, 'free once grown: no link to the purchase');
    assert.deepEqual(tabItems('extras', grownHere).filter((id) => GROW_PIECES[id]), ['kuikenmaatje'], 'only what was grown');
    assert.deepEqual(cleanOutfit(['kuikenmaatje', 'draakmaatje']), ['draakmaatje'], 'one little friend at a time');
    store.saveGrowOn(false);
    assert.equal(meta.isLocked('kuikenmaatje', false), true, 'a parent switched it off: hidden (kept in the save, not drawn)');
    store.saveGrowOn(true);
    assert.equal(grownHere('kuikenmaatje'), true, 'back when switched on');
    useFlags({ ...RELEASE, [FLAG]: false }, false);
    assert.equal(meta.isLocked('kuikenmaatje', false), true, 'the flag off: hidden again (kept in the save, not drawn)');
  } finally {
    useFlags(RELEASE, false);
  }
  // drawn inside the dressing room's window, beside the friend; never on Disco's dancers
  for (const f of FRIENDS) {
    for (const id of ['cactusmaatje', 'kuikenmaatje', 'draakmaatje']) {
      const svg = buddyOn(f, id);
      const [x, y, sc] = svg.match(/translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+)/).slice(1).map(Number);
      assert.ok(x + 6 * sc >= VIEWBOX.x && x + 42 * sc <= VIEWBOX.x + VIEWBOX.w, `${f} ${id}: across`);
      assert.ok(y + 8 * sc >= VIEWBOX.y && y + 46 * sc <= VIEWBOX.y + VIEWBOX.h, `${f} ${id}: up and down`);
      assert.ok(Math.abs(y + 46 * sc - (ankles(f)[1][1] + 7)) < 0.1, `${f} ${id}: on the floor`);
      assert.equal(sc, BUDDY.scale);
      assert.ok(friendSvg(f, [id]).includes('data-item="' + id + '"'));
      assert.doesNotMatch(dressedDancerSvg(f, [id]), /data-item/, `${f} ${id}: not on Disco's dancer`);
    }
    for (const id of ['zonnebloemclip', 'tulpclip']) {
      const svg = accessoryOn(f, id);
      const [x, y] = svg.match(/translate\(([-\d.]+) ([-\d.]+)\)/).slice(1).map(Number);
      assert.ok(x > 50 && x < VIEWBOX.x + VIEWBOX.w - 10 && y > VIEWBOX.y + 10, `${f} ${id}: on the head`);
      assert.match(dressedDancerSvg(f, [id]), /data-item/, `${f} ${id}: a clip dances along`);
    }
  }
  for (const id of Object.keys(GROW_PIECES)) assert.equal(itemById(id).kind, 'grow');
  assert.equal(meta.total, 37, 'the grown pieces are not counted as pieces to buy');
  assert.match(read('../web/games/aankleden/aankleden.js'), /total: meta\.total - OWN_ITEMS\.length/, 'nor in the offer');
  assert.match(read('../web/games/aankleden/wardrobe.js'), /slot !== 'buddy'/, 'a little friend alone is no cameo');
});
