// Kerstsfeer (web/js/kerst.js, web/js/kerst-layer.js, release flag 'kerst'; Mark's mail of 13 Dec 2026): the date
// window, the flag, reduced motion, the parents' switch in Settings and how it is kept, which screens get snow,
// and that nothing of it loads outside its weeks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KERST_WINDOW, inKerstWindow, cleanKerst, kerstOffered, kerstOn, snowScreen, flakeCount, FLAKES, flakes, seeded } from '../web/js/kerst.js';
import { CRYSTAL, LOGO_CAP, garlandSwag } from '../web/js/kerst-layer.js';
import { RELEASE, TEST, resolveFlags, released } from '../web/js/release.js';
import { sceneSvg } from '../web/games/tuintje/art.js';
import * as store from '../web/js/storage.js';
import { sanitizePayload } from '../web/js/transfer.js';
import { allStrings } from '../web/js/i18n.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const day = (y, m, d) => new Date(y, m - 1, d, 12, 0, 0);

test('the window: 13 December to 6 January, both days included, over New Year, on the device\'s own calendar', () => {
  assert.deepEqual({ ...KERST_WINDOW }, { from: '12-13', to: '01-06' });
  assert.equal(inKerstWindow(day(2026, 12, 12)), false, 'the day before');
  assert.equal(inKerstWindow(day(2026, 12, 13)), true, 'the first day');
  assert.equal(inKerstWindow(new Date(2026, 11, 13, 0, 0, 1)), true, 'just after midnight on the first day');
  assert.equal(inKerstWindow(day(2026, 12, 24)), true);
  assert.equal(inKerstWindow(day(2026, 12, 31)), true);
  assert.equal(inKerstWindow(day(2027, 1, 1)), true, 'over New Year');
  assert.equal(inKerstWindow(day(2027, 1, 6)), true, 'the last day');
  assert.equal(inKerstWindow(new Date(2027, 0, 6, 23, 59, 59)), true, 'until the end of the last day');
  assert.equal(inKerstWindow(day(2027, 1, 7)), false, 'the day after');
  for (const [m, d] of [[2, 14], [6, 1], [11, 30], [12, 1]]) assert.equal(inKerstWindow(day(2027, m, d)), false, `${m}-${d}`);
  // the next year again, without a code change
  assert.equal(inKerstWindow(day(2027, 12, 20)), true);
});

test('the window is two dates to change and nothing else; a window inside one year works too; nonsense is off', () => {
  const advent = { from: '12-01', to: '12-26' };
  assert.equal(inKerstWindow(day(2026, 12, 1), advent), true);
  assert.equal(inKerstWindow(day(2026, 12, 27), advent), false);
  assert.equal(inKerstWindow(day(2027, 1, 2), advent), false);
  assert.equal(inKerstWindow(new Date('nope')), false);
  assert.equal(inKerstWindow('2026-12-20'), false, 'only a Date');
  assert.equal(inKerstWindow(day(2026, 12, 20), { from: '12/13', to: '01-06' }), false, 'a malformed date: off');
  assert.match(read('web/js/kerst.js'), /export const KERST_WINDOW = Object\.freeze\(\{ from: '\d\d-\d\d', to: '\d\d-\d\d' \}\);/, 'one line to change');
});

test("the flag: live on Mark's \"Verder mag kerst live\" (13 Dec 2026), or false after a kill; the switch and the layer need it and the window", () => {
  assert.ok(RELEASE.kerst === true || RELEASE.kerst === false, "kerst: true, or false after a kill; never back to 'test'");
  assert.equal(released('kerst'), RELEASE.kerst === true, 'for players exactly as release.js says');
  assert.equal(resolveFlags(RELEASE, false).kerst, RELEASE.kerst, 'where players are (bazibo.nl, the apps) as release.js says');
  assert.equal(resolveFlags(RELEASE, true).kerst, RELEASE.kerst, 'the test build the same');
  // the 'test' stage still resolves as every 'test' flag does: off for players, on in a test build
  assert.equal(resolveFlags({ ...RELEASE, kerst: TEST }, false).kerst, false);
  assert.equal(resolveFlags({ ...RELEASE, kerst: TEST }, true).kerst, true);
  const xmas = day(2026, 12, 20);
  assert.equal(kerstOffered({ flag: true, date: xmas }), true);
  assert.equal(kerstOffered({ flag: false, date: xmas }), false, 'the flag off: no switch in Settings');
  assert.equal(kerstOffered({ flag: 'test', date: xmas }), false, "an unresolved 'test' is off (fail closed)");
  assert.equal(kerstOffered({ flag: true, date: day(2027, 2, 1) }), false, 'outside the window: no switch either');
  assert.equal(kerstOn({ flag: true, date: xmas, choice: true }), true);
  assert.equal(kerstOn({ flag: true, date: xmas }), true, 'nothing chosen: on');
  assert.equal(kerstOn({ flag: true, date: xmas, choice: false }), false, 'a parent switched it off');
  assert.equal(kerstOn({ flag: false, date: xmas, choice: true }), false);
  assert.equal(kerstOn({ flag: true, date: day(2027, 1, 7), choice: true }), false);
});

