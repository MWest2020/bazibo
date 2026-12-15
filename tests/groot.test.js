// The large-screen tier (docs/reference/large-screens.md): web/css/groot.css is exactly what
// tools/gen-groot-css.mjs writes from style.css and the games' sheets, it applies only behind
// html.groot-scherm (set by web/js/groot.js on a large screen while the flag is on), and it keeps the
// cascade of the sheets it scales.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, generateFrom, userUnits, scale, scope, family, parse, TIERS, LARGE_QUERY as GEN_QUERY } from '../tools/gen-groot-css.mjs';
import { LARGE_QUERY, useLargeScreens, uiScale } from '../web/js/groot.js';
import { RELEASE } from '../web/js/release.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('web/css/groot.css is what tools/gen-groot-css.mjs writes (npm run groot)', () => {
  assert.equal(read('web/css/groot.css'), generate().css, 'web/css/groot.css is stale: run `npm run groot` and `npm run stamp`');
});

test('the page and the generator agree on the smallest large screen; the tiers grow', () => {
  assert.equal(LARGE_QUERY, GEN_QUERY);
  assert.equal(TIERS[0].query, LARGE_QUERY);
  for (let i = 1; i < TIERS.length; i++) assert.ok(TIERS[i].ui > TIERS[i - 1].ui);
  // a phone or tablet never matches: the smallest landscape tier needs 1600 px wide, the portrait one 1600 px high
  for (const [w, h] of [[320, 568], [390, 844], [430, 932], [844, 390], [768, 1024], [1024, 768], [820, 1180], [1024, 1366], [1366, 1024], [1280, 800], [1440, 900]]) {
    const land = w >= 1600 && h >= 880;
    const port = w >= 1000 && h >= 1600;
    assert.equal(land || port, false, `${w}x${h} would be a large screen`);
  }
});

test('every rule of groot.css sits behind html.groot-scherm, and no px is left unscaled (but a drawing\'s own units)', () => {
  const css = read('web/css/groot.css');
  for (const r of parse(css)) {
    for (const sel of r.selector.split(/,(?![^(]*\))/)) {
      assert.match(sel.trim(), /^(:root|html)[^ ]*:where\(\.groot-scherm\)|^:where\(html\.groot-scherm\) /, `not scoped: ${sel}`);
    }
    if (r.selector.split(/,(?![^(]*\))/).every((sel) => userUnits(sel.replace(':where(html.groot-scherm) ', '')))) continue;
    for (const [p, v] of r.decls) {
      const bare = v.replace(/calc\(-?\d*\.?\d+px \* var\(--bz-ui\)\)/g, '').replace(/url\([^)]*\)/g, '');
      assert.doesNotMatch(bare, /[1-9]\d*(\.\d+)?px|\.\d+px/, `${r.selector} { ${p}: ${v} }: an unscaled px`);
    }
  }
});

test('scope keeps the specificity (:where) and handles html and :root', () => {
  assert.equal(scope('.a .b'), ':where(html.groot-scherm) .a .b');
  assert.equal(scope('html, body'), 'html:where(.groot-scherm), :where(html.groot-scherm) body');
  assert.equal(scope(':root'), ':root:where(.groot-scherm)');
  assert.equal(scope('html:lang(de) .bar > h2'), 'html:lang(de):where(.groot-scherm) .bar > h2');
  assert.equal(scope('.x:is(.a, .b) > i'), ':where(html.groot-scherm) .x:is(.a, .b) > i');
});

test('scale: every px but 0, nothing in url(), rem and % untouched', () => {
  assert.equal(scale('0 6px 0 var(--x)'), '0 calc(6px * var(--bz-ui)) 0 var(--x)');
  assert.equal(scale('clamp(46px, 14vw, 74px)'), 'clamp(calc(46px * var(--bz-ui)), 14vw, calc(74px * var(--bz-ui)))');
  assert.equal(scale('url(a-12px.svg) 1.5rem 50%'), 'url(a-12px.svg) 1.5rem 50%');
  assert.equal(scale('-3.5px'), 'calc(-3.5px * var(--bz-ui))');
  assert.equal(scale('0px'), '0px');
});

test('a shorthand and its longhands are one family, so their order is kept', () => {
  assert.equal(family('padding-left'), family('padding'));
  assert.equal(family('margin-inline'), family('margin'));
  assert.equal(family('border-top-left-radius'), family('border-radius'));
  assert.equal(family('left'), family('inset'));
  assert.equal(family('row-gap'), family('gap'));
  assert.equal(family('font-size'), family('font'));
  assert.equal(family('flex-basis'), family('flex'));
  assert.notEqual(family('min-width'), family('width'));
});

