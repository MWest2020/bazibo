// The large-screen tier (docs/reference/large-screens.md): web/css/groot.css is exactly what
// tools/gen-groot-css.mjs writes from style.css and the games' sheets, it applies only behind
// html.groot-scherm (set by web/js/groot.js on a large screen while the flag is on), and it keeps the
// cascade of the sheets it scales.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, generateFrom, scale, scope, family, parse, TIERS, LARGE_QUERY as GEN_QUERY } from '../tools/gen-groot-css.mjs';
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

test('every rule of groot.css sits behind html.groot-scherm, and no px is left unscaled', () => {
  const css = read('web/css/groot.css');
  for (const r of parse(css)) {
    for (const sel of r.selector.split(/,(?![^(]*\))/)) {
      assert.match(sel.trim(), /^(:root|html)[^ ]*:where\(\.groot-scherm\)|^:where\(html\.groot-scherm\) /, `not scoped: ${sel}`);
    }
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

test('the sheet is last in index.html, print until groot.js gives it the large-screen media; the flag is in release.js', () => {
  const html = read('web/index.html');
  const links = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)].map((m) => m[0]);
  assert.match(links.at(-1), /id="groot-styles"[^>]*href="css\/groot\.css"[^>]*media="print"/);
  assert.doesNotMatch(links.at(-1), /data-app-styles/, 'the large sheet is not one of the sheets main.js makes the page\'s on every screen');
  assert.ok(Object.prototype.hasOwnProperty.call(RELEASE, 'groot-scherm'));
  assert.match(read('web/sw.js'), /'css\/groot\.css'/);
});

function fakePage(matches) {
  const classes = new Set();
  const link = { media: 'print' };
  const listeners = [];
  const mq = { matches, addEventListener: (_, f) => listeners.push(f) };
  return {
    doc: { getElementById: (id) => (id === 'groot-styles' ? link : null), documentElement: { classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)), contains: (c) => classes.has(c) } } },
    win: { matchMedia: (q) => (assert.equal(q, LARGE_QUERY), mq) },
    link, classes, mq, fire: () => listeners.forEach((f) => f()),
  };
}

test('groot.js: off, nothing changes; on, the class follows the screen', () => {
  const off = fakePage(true);
  assert.equal(useLargeScreens(false, off.doc, off.win), false);
  assert.equal(off.link.media, 'print');
  assert.equal(off.classes.size, 0);
  const small = fakePage(false);
  useLargeScreens(true, small.doc, small.win);
  assert.equal(small.classes.has('groot-scherm'), false, 'a phone or tablet never gets the class');
  const big = fakePage(true);
  assert.equal(useLargeScreens(true, big.doc, big.win), true);
  assert.equal(big.link.media, LARGE_QUERY);
  assert.equal(big.classes.has('groot-scherm'), true);
  big.mq.matches = false;
  big.fire();
  assert.equal(big.classes.has('groot-scherm'), false, 'a window made smaller drops the tier');
  assert.equal(uiScale({ documentElement: { classList: { contains: () => false } } }, big.win), 1);
  const on = { documentElement: { classList: { contains: () => true } } };
  const screen = (w, h) => ({ matchMedia: (q) => ({ matches: q.split(', ').some((c) => { const [, mw, mh] = c.match(/min-width: (\d+)px\) and \(min-height: (\d+)px/); return w >= +mw && h >= +mh; }) }) });
  assert.equal(uiScale(on, screen(1920, 1080)), 1.5);
  assert.equal(uiScale(on, screen(1080, 1920)), 1.5);
  assert.equal(uiScale(on, screen(2560, 1440)), 2);
  assert.equal(uiScale(on, screen(3840, 2160)), 3);
  assert.equal(uiScale(on, screen(1280, 800)), 1);
});