test('reduced motion: no falling snow at all; a small device gets fewer flakes, a wide screen a few more', () => {
  assert.equal(flakeCount({ reduced: true }), 0);
  assert.equal(flakeCount({ reduced: true, memory: 8, cores: 8, width: 1920 }), 0);
  assert.equal(flakeCount({}), FLAKES.normal);
  assert.equal(flakeCount({ memory: 2, cores: 8 }), FLAKES.low, 'a Moto G4: 2 GB');
  assert.equal(flakeCount({ memory: 4, cores: 2 }), FLAKES.low);
  assert.equal(flakeCount({ memory: undefined, cores: undefined, width: 390 }), FLAKES.normal, 'an older WebView says nothing');
  assert.equal(flakeCount({ memory: 8, cores: 8, width: 1280 }), FLAKES.wide);
  assert.ok(FLAKES.low < FLAKES.normal && FLAKES.normal < FLAKES.wide && FLAKES.wide <= 30, 'light snow');
  // the CSS stops it too, whatever the count (a device that turns reduced motion on while the app is open)
  assert.match(read('web/css/style.css'), /@media \(prefers-reduced-motion: reduce\) \{\s*#kerst-snow \{ display: none; \}/);
});

test('the flakes: seeded (the same every start), spread across, slow, a crystal in four', () => {
  const a = flakes(18);
  assert.deepEqual(a, flakes(18), 'seeded');
  assert.equal(a.length, 18);
  for (const f of a) {
    assert.ok(f.x >= 0 && f.x <= 100, `x ${f.x}`);
    assert.ok(f.dur >= 11 && f.dur <= 19, `a calm fall: ${f.dur} s`);
    assert.ok(f.delay <= 0 && -f.delay <= f.dur, 'already falling at the start');
    assert.ok(f.size >= 4 && f.size <= 18);
  }
  assert.equal(a.filter((f) => f.crystal).length, 4);
  const r = seeded(7);
  const v = [r(), r(), r()];
  assert.ok(v.every((x) => x >= 0 && x < 1) && new Set(v).size === 3);
});

test('snow only on the home screen, Settings, Over Bazibo and the games\' menus: never on a play screen', () => {
  const ids = [...read('web/index.html').matchAll(/<section id="screen-([\w-]+)"/g)].map((m) => m[1]);
  assert.ok(ids.length > 60);
  const snowy = ids.filter(snowScreen);
  for (const id of ['home', 'settings', 'about', 'levels', 'memory-menu', 'vier-menu', 'kleuren-list', 'tekenen-list', 'dogudoku-levels', 'picturedoku-levels', 'piano-songs', 'drums-list']) assert.ok(snowy.includes(id), id);
  // every screen built as a menu has snow, but Kleurplaten's Van een foto (the camera); every screen with snow is a menu,
  // the home screen, Settings, Over Bazibo or Bubbels' levels
  const html = read('web/index.html');
  for (const part of html.split(/(?=<section id="screen-)/).slice(1)) {
    const id = /^<section id="screen-([\w-]+)"/.exec(part)[1];
    const menu = /class="[^"]*\bmenu\b/.test(part.split('</section>')[0]);
    if (menu && id !== 'kleuren-foto') assert.ok(snowScreen(id), `${id} is a menu without snow`);
    if (snowScreen(id) && !menu) assert.ok(['home', 'settings', 'about', 'levels'].includes(id), `${id} has snow but is no menu`);
  }
  // the play screens never
  for (const id of ['game', 'memory', 'vier', 'tuintje', 'kleuren', 'tekenen', 'transfer', 'kleuren-foto', 'gevoelens-vandaag', 'vier-coop']) assert.equal(snowScreen(id), false, id);
  assert.equal(snowScreen(undefined), false);
});

test('a parent\'s switch: kept in the save on this device (settings.kerst), never transferred, merged after a failed read', async () => {
  let v = null;
  const b = { name: 'mem', get: async () => v, set: async (_, text) => void (v = text) };
  await store.init({ backend: b, legacyStorage: null });
  assert.equal(store.loadKerst(), true, 'nothing stored: on');
  store.saveKerst(false);
  await store.flushed();
  assert.equal(JSON.parse(v).settings.kerst, false);
  await store.init({ backend: b, legacyStorage: null });
  assert.equal(store.loadKerst(), false, 'kept after a start');
  store.saveKerst('nee'); // never stored
  await store.flushed();
  assert.equal(JSON.parse(v).settings.kerst, false);
  store.saveSettings({ muted: true, lang: 'en' });
  await store.flushed();
  assert.equal(JSON.parse(v).settings.kerst, false, 'the sound and the language do not touch it');
  store.saveKerst(true);
  await store.flushed();
  assert.equal(store.loadKerst(), true);
  assert.equal(cleanKerst(undefined), true);
  assert.equal(cleanKerst(false), false);
  assert.equal(cleanKerst('off'), true, 'only an explicit false is off');
  const stored = { version: 1, games: {}, settings: { muted: true, lang: 'en' }, purchase: { owned: false } };
  assert.equal(store.mergeSaves(stored, { games: {}, settings: { kerst: false }, purchase: { owned: false } }, false).settings.kerst, false);
  assert.equal('kerst' in store.mergeSaves(stored, { games: {}, settings: {}, purchase: { owned: false } }, false).settings, false);
  assert.equal('kerst' in sanitizePayload({ v: 1, games: {}, settings: { muted: true, lang: 'nl', kerst: false } }).settings, false);
});

test('Settings › Kerstsfeer: Aan / Uit in Dutch, English and German, hidden until main.js shows it, with Taal and Geluid as tiles', () => {
  const html = read('web/index.html');
  assert.match(html, /<div id="setting-kerst" class="setting" hidden>/);
  assert.match(html, /data-kerst="on" data-i18n="settings\.on"/);
  assert.match(html, /data-kerst="off" data-i18n="settings\.off"/);
  const all = allStrings();
  for (const lang of ['nl', 'en', 'de']) for (const k of ['settings.kerst', 'settings.kerstText']) assert.ok(all[lang][k], `${lang} ${k}`);
  assert.equal(all.nl['settings.kerst'], 'Kerstsfeer');
  assert.match(read('web/js/settings-tiles.js'), /\$\('#setting-kerst'\)/);
});

test('nothing loads outside the window: main.js only imports the layer dynamically, after kerstOn()', () => {
  const main = read('web/js/main.js');
  assert.doesNotMatch(main, /^import[^;]*kerst-layer/m, 'never a static import');
  assert.equal((main.match(/import\('\.\/kerst-layer\.js'\)/g) || []).length, 1);
  const i = main.indexOf("import('./kerst-layer.js')");
  const before = main.slice(main.lastIndexOf('function renderKerst()', i), i);
  assert.match(before, /if \(!on\) \{[\s\S]*return;/, 'only when on');
  // no network: the layer has no fetch, no address, no picture to load
  const layer = (read('web/js/kerst-layer.js') + read('web/js/kerst.js')).replace(/^\s*\/\/.*$/gm, ''); // the code, not its comments
  assert.doesNotMatch(layer, /fetch\(|XMLHttpRequest|https?:\/\/|sendBeacon|localStorage|new Image|\.png|\.jpg|url\(/);
  // the date only from ?test's hook, never from the address
  assert.match(main, /TESTING && typeof window\.__baziboKerstDate === 'string'/);
  // the service worker caches both
  const sw = read('web/sw.js');
  assert.ok(sw.includes("'js/kerst.js'") && sw.includes("'js/kerst-layer.js'"));
});

test('the art: our own drawings, no ids, url(#), <use>, styles or text; the layer never takes a tap', () => {
  for (const svg of [CRYSTAL, LOGO_CAP, garlandSwag(0), garlandSwag(7)]) {
    assert.doesNotMatch(svg, /\sid=|url\(|<use|style=|<text/);
    assert.match(svg, /aria-hidden="true"/);
  }
  const css = read('web/css/style.css');
  const block = css.slice(css.indexOf('/* ---------- Kerstsfeer'));
  for (const sel of ['#kerst-snow {', '.kerst-garland {', '.kerst-cap-box {', '.kerst .tile-group::before {']) {
    const rule = block.slice(block.indexOf(sel), block.indexOf('}', block.indexOf(sel)));
    assert.match(rule, /pointer-events: none/, sel);
  }
  // the snow sits under every card
  assert.match(block, /#kerst-snow \{[^}]*z-index: 5;/);
  assert.match(css, /\.overlay \{[^}]*z-index: 10;/);
  // the fall is a transform only, so no animation frames are asked for (the calm home screen, smoke home_calm)
  assert.match(block, /@keyframes kerst-fall \{ from \{ transform: [^}]+\} to \{ transform: [^}]+\} \}/);
  assert.doesNotMatch(read('web/js/kerst-layer.js'), /requestAnimationFrame|setInterval/);
});

test('Mijn tuintje: snow only with Kerstsfeer, the garden exactly as before without it', () => {
  for (const night of [false, true]) {
    const plain = sceneSvg(night);
    assert.equal(sceneSvg(night, false), plain);
    const snowy = sceneSvg(night, true);
    assert.notEqual(snowy, plain);
    assert.equal(snowy.replace(/<path d="M0 1(18|28)Q[^"]*" fill="none" stroke="#ffffff"[^>]*\/>|<path d="M\d+ 108\.2H\d+" stroke="#ffffff"[^>]*\/>|<circle[^>]*fill="#ffffff"\/>|<ellipse[^>]*fill="#ffffff"[^>]*\/>/g, ''), plain, 'the same garden, with only white snow added');
    // the hills' snow under the lawn (so the lawn covers where a hill dips behind it), the rest on top
    assert.ok(snowy.indexOf('stroke="#ffffff" stroke-width="5"') < snowy.indexOf('<rect y="120"'));
    assert.ok(snowy.indexOf('<ellipse') > snowy.indexOf('<rect y="120"'));
    assert.doesNotMatch(snowy, /\sid=|url\(|style=|<text/);
  }
});