test('the cascade between rules is kept: a later rule without px still wins over an earlier one with px', () => {
  const { css } = generateFrom([{ name: 'a.css', css: '.a { width: 10px; color: red; } .b { width: 50%; } .c { color: blue; }' }, { name: 'b.css', css: '@media (min-width: 720px) { .d { padding-left: 0; } } .e { padding: 4px; }' }]);
  const body = css.split('\n').filter((l) => !l.startsWith('/*') && !l.includes('--bz-ui:') && !l.includes('font-size: calc(100%'));
  assert.deepEqual(body.filter(Boolean), [
    ':where(html.groot-scherm) .a { width: calc(10px * var(--bz-ui)); }',
    ':where(html.groot-scherm) .b { width: 50%; }',
    '@media (min-width: 720px) { :where(html.groot-scherm) .d { padding-left: 0; } }',
    ':where(html.groot-scherm) .e { padding: calc(4px * var(--bz-ui)); }',
  ]);
});

test('the sheet is not in index.html (groot.js adds it on a large screen only); the flag is in release.js; the worker has it for offline', () => {
  assert.doesNotMatch(read('web/index.html'), /groot\.css/, 'a phone must never load the large sheet');
  assert.ok(Object.prototype.hasOwnProperty.call(RELEASE, 'groot-scherm'));
  assert.match(read('web/sw.js'), /'css\/groot\.css'/);
  for (const t of TIERS) for (const part of t.query.split(', ')) assert.match(part, /and \(any-pointer: coarse\)$/, 'only touch screens get the tier');
});

function fakePage(matches, tiers = []) {
  const classes = new Set();
  const added = [];
  const listeners = [];
  const mq = { matches, addEventListener: (_, f) => listeners.push(f) };
  const last = { after: (el) => added.push(el) };
  return {
    doc: {
      createElement: () => ({}),
      querySelectorAll: () => [{}, last],
      head: { append: (el) => added.push(el) },
      documentElement: { classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)), contains: (c) => classes.has(c) } },
    },
    win: { matchMedia: (q) => (q === LARGE_QUERY ? mq : { matches: tiers.includes(q) }) },
    added, classes, mq, fire: () => listeners.forEach((f) => f()),
  };
}

test('groot.js: off, nothing changes; on, the class follows the screen and the sheet comes once, after the games\' sheets', () => {
  const off = fakePage(true);
  assert.equal(useLargeScreens(false, off.doc, off.win), false);
  assert.equal(off.added.length, 0);
  assert.equal(off.classes.size, 0);
  assert.equal(uiScale(off.win), 1, 'flag off: never larger');
  const small = fakePage(false);
  useLargeScreens(true, small.doc, small.win);
  assert.equal(small.classes.has('groot-scherm'), false, 'a phone or tablet never gets the class');
  assert.equal(small.added.length, 0, 'nor the sheet');
  assert.equal(uiScale(small.win), 1);
  const big = fakePage(true, [TIERS[0].query]);
  assert.equal(useLargeScreens(true, big.doc, big.win), true);
  assert.equal(big.added.length, 1);
  assert.equal(big.added[0].href, 'css/groot.css');
  assert.equal(big.added[0].media, LARGE_QUERY);
  assert.equal(big.classes.has('groot-scherm'), true);
  assert.equal(uiScale(big.win), 1.5);
  big.mq.matches = false;
  big.fire();
  assert.equal(big.classes.has('groot-scherm'), false, 'a window made smaller drops the tier');
  big.mq.matches = true;
  big.fire();
  assert.equal(big.added.length, 1, 'the sheet is added once');
  const k4 = fakePage(true, TIERS.map((t) => t.query));
  useLargeScreens(true, k4.doc, k4.win);
  assert.equal(uiScale(k4.win), 3);
});

