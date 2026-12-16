import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANDS, GAME_AGES, readAges, parseRange, rangeShown, gameShown, setBand, bandOn, shownOr, useAges } from '../web/js/ages.js';
import { readmeAges } from '../tools/gen-site.mjs';
import { GAMES } from '../web/js/games.js';
import { RELEASE, TEST } from '../web/js/release.js';

// Leeftijden (flag 'ouders-leeftijd'; EduMilo's wish, Mark's mail of 15 Dec 2026): a parent shows only the games and age
// levels for the chosen ages.

test("the flag is 'test' (the acceptance site), or true / false once Mark said live or after a kill", () => {
  assert.ok([TEST, true, false].includes(RELEASE['ouders-leeftijd']));
});

test("every game's ages are README.md's (the one table), and every game is listed", () => {
  const readme = readmeAges();
  for (const [id, ages] of Object.entries(readme)) assert.deepEqual(GAME_AGES[id], ages, id);
  for (const g of GAMES) assert.ok(g.id in GAME_AGES, `${g.id}: no ages in ages.js (README.md's table)`);
});

test('a stored choice is cleaned: known bands once, in order; every band or none is no filter', () => {
  assert.deepEqual(readAges(undefined), []);
  assert.deepEqual(readAges(['8-10', 'x', '3-5', '3-5', 7]), ['3-5', '8-10']);
  assert.deepEqual(readAges(BANDS.map((b) => b.id)), []);
});

test('ranges: from a level text, overlap with a chosen band', () => {
  assert.deepEqual(parseRange('6-7'), [6, 7]);
  assert.deepEqual(parseRange('9–12'), [9, 12]);
  assert.deepEqual(parseRange('3+'), [3, 99]);
  assert.deepEqual(parseRange(7), [7, 99]);
  assert.equal(parseRange('geen'), null);
  assert.ok(rangeShown('5-6', ['3-5']) && rangeShown('5-6', ['6-7']) && !rangeShown('5-6', ['8-10']));
  assert.ok(rangeShown('9-12', ['8-10']) && !rangeShown('9-12', ['6-7']));
  assert.ok(rangeShown('3-5', []), 'no choice: everything');
  assert.ok(rangeShown(null, ['8-10']), 'no range: always');
});

test('games: Tafels not for 3-5, Verstoppertje and Letters not for 8 and up, a game for all ages always', () => {
  assert.ok(!gameShown('tafels', ['3-5']) && gameShown('tafels', ['6-7']));
  assert.ok(!gameShown('verstop', ['8-10']) && !gameShown('letters', ['8-10']));
  for (const id of Object.keys(GAME_AGES).filter((k) => GAME_AGES[k] === null)) assert.ok(gameShown(id, ['3-5']), id);
  assert.ok(gameShown('een-nieuw-spel', ['3-5']), 'a game not listed shows');
  for (const b of BANDS) assert.ok(GAMES.filter((g) => gameShown(g.id, [b.id])).length >= 20, `${b.id}: a full home screen`);
});

test('switching bands: at least one stays on; all on again is no filter', () => {
  assert.deepEqual(setBand([], '8-10', false), ['3-5', '6-7']);
  assert.deepEqual(setBand(['3-5', '6-7'], '3-5', false), ['6-7']);
  assert.deepEqual(setBand(['6-7'], '6-7', false), ['6-7'], 'the last one stays');
  assert.deepEqual(setBand(['6-7'], '8-10', true), ['6-7', '8-10']);
  assert.deepEqual(setBand(['6-7', '8-10'], '3-5', true), [], 'all three: no filter');
  assert.ok(bandOn([], '3-5') && !bandOn(['6-7'], '3-5'));
});

test('a remembered level outside the ages plays the first one that shows', () => {
  const AGE = { t1: '3-5', t2: '6-7', t3: '8-10' };
  try {
    useAges(['8-10']);
    assert.equal(shownOr('t1', ['t1', 't2', 't3'], (k) => AGE[k]), 't3');
    assert.equal(shownOr('t3', ['t1', 't2', 't3'], (k) => AGE[k]), 't3');
    useAges([]);
    assert.equal(shownOr('t1', ['t1', 't2', 't3'], (k) => AGE[k]), 't1');
  } finally {
    useAges([]);
  }
});
