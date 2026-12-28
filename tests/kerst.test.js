// Kerstsfeer (web/js/kerst.js, web/js/kerst-layer.js, release flag 'kerst'; Mark's mail of 13 Dec 2026): the date
// window, the flag, reduced motion, the parents' switch in Settings and how it is kept, which screens get snow,
// and that nothing of it loads outside its weeks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KERST_WINDOW, inKerstWindow, cleanKerst, kerstOffered, kerstOn, snowScreen, flakeCount, FLAKES, flakes, seeded, REST_MS, restAfterIdle } from '../web/js/kerst.js';
import { CRYSTAL, LOGO_CAP, TREE, garlandSvg } from '../web/js/kerst-layer.js';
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
    assert.ok(f.crystal ? f.size >= 15 && f.size <= 22 : f.size >= 6 && f.size <= 11, `a clear flake: ${f.size} px`);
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
  for (const svg of [CRYSTAL, LOGO_CAP, TREE, garlandSvg().svg, garlandSvg({ w: 1280, tail: 140, avoid: { x0: 1204, y0: 12, x1: 1264, y1: 72 } }).svg]) {
    assert.doesNotMatch(svg, /\sid=|url\(|<use|style=|<text/);
    assert.match(svg, /aria-hidden="true"/);
  }
  const css = read('web/css/style.css');
  const block = css.slice(css.indexOf('/* ---------- Kerstsfeer'));
  for (const sel of ['#kerst-snow {', '.kerst-garland {', '#kerst-floor {', '#kerst-tree {', '.kerst-cap-box {', 'html.kerst .tile-group::before {']) {
    const at = block.indexOf(`\n${sel}`); // the rule itself, at the start of a line
    const rule = block.slice(at, block.indexOf('}', at));
    assert.ok(at > 0, sel);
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

// Mark's wishes of 13 Dec 2026 20:22 (mail 1a270db696ccf34c): "Sneeuw mag iets duidelijker en kan het blijven liggen
// zolang het scherm open is? Slinger mogen iets lager aan de zijkanten. En een kerstboom op de achtergrond."
const boxes = (svg) => {
  const out = [];
  for (const m of svg.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.]+)"/g)) {
    const [x, y, r] = m.slice(1).map(Number);
    out.push([x - r, y - r, x + r, y + r]);
  }
  for (const m of svg.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)"/g)) {
    const [x, y, w, h] = m.slice(1).map(Number);
    out.push([x, y, x + w, y + h]);
  }
  return out;
};

