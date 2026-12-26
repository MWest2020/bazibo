import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FLAG, GAMES, SKINS, DEFAULT_SKIN, MAX_SET, NOOP, SETS, cleanDone, cleanPlants, createGrowth, furthest, growHandle, kindOf, readOn, readSkin, stepOf } from '../web/js/groeibeloning.js';
import { growSvg, grownSvg, grownBody, flowerHead } from '../web/js/groeibeloning-art.js';
import { RELEASE } from '../web/js/release.js';
import { GROUPS as TILE_GROUPS } from '../web/js/settings-tiles.js';
import { allStrings } from '../web/js/i18n.js';
import * as store from '../web/js/storage.js';
import { payloadOf, sanitizePayload, mergeTransfer, replaceTransfer } from '../web/js/transfer.js';
import { backAction } from '../web/js/back.js';

// Groeiend plantje of diertje (Mark's brief of 26 Dec 2026, "KLAAR ALS": growth, a wrong answer, stopping and going on,
// grown at the end, the switch on and off, kept after a restart), behind the release flag 'ouders-groeien'. Since his
// mail of 26 Dec 2026, 18:14 ("too small ... above the stars after a full exercise. Then, after a full row of exercises
// have a plant"): one step per finished set, big on its end card above the stars, grown after SETS sets.

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

function fakePreferences(initial = {}) {
  const m = new Map(Object.entries(initial));
  return { get: async ({ key }) => ({ value: m.has(key) ? m.get(key) : null }), set: async ({ key, value }) => void m.set(key, value) };
}

/** A store, a view and the words for createGrowth, all in memory; `state` is what a parent chose. */
function rig({ on = true, skin = 'zonnebloem', plants = {}, readFailed = false } = {}) {
  const state = { on, skin, plants: { ...plants }, done: [], readFailed };
  const cards = [];
  const said = [];
  const fakeStore = {
    loadGrowPlants: () => cleanPlants(state.plants),
    saveGrowPlant: (k, e) => void (state.plants[k] = e),
    saveGrowDone: (s) => void (state.done.includes(s) || state.done.push(s)),
    readFailed: () => state.readFailed,
  };
  const view = { card: (s, from, to) => (cards.push({ skin: s, from, to }), `<grow ${s} ${from}-${to}>`), say: (w) => said.push(w) };
  const words = { step: (kind, n, total) => `${kind} ${n}/${total}`, card: (kind) => `card ${kind}`, end: (kind) => `end ${kind}` };
  const make = () => createGrowth({ store: fakeStore, on: () => state.on, skin: () => state.skin, view, words });
  return { state, cards, said, make, grow: make() };
}

/** A set played to its end card: start, then the end card's options through endCard. */
const finishSet = (h, opts = { title: 'Super!', buttons: [] }) => (h.start(), h.endCard(opts));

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
    'grow.card.plant', 'grow.card.egg', ...SKINS.map((s) => `grow.skin.${s}`), ...['plant', 'kuiken', 'draak'].flatMap((k) => [`grow.live.${k}`, `grow.end.${k}`])];
  for (const lang of ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr']) {
    const s = allStrings()[lang];
    for (const k of keys) assert.ok(typeof s[k] === 'string' && s[k].length, `${lang} ${k}`);
    for (const k of ['plant', 'kuiken', 'draak']) {
      assert.match(s[`grow.live.${k}`], /\{n\}/);
      assert.match(s[`grow.live.${k}`], /\{total\}/);
      assert.doesNotMatch(s[`grow.live.${k}`], /\{(n|total)\}[^\s.,:/!?)]/, `${lang}: never a suffix on a placeholder`);
    }
    assert.match(s['grow.how'], /\{n\}\s/, `${lang}: how many sets, from SETS`);
  }
  const nl = allStrings().nl;
  assert.equal(nl['grow.end.plant'], 'Je plantje is klaar!', "Mark's own words");
  assert.equal(nl['grow.live.plant'], 'Je plantje groeit, stap {n} van {total}.');
  assert.equal(nl['grow.end.kuiken'], 'Je kuikentje is uit het ei!');
  assert.equal(nl['grow.end.draak'], 'Je draakje is uit het ei!');
  assert.equal(nl['grow.card.plant'], 'Je plantje is gegroeid!');
});

