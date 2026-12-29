import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyAges } from '../web/js/ages.js';

// Leeftijden (flag 'ouders-leeftijd'): every game menu with levels per age tags them (tagAges), so fold.js applyAges can
// hide the ones outside a parent's ages; a random card or remembered level never plays a hidden one (shownOr).

const src = (id) => readFileSync(new URL(`../web/games/${id}/${id}.js`, import.meta.url), 'utf8');
const TAGGED = ['afval', 'stapeltjes', 'reis', 'trekker', 'moestuin', 'geluiden', 'wiebijwie', 'eieren', 'voeren', 'gevoelens', 'kangoeroe', 'kermis', 'keuken', 'kralen', 'kaart', 'klok', 'letters', 'doolhof', 'planeten', 'schenken', 'verf', 'verstop', 'winkel', 'woordzoeker', 'zweeds', 'blokken', 'mollen', 'groei', 'schuif', 'verschillen', 'treintje', 'codeer', 'puntjes', 'elastiek', 'dogudoku', 'picturedoku', 'slang', 'kleuren'];
const LAST_TIER = ['kangoeroe', 'kermis', 'keuken', 'kralen', 'verf', 'verstop', 'winkel', 'woordzoeker', 'zweeds', 'klok', 'letters', 'doolhof'];

test('every game menu with levels per age tags them', () => {
  for (const id of TAGGED) assert.match(src(id), /tagAges\(/, `${id}: no tagAges`);
});

test("a random card that plays the last level picks one in the parent's ages", () => {
  for (const id of LAST_TIER) assert.match(src(id), /const rtier = shownOr\(/, `${id}: rtier without shownOr`);
});

test('klok shows only the kinds of round in the ages (its first menu has no fold)', () => {
  assert.match(src('klok'), /applyAges\(box\); \/\/ this level of the menu has no fold/);
});

// a tiny stand-in for the DOM: elements with data-ages and a class list
const el = (ages) => {
  const set = new Set();
  return { dataset: { ages }, classList: { toggle: (c, on) => (on ? set.add(c) : set.delete(c)), contains: (c) => set.has(c) } };
};
const box = (els) => ({ querySelectorAll: () => els });

test('applyAges hides what is outside, shows everything without a choice, and never empties a menu', () => {
  const [a, b, c] = [el('3-5'), el('6-7'), el('8-10')];
  applyAges(box([a, b, c]), ['6-7']);
  assert.deepEqual([a, b, c].map((x) => x.classList.contains('age-off')), [true, false, true]);
  applyAges(box([a, b, c]), []);
  assert.deepEqual([a, b, c].map((x) => x.classList.contains('age-off')), [false, false, false]);
  const [k1, k2] = [el('6-8'), el('9-12')];
  applyAges(box([k1, k2]), ['3-5']);
  assert.deepEqual([k1, k2].map((x) => x.classList.contains('age-off')), [false, false], 'every level outside: all stay');
});