test('the garland hangs lower toward the sides, a tail down each, and never touches the settings button', () => {
  for (const w of [320, 390, 820, 1280]) {
    const free = garlandSvg({ w, tail: 110 });
    const ropeAt = (lo, hi) => boxes(free.svg).filter((b) => b[2] - b[0] > 9 && b[2] - b[0] < 9.4 && (b[0] + b[2]) / 2 >= lo && (b[0] + b[2]) / 2 <= hi);
    const topOf = (bs) => Math.min(...bs.map((b) => b[1]));
    const middle = ropeAt(w / 2 - 30, w / 2 + 30);
    const left = ropeAt(0, 30);
    const right = ropeAt(w - 30, w);
    assert.ok(middle.length && left.length && right.length, `${w}: rope across the top and down both sides`);
    assert.ok(Math.max(...left.map((b) => b[3])) > topOf(middle) + 100, `${w}: the left tail hangs well below the middle`);
    assert.ok(Math.max(...right.map((b) => b[3])) > topOf(middle) + 100, `${w}: the right tail too`);
    // the swags' anchors: lower at the edges than in the middle
    const nearTop = (lo, hi) => topOf(ropeAt(lo, hi));
    assert.ok(nearTop(w * 0.12, w * 0.2) > nearTop(w * 0.45, w * 0.55), `${w}: lower toward the left`);
    assert.ok(nearTop(w * 0.8, w * 0.88) > nearTop(w * 0.45, w * 0.55), `${w}: lower toward the right`);
    assert.ok(free.height >= 110 && free.width === w);
    // the settings button where .home-top puts it (16 px in from the right, 12 down, 60 square): nothing of the garland on it
    const btn = { x0: w - 76, y0: 12, x1: w - 16, y1: 72 };
    const d = garlandSvg({ w, tail: 110, avoid: btn });
    const on = boxes(d.svg).filter((b) => b[0] < btn.x1 && b[2] > btn.x0 && b[1] < btn.y1 && b[3] > btn.y0);
    assert.deepEqual(on, [], `${w}: the garland touches the button`);
    assert.ok(boxes(d.svg).length > boxes(free.svg).length * 0.7, `${w}: most of the garland stays`);
    // the right tail still hangs, starting (with its bow) just under the button, as far as the left one
    const rightTail = boxes(d.svg).filter((b) => b[2] - b[0] > 9 && b[2] - b[0] < 9.4 && (b[0] + b[2]) / 2 >= w - 20 && b[1] > btn.y1);
    assert.ok(rightTail.length >= 20, `${w}: the right tail under the button has ${rightTail.length} tufts`);
    assert.ok(Math.max(...rightTail.map((b) => b[3])) - Math.min(...rightTail.map((b) => b[1])) >= 100, `${w}: the right tail hangs its full length`);
    assert.equal((d.svg.match(/fill="#d8434e"/g) || []).length, 2, `${w}: a bow on each side`);
  }
  // a landscape phone (short tails) keeps both tails too; two buttons are two boxes, not one long one
  const land = garlandSvg({ w: 844, tail: 55, avoid: [{ x0: 768, y0: 12, x1: 828, y1: 72 }] });
  assert.ok(boxes(land.svg).some((b) => b[0] > 820 && b[1] > 72), 'the right tail on a landscape phone');
  const two = garlandSvg({ w: 390, tail: 110, avoid: [{ x0: 16, y0: 12, x1: 76, y1: 72 }, { x0: 314, y0: 12, x1: 374, y1: 72 }] });
  assert.ok(boxes(two.svg).some((b) => b[1] < 30 && (b[0] + b[2]) / 2 > 150 && (b[0] + b[2]) / 2 < 240), 'the middle stays between two buttons');
});