test('a part of a drawing keeps its own units (the SVG already grows with its box): every class the games put on an SVG element is listed', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { sheets, USER_UNITS, SCALED_ON_PURPOSE, userUnits } = await import('../tools/gen-groot-css.mjs');
  const web = new URL('../web/', import.meta.url).pathname;
  const svgClasses = new Set();
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.js')) {
        for (const m of readFileSync(p, 'utf8').matchAll(/<(g|path|circle|ellipse|rect|line|polyline|polygon|text|tspan|use)\b[^>]*?class="([^"$]*)/g)) {
          for (const c of m[2].split(/\s+/).filter(Boolean)) svgClasses.add(c);
        }
      }
    }
  };
  walk(web);
  const missed = new Set();
  for (const f of sheets()) {
    for (const r of parse(readFileSync(f, 'utf8'))) {
      if (!r.decls.some(([, v]) => /\d(\.\d+)?px\b/.test(v))) continue;
      for (const sel of r.selector.split(/,(?![^(]*\))/)) {
        if (userUnits(sel)) continue;
        const subject = sel.trim().split(/\s*[\s>+~]\s*/).pop();
        // the subject's own class (its first; a second like .hint or .right is a state shared with HTML)
        const own = subject.match(/^[\w-]*\.([\w-]+)/);
        if (own && svgClasses.has(own[1]) && !SCALED_ON_PURPOSE.includes(own[1])) missed.add(`${own[1]} (${sel.trim()})`);
      }
    }
  }
  assert.deepEqual([...missed], [], 'add each class to USER_UNITS (its px are SVG units) or SCALED_ON_PURPOSE (CSS px) in tools/gen-groot-css.mjs');
  assert.ok(USER_UNITS.includes('dn-arm-l') && userUnits('.bz-cameo .dn-arm-l') && userUnits('.letters-trace text') && !userUnits('.ov-art .bz-cameo'));
  const css = read('web/css/groot.css');
  assert.match(css, /\.bz-cameo \.dn-arm-l \{ transform-origin: 20px 56px;/);
  assert.match(css, /\.letters-trace text \{ font: 900 70px\/1 var\(--font\); \}/);
});

// 'groot-breed' (#310; Mark, 14 Dec 2026: "Ook zie ik soms dat er teveel ruimte aan weerszijden zit")
test("groot-breed: the class only with groot-scherm and the flag; larger only in landscape; the sheet says so too", () => {
  for (const t of TIERS) {
    assert.equal(`${t.query.split(', ')[0]} and (orientation: landscape)`, t.wide, 'wide is the landscape half of the tier, landscape only');
    assert.ok(t.breed > t.ui, 'breed draws larger');
    assert.ok(Math.abs(1920 * (t.ui / 1.5) / t.breed - 1097) < 3, 'about 1100 px across in every tier');
  }
  const off = fakePage(true, [TIERS[0].query, TIERS[0].wide]);
  useLargeScreens(true, off.doc, off.win, false);
  assert.equal(off.classes.has('groot-breed'), false, 'flag off: no class');
  assert.equal(uiScale(off.win), 1.5, 'flag off: the tier as before');
  const land = fakePage(true, [TIERS[0].query, TIERS[0].wide]);
  useLargeScreens(true, land.doc, land.win, true);
  assert.equal(land.classes.has('groot-breed'), true);
  assert.equal(uiScale(land.win), 1.75);
  const port = fakePage(true, [TIERS[0].query]);
  useLargeScreens(true, port.doc, port.win, true);
  assert.equal(port.classes.has('groot-breed'), true, 'portrait: the tiles still fill the width');
  assert.equal(uiScale(port.win), 1.5, 'portrait: not larger');
  const k4 = fakePage(true, TIERS.flatMap((t) => [t.query, t.wide]));
  useLargeScreens(true, k4.doc, k4.win, true);
  assert.equal(uiScale(k4.win), 3.5);
  const k4up = fakePage(true, TIERS.map((t) => t.query)); // a 4K panel standing up: every tier, no landscape half
  useLargeScreens(true, k4up.doc, k4up.win, true);
  assert.equal(uiScale(k4up.win), 3, 'portrait 4K keeps 3, as the sheet does (wide is landscape only)');
  for (const t of TIERS) assert.match(t.wide, /\(orientation: landscape\)$/);
  land.mq.matches = false;
  land.fire();
  assert.equal(land.classes.has('groot-breed'), false, 'a window made smaller drops it with the tier');
  const phone = fakePage(false);
  useLargeScreens(true, phone.doc, phone.win, true);
  assert.equal(phone.classes.size, 0, 'a phone never gets either class');
  useLargeScreens(false, phone.doc, phone.win, true);
  assert.equal(phone.classes.size, 0, "'groot-scherm' off: 'groot-breed' alone does nothing");
  const css = read('web/css/groot.css');
  for (const t of TIERS) assert.ok(css.includes(`@media ${t.wide} { :root.groot-breed:where(.groot-scherm) { --bz-ui: ${t.breed}; } }`));
  const style = read('web/css/style.css');
  for (const line of style.split('\n')) if (line.includes('groot-breed') && !line.trim().startsWith('/*') && /[{,]/.test(line)) assert.match(line.trim(), /^(html\.groot-breed |@media|\/\*|[^{]*\*\/)/, `a groot-breed rule not behind html.groot-breed: ${line}`);
});