test('KLAAR ALS: one step per finished set, on its end card; grown after SETS sets; then a new seed', () => {
  assert.equal(SETS, 5);
  for (const [skin, kind] of [['zonnebloem', 'plant'], ['tulp', 'plant'], ['cactus', 'plant'], ['kuiken', 'kuiken'], ['draak', 'draak']]) {
    const r = rig({ skin });
    const h = r.grow('tafels');
    for (let k = 1; k <= SETS; k++) {
      h.start();
      assert.equal(r.cards.length, k - 1, 'nothing while the child plays');
      const out = h.endCard({ title: 'Super!', buttons: [] });
      assert.deepEqual(r.cards.at(-1), { skin, from: k - 1, to: k }, `set ${k}: grows from ${k - 1} to ${k}`);
      assert.equal(out.grow, `<grow ${skin} ${k - 1}-${k}>`, 'the big picture for the end card');
      assert.equal(out.note, k < SETS ? `card ${kind}` : `end ${kind}`, 'one calm line; at full growth the existing one');
      assert.equal(r.said.at(-1), k < SETS ? `${kind} ${k}/${SETS}` : `end ${kind}`, 'the screen reader hears the step');
      assert.deepEqual(r.state.plants.tafels, { s: k < SETS ? k : 0, n: SETS }, 'kept at once');
    }
    assert.deepEqual(r.state.done, [skin], 'grown once (never a count; Aankleden)');
    // the next finished set starts a new seed of the same kind
    finishSet(h);
    assert.deepEqual(r.cards.at(-1), { skin, from: 0, to: 1 });
    assert.deepEqual(r.state.done, [skin]);
  }
  // counted per game: another game has its own plant
  const r = rig();
  finishSet(r.grow('tafels'));
  finishSet(r.grow('tafels'));
  finishSet(r.grow('klok'));
  assert.deepEqual(r.state.plants, { tafels: { s: 2, n: SETS }, klok: { s: 1, n: SETS } });
  // one end card counts once: shown again (the same set), it shows the same step and stores nothing more
  const h = r.grow('kralen');
  h.start();
  const a = h.endCard({});
  const b = h.endCard({});
  assert.equal(a.grow, b.grow);
  assert.deepEqual(r.state.plants.kralen, { s: 1, n: SETS });
});