test('the snow settles along the bottom edge while the home screen is open: a transform only, to a cap, never over the home screen', () => {
  const css = read('web/css/style.css');
  const block = css.slice(css.indexOf('/* ---------- Kerstsfeer'));
  const rule = (sel) => block.slice(block.indexOf(`\n${sel}`), block.indexOf('}', block.indexOf(`\n${sel}`)));
  const floor = rule('#kerst-floor {');
  assert.match(floor, /position: fixed;/);
  assert.match(floor, /bottom: 0;/);
  assert.match(floor, /height: calc\(18px \+ env\(safe-area-inset-bottom\)\);/, 'the cap: 18 px');
  assert.match(floor, /animation: kerst-settle \d+s linear both;/);
  const z = Number(/z-index: (\d+);/.exec(floor)[1]);
  assert.ok(z < 10, 'under every card');
  // the home screen is clipped where the bank starts (also above a phone's safe area), so no tile or button is ever
  // seen under it; clipped, never made shorter (it must keep filling the window: the WebView's page scroller)
  const home = rule('html.kerst #screen-home {');
  assert.match(home, /clip-path: inset\(0 0 calc\(18px \+ env\(safe-area-inset-bottom\)\) 0\);/);
  // the end of the page and a control scrolled into view stop above the bank
  assert.match(home, /(?<![-\w])padding-bottom: calc\(18px \+ env\(safe-area-inset-bottom\)\);/);
  assert.match(home, /scroll-padding-bottom: calc\(18px \+ env\(safe-area-inset-bottom\)\);/);
  assert.doesNotMatch(block, /#screen-home \{[^}]*(?<![-\w])(bottom|height|inset|top)\s*:/);
  // the growth is a transform only (the compositor; nothing asks for frames) and ends at the cap
  assert.match(block, /@keyframes kerst-settle \{ from \{ transform: scaleY\(0\.\d+\); \} to \{ transform: none; \} \}/);
  // the sections' snow stays still (a growing ridge costs the main thread on a Moto G4: measured, 14 Dec 2026)
  assert.doesNotMatch(rule('html.kerst .tile-group::before {'), /animation/);
  // hidden (another screen) it stops; shown again it starts from nothing
  assert.match(block, /#kerst-floor\[hidden\] \{ display: none; \}/);
  assert.match(read('web/js/kerst-layer.js'), /floor\.hidden = name !== 'home';/);
  // paused while the page is hidden
  assert.match(block, /html\.kerst-paused #kerst-floor \{ animation-play-state: paused; \}/);
  // reduced motion: a still bank, as high as the clip, after the rules it overrides
  const rm = block.lastIndexOf('@media (prefers-reduced-motion: reduce)');
  assert.ok(rm > block.indexOf('#kerst-floor {'));
  assert.match(block.slice(rm), /#kerst-floor \{ animation: none; transform: none; \}/);
});

test('the Christmas tree: behind everything on the home screen, faint, never a tap; beside the tiles or at the foot, none on a very narrow phone', () => {
  const css = read('web/css/style.css');
  const block = css.slice(css.indexOf('/* ---------- Kerstsfeer'));
  const tree = block.slice(block.indexOf('#kerst-tree {'), block.indexOf('}', block.indexOf('#kerst-tree {')));
  assert.match(tree, /z-index: -1;/);
  assert.match(block, /html\.kerst \.home-inner \{ isolation: isolate; \}/, 'a layer of its own: the tree stays inside the home screen, over the page');
  const op = Number(/opacity: ([\d.]+);/.exec(tree)[1]);
  assert.ok(op > 0 && op <= 0.5, 'faint');
  assert.ok(Number(/:root\[data-theme="dark"\] #kerst-tree \{ opacity: ([\d.]+); \}/.exec(block)[1]) <= op, 'fainter still at night');
  assert.match(block, /#kerst-tree\[data-place="none"\] \{ display: none; \}/);
  assert.match(TREE, /aria-hidden="true"/);
  assert.match(TREE, /viewBox="0 0 120 160"/);
  const layer = read('web/js/kerst-layer.js');
  assert.match(layer, /const where = side >= 110 \* ui \? 'side' : w >= 340 \* ui \? 'foot' : 'none';/);
});

test('on a classroom display (groot.css) the clip, the bank and the sections\' snow scale together', () => {
  const css = read('web/css/style.css');
  const block = css.slice(css.indexOf('/* ---------- Kerstsfeer'), css.indexOf('/* ----------', css.indexOf('/* ---------- Kerstsfeer') + 10));
  // .kerst and .kerst-paused sit on <html> beside .groot-scherm: a bare .kerst selector never matches in groot.css
  assert.doesNotMatch(block.replace(/\/\*[\s\S]*?\*\//g, ''), /(^|[\s,}])\.kerst(-paused)?[\s.#:]/m, 'html.kerst, never a bare .kerst');
  const groot = read('web/css/groot.css');
  const rule = (sel) => (groot.split('\n').find((l) => l.startsWith(sel)) || '');
  const home = rule('html.kerst:where(.groot-scherm) #screen-home {');
  const floor = rule(':where(html.groot-scherm) #kerst-floor {');
  assert.match(home, /clip-path: inset\(0 0 calc\(calc\(18px \* var\(--bz-ui\)\) \+ env\(safe-area-inset-bottom\)\) 0\);/);
  assert.match(floor, /height: calc\(calc\(18px \* var\(--bz-ui\)\) \+ env\(safe-area-inset-bottom\)\);/, 'the bank as high as the clip, at every scale');
  assert.ok(rule('html.kerst:where(.groot-scherm) .tile-group::before {'), 'the sections\' snow scales too');
  // the layer reads the scale each time (a turn can cross a tier) and lays out again after main.js sized the sections
  const layer = read('web/js/kerst-layer.js');
  assert.match(layer, /const scale = \(\) => uiScale\(win\);/);
  assert.match(layer, /new RO\(\(\) => onResize\(\)\)/);
  assert.match(layer, /watch\?\.disconnect\(\);/);
});

// ---------- Rustige sneeuw ('kerst-rustig'; docs/reference/android-vitals.md) ----------

/** A clock of our own: later() queues, tick(ms) runs what is due. */
function fakeClock() {
  let now = 0;
  let id = 0;
  const due = new Map();
  return {
    later: (fn, ms) => (due.set(++id, { at: now + ms, fn }), id),
    cancel: (k) => due.delete(k),
    tick(ms) {
      now += ms;
      for (const [k, d] of [...due].sort((a, b) => a[1].at - b[1].at)) if (d.at <= now) (due.delete(k), d.fn());
    },
    pending: () => due.size,
  };
}

test('rustige sneeuw: rests a minute after the last touch, wakes on the next, and never twice', () => {
  assert.equal(REST_MS, 60000);
  const c = fakeClock();
  const log = [];
  const r = restAfterIdle({ onRest: () => log.push('rest'), onWake: () => log.push('wake'), later: c.later, cancel: c.cancel });
  c.tick(59999);
  assert.deepEqual(log, [], 'not before a minute');
  r.poke(); // a touch at 59.999 s starts the minute again
  c.tick(59999);
  assert.deepEqual(log, []);
  c.tick(1);
  assert.deepEqual(log, ['rest']);
  assert.equal(r.resting(), true);
  c.tick(600000);
  assert.deepEqual(log, ['rest'], 'one rest, no timer left running');
  assert.equal(c.pending(), 0);
  r.poke();
  assert.deepEqual(log, ['rest', 'wake']);
  r.poke();
  assert.deepEqual(log, ['rest', 'wake'], 'a second touch wakes nothing');
  assert.equal(c.pending(), 1, 'one timer, never more');
  c.tick(REST_MS);
  assert.deepEqual(log, ['rest', 'wake', 'rest']);
});

test('rustige sneeuw: stop() leaves no timer and ignores later touches', () => {
  const c = fakeClock();
  const log = [];
  const r = restAfterIdle({ ms: 1000, onRest: () => log.push('rest'), onWake: () => log.push('wake'), later: c.later, cancel: c.cancel });
  r.stop();
  assert.equal(c.pending(), 0);
  r.poke();
  c.tick(5000);
  assert.deepEqual(log, []);
});

test("rustige sneeuw: every platform with 'kerst-rustig', the snow off the page while it rests, all undone on unmount", () => {
  assert.ok(RELEASE['kerst-rustig'] === true || RELEASE['kerst-rustig'] === false, "live on Mark's \"Ok live.\" (28 Dec 2026): true, or false after a kill");
  const main = read('web/js/main.js');
  assert.match(main, /if \(!isOn\('kerst-rustig'\)\) return 0;/);
  assert.match(main, /if \(TESTING && typeof window\.__baziboKerstRestMs === 'number'\) return window\.__baziboKerstRestMs;/, 'the short rest only with ?test');
  assert.match(main, /if \(TESTING && typeof window\.__baziboKerstRestMs === 'number'\) return window\.__baziboKerstRestMs;\n  return REST_MS;\n\};/, 'every platform (Mark, 28 Dec 2026)');
  assert.doesNotMatch(main.slice(main.indexOf('const kerstRestMs'), main.indexOf('function renderKerst')), /getPlatform|TEST_ON/, 'no platform left out');
  assert.match(main, /m\.mountKerst\(\{[^}]*restMs: kerstRestMs\(\)/);
  const layer = read('web/js/kerst-layer.js');
  assert.match(layer, /restMs = 0 \}/, 'off unless asked');
  assert.match(layer, /const rest = restMs > 0\n/, 'also when it mounts with reduced motion: setCount() may bring flakes later');
  assert.match(layer, /if \(snowScreen\(name\)\) rest\?\.poke\(\);/, 'a new screen wakes it');
  assert.match(layer, /onRest: \(\) => root\.classList\.add\('kerst-rest'\)/);
  assert.match(layer, /onWake: \(\) => root\.classList\.remove\('kerst-rest'\)/);
  assert.match(layer, /removeEventListener\(e, poke, \{ capture: true \}\)/);
  assert.match(layer, /rest\?\.stop\(\);/);
  assert.match(layer, /root\.classList\.remove\('kerst', 'kerst-paused', 'kerst-rest'\)/);
  const css = read('web/css/style.css');
  assert.match(css, /html\.kerst-rest #kerst-snow \{[^}]*display: none;/, 'off the page: no frames drawn for it');
  assert.match(css, /html\.kerst-rest #kerst-floor \{ animation-play-state: paused; \}/);
});
