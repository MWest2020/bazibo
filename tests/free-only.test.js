// The free-only app (the iOS app while its App Store purchase is off, web/js/free-only.js): the free
// part is the whole app, so nothing it shows or says points at a full version it cannot sell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { allStrings } from '../web/js/i18n.js';
import { freeOnlyStrings, isFreeOnly } from '../web/js/free-only.js';
import { GAMES } from '../web/js/games.js';

// every game's strings, as the app loads them
for (const g of GAMES) await import(`../web/games/${g.id}/strings.js`).catch(() => {});

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the end of a free part says nothing about a full version, and its button picks another', () => {
  const tables = allStrings();
  const over = freeOnlyStrings(tables);
  for (const lang of Object.keys(tables)) {
    const o = over[lang];
    // each "last free" line is emptied, each "more" button picks another
    const lastFree = Object.keys(tables[lang]).filter((k) => /\.(lastFree|allFree)$/.test(k));
    assert.ok(lastFree.length >= 18, `${lang}: ${lastFree.length} last-free lines`);
    for (const k of lastFree) assert.equal(o[k], '', `${lang} ${k}`);
    const more = Object.keys(o).filter((k) => o[k] !== '');
    assert.ok(more.length >= 20, `${lang}: ${more.length} more buttons`);
    for (const k of more) assert.equal(o[k], tables[lang]['freeOnly.pickAnother'], `${lang} ${k}`);
    assert.ok(!('settings.more' in o), 'the settings block is hidden, not renamed');
    // nothing it says mentions the full version or buying
    for (const [k, v] of Object.entries(o)) assert.doesNotMatch(v, /volledig|full version|kopen|buy|gratis|free/i, `${lang} ${k}`);
  }
});

test('every "more" button at the end of a free part has a key the free-only mode renames', () => {
  // a new game's button named otherwise would still lead to the (silent) offer: catch it here
  const over = freeOnlyStrings(allStrings()).nl;
  let seen = 0;
  for (const g of GAMES) {
    let src = '';
    try { src = read(`web/games/${g.id}/${g.id}.js`); } catch { continue; }
    for (const m of src.matchAll(/buttons\.push\(\[t\('([a-zA-Z.]+)'\)[^\n]*offer/g)) {
      assert.ok(m[1] in over, `${g.id}: the button ${m[1]} leads to the offer but keeps its name in the free-only app`);
      seen++;
    }
  }
  assert.ok(seen >= 20, `${seen} "more" buttons found`);
});

test('the shell enters free-only for an app that sells nothing, and the CSS hides every lock', () => {
  const main = read('web/js/main.js');
  assert.match(main, /if \(isNativeApp\(\) && !storePurchaseAllowed\(window\)\) enterFreeOnly\(\);/);
  // the offer does nothing there: a "more" button lands on the menu
  assert.match(main, /if \(!unlock\.available && isNativeApp\(\)\) \{[^}]*hideOverlay\(\);\s*return;/);
  const css = read('web/css/style.css');
  for (const sel of ['.free-only .full-fold', '.free-only .locked', '.free-only [data-sales]', '.free-only .kleur-badge.lock', '.free-only #btn-random-jump']) {
    assert.ok(css.includes(sel), `style.css hides ${sel}`);
  }
  // Mark's line about the price on the About page is a sales line
  assert.match(read('web/index.html'), /data-i18n="about\.money" data-sales/);
  assert.equal(isFreeOnly({ documentElement: { classList: { contains: (c) => c === 'free-only' } } }), true);
  assert.equal(isFreeOnly(undefined), false);
});