test('KLAAR ALS: a wrong answer changes nothing: a finished set always counts, mistakes or not', () => {
  // the games call nothing on a mistake, nor on a right answer: only start() and the end card
  for (const file of ['tafels/tafels.js', 'tafels/blik-ui.js', 'klok/klok.js', 'kangoeroe/kangoeroe.js', 'letters/letters.js', 'kermis/kermis.js', 'kralen/kralen.js', 'winkel/winkel.js', 'keuken/keuken.js', 'verf/verf.js', 'kaart/kaart.js']) {
    const src = read(`../web/games/${file}`);
    const calls = [...src.matchAll(/\bgrow\.([a-zA-Z]+)\(/g)].map((m) => m[1]);
    assert.ok(calls.every((c) => ['start', 'off', 'endCard'].includes(c)), `${file}: ${calls}`);
  }
  // one star or three: the same step
  const r = rig();
  finishSet(r.grow('klok'), { title: 'Goed geprobeerd', art: '1 star', buttons: [] });
  finishSet(r.grow('klok'), { title: 'Super!', art: '3 stars', buttons: [] });
  assert.deepEqual(r.cards.map((c) => c.to), [1, 2]);
});

test('KLAAR ALS: stopped halfway, nothing changes; the plant stands the same next time (also after a restart); never smaller', () => {
  const r = rig();
  const h = r.grow('kangoeroe');
  finishSet(h);
  finishSet(h);
  h.start(); // ... and the child stops halfway: no end card
  assert.deepEqual(r.state.plants.kangoeroe, { s: 2, n: SETS }, 'a set left halfway does not count');
  assert.equal(r.cards.length, 2);
  // the app closed and opened again: a new createGrowth over the same save
  const again = r.make()('kangoeroe');
  finishSet(again);
  assert.deepEqual(r.cards.at(-1), { skin: 'zonnebloem', from: 2, to: 3 }, 'where it stood, and it grows on');
  // a plant kept before 27 Dec 2026 (a step per exercise, n = the set's length): the same share or a little more,
  // never less, never grown
  for (const [s, n] of [[3, 8], [1, 10], [5, 6], [2, 3], [9, 10], [0, 10]]) {
    const k = stepOf({ s, n });
    assert.ok((k / SETS >= s / n - 1e-9 || k === SETS - 1) && k < SETS, `${s}/${n} -> ${k}`);
  }
  assert.equal(stepOf({ s: 3, n: SETS }), 3);
  assert.equal(stepOf(undefined), 0);
  assert.equal(stepOf({ s: 5, n: 5 }), 0, 'a broken entry: a seed');
  const late = rig({ plants: { klok: { s: 9, n: 10 } } });
  finishSet(late.grow('klok'));
  assert.deepEqual(late.cards.at(-1), { skin: 'zonnebloem', from: 4, to: 5 }, 'nearly grown: grown at the next finished set');
  // a merge of two saves keeps the plant that had grown further
  assert.deepEqual(furthest({ s: 2, n: 10 }, { s: 3, n: 8 }), { s: 3, n: 8 });
  assert.deepEqual(furthest({ s: 2, n: SETS }, { s: 3, n: 10 }), { s: 2, n: SETS });
  assert.deepEqual(furthest({ s: 5, n: 10 }, undefined), { s: 5, n: 10 });
});

test('KLAAR ALS: at the end of a set the line and the big picture on the end card; no new set starts by itself', () => {
  const r = rig({ skin: 'kuiken' });
  const h = r.grow('kralen');
  h.start();
  const go = () => {};
  const opts = { title: 'Goed gedaan', text: 'Alle kralen', buttons: [['Nog een keer', 'big primary', go]] };
  const out = h.endCard(opts);
  assert.equal(out.note, 'card kuiken');
  assert.deepEqual(out.marks, { note: FLAG }, 'the red mark on acceptance');
  assert.equal(out.buttons, opts.buttons, 'the same buttons: the child chooses, nothing starts');
  assert.deepEqual([out.title, out.text], [opts.title, opts.text]);
  assert.equal(r.grow('winkel').endCard({ note: 'x' }).note, 'x', 'no set started: unchanged');
  const w = r.grow('winkel');
  w.start();
  assert.equal(w.endCard({ note: 'x' }).note, 'x card kuiken', 'a note already there keeps its place');
  // every game ends its end card through endCard, and none starts a new set from it
  for (const file of ['tafels/tafels.js', 'tafels/blik-ui.js', 'klok/klok.js', 'kangoeroe/kangoeroe.js', 'letters/letters.js', 'kermis/kermis.js', 'kralen/kralen.js', 'winkel/winkel.js', 'keuken/keuken.js', 'verf/verf.js', 'kaart/kaart.js']) {
    const src = read(`../web/games/${file}`);
    assert.match(src, /const grow = growHandle\(shell, '[a-z-]+'\);/, file);
    assert.match(src, /grow\.start\(\)/, file);
    assert.match(src, /shell\.showOverlay\(\s*grow\.endCard\(\{/, file);
  }
  // the shell: the big picture in its own place above the stars, emptied and hidden for every other card
  const main = read('../web/js/main.js');
  assert.match(main, /const growSlot = \$\('#ov-grow'\);\n\s+if \(growSlot\) \{\n\s+growSlot\.innerHTML = grow;\n\s+growSlot\.hidden = !grow;/);
  const ui = read('../web/js/groeibeloning-ui.js');
  assert.match(ui, /slot\.id = 'ov-grow';[\s\S]*?slot\.hidden = true;\n\s+\$\('#ov-art'\)\.before\(slot\);/, 'made only with the flag on, before the stars');
  assert.match(ui, /class="grow-pic" data-kind="\$\{kind\}" aria-hidden="true"/, 'the drawing is hidden from a screen reader');
  assert.match(ui, /id="grow-live" aria-live="polite"/, 'which hears the step in a polite live region');
  // reduced motion: only the new step, at once
  const css = read('../web/css/style.css');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\n\s+\.grow-from \{ display: none; \}\n\}/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\n\s+\.grow-from \{ animation:/, 'animated only without reduced motion');
  assert.doesNotMatch(css, /\.grow-plant|\.grow-host/, 'nothing left of the little plant beside the dots');
});

test('KLAAR ALS: the switch: on by default; off means no plant, no line, no step stored and nothing erased', () => {
  assert.equal(readOn(undefined), true, 'nothing stored = on');
  assert.equal(readOn(true), true);
  assert.equal(readOn(false), false);
  assert.equal(readSkin(undefined), DEFAULT_SKIN);
  assert.equal(readSkin('draak'), 'draak');
  assert.equal(readSkin('unicorn'), DEFAULT_SKIN);
  const r = rig({ on: false, plants: { letters: { s: 2, n: SETS } } });
  const h = r.grow('letters');
  h.start();
  const opts = { title: 'x', buttons: [] };
  assert.equal(h.endCard(opts), opts, 'the end card exactly as without');
  assert.deepEqual(r.cards, [], 'never drawn');
  assert.deepEqual(r.said, [], 'never said');
  assert.deepEqual(r.state.plants, { letters: { s: 2, n: SETS } }, 'off erases nothing and stores nothing');
  // switched off during a set: its end card has nothing; back on, the next set grows on from where it stood
  const r2 = rig({ plants: { keuken: { s: 1, n: SETS } } });
  const h2 = r2.grow('keuken');
  h2.start();
  r2.state.on = false;
  assert.equal(h2.endCard(opts), opts);
  r2.state.on = true;
  finishSet(h2);
  assert.deepEqual(r2.cards, [{ skin: 'zonnebloem', from: 1, to: 2 }]);
  // Kleurenkermis's race and two children, Verf mengen's Atelier: no plant
  const kermis = read('../web/games/kermis/kermis.js');
  assert.match(kermis, /if \(m !== 'race' && n === 1\) grow\.start\(\);\n\s+else grow\.off\(\);/);
  const k = rig();
  const kh = k.grow('kermis');
  kh.start();
  kh.off();
  assert.equal(kh.endCard(opts), opts);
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

test('the pictures: house style, no ids, url(#), styles, classes or text; every step differs and reads on its own', () => {
  for (const skin of SKINS) {
    let prev = null;
    for (let k = 0; k <= SETS; k++) {
      for (const sw of [3, 6]) {
        const svg = growSvg(skin, k, sw);
        assert.match(svg, /^<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">/);
        assert.doesNotMatch(svg, /\sid=|url\(#|<use|\sstyle=|\sclass=|<text|NaN|undefined/, `${skin} ${k}`);
        assert.ok(svg.includes('#28245c'), 'the ink outline');
      }
      const svg = growSvg(skin, k);
      assert.notEqual(svg, prev, `${skin}: step ${k} differs from the step before`);
      prev = svg;
    }
    assert.equal(grownSvg(skin, 3), growSvg(skin, SETS));
    assert.equal(growSvg(skin, 99), growSvg(skin, SETS), 'never past grown');
    assert.equal(growSvg(skin, -1), growSvg(skin, 0));
    // Aankleden: the grown drawing in its 48-unit frame with a 2-unit line
    assert.match(grownBody(skin), /^<g transform="scale\(0\.4\)">[\s\S]*stroke-width="5"/);
    assert.doesNotMatch(grownBody(skin), /<svg/);
  }
  assert.match(flowerHead('tulp'), /^<g transform="scale\(0\.4\)">/);
  assert.notEqual(flowerHead('tulp'), flowerHead('zonnebloem'));
  assert.equal(kindOf('tulp'), 'plant');
  assert.equal(kindOf('kuiken'), 'kuiken');
  assert.equal(kindOf('draak'), 'draak');
  // the egg: whole and cracking at first, the chick looks out of a little hole at step 3 and is out at the end; the
  // flower only when grown
  for (let k = 0; k <= 2; k++) assert.doesNotMatch(growSvg('kuiken', k), /#ffd166/, `kuiken ${k}: no chick yet`);
  assert.match(growSvg('kuiken', 3), /#ffd166/);
  for (let k = 0; k < SETS; k++) assert.doesNotMatch(growSvg('zonnebloem', k), /#f5b841/, `zonnebloem ${k}: no petals yet`);
  assert.match(growSvg('zonnebloem', SETS), /#f5b841/);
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

test('a session whose save could not be read yet shows no plant and counts nothing; once read, the next set grows', () => {
  const r = rig({ plants: { tafels: { s: 3, n: 5 } }, readFailed: true });
  const h = r.grow('tafels');
  const opts = { title: 'Super!', buttons: [] };
  assert.equal(finishSet(h, opts), opts, 'the end card exactly as without the plant');
  assert.deepEqual(r.cards, []);
  assert.deepEqual(r.said, []);
  assert.deepEqual(r.state.plants, { tafels: { s: 3, n: 5 } }, 'nothing written');
  r.state.readFailed = false;
  finishSet(h, opts);
  assert.deepEqual(r.cards.at(-1), { skin: 'zonnebloem', from: 3, to: 4 });
});
