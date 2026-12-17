import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FOUR_PLUS, AGE_4PLUS, shownPuzzles, solve, solveWithSingles, validate } from '../web/games/picturedoku/rules.js';
import { AGE } from '../web/games/picturedoku/picturedoku.js';
import { meta } from '../web/games/picturedoku/meta.js';
import { STARTERS } from '../tools/gen-picturedoku.mjs';
import { freeSizeDone } from '../web/js/random.js';
import { GAME_AGES, FLAG_AGES, gameAges, gameShown } from '../web/js/ages.js';
import { RELEASE, TEST, released, resolveFlags } from '../web/js/release.js';

// Picturedoku from 4 (release flag 'picturedoku-4plus'; the default announced to Mark in the digest of 17 Dec 2026:
// "build as preview"): the 4×4 says "vanaf 4 jaar", the game 4-10, three very easy starters first in the 4×4 list.

const ALL = JSON.parse(readFileSync(new URL('../web/games/picturedoku/puzzles.json', import.meta.url), 'utf8'));
const SRC = readFileSync(new URL('../web/games/picturedoku/picturedoku.js', import.meta.url), 'utf8');
const empties = (p) => [...p.givens].filter((ch) => ch === '.').length;
const on = (flag) => flag === FOUR_PLUS;
const off = () => false;

test("the flag is 'test' (acceptance only) until Mark's \"live\": off where players are, on in the test builds", () => {
  assert.equal(FOUR_PLUS, 'picturedoku-4plus');
  assert.ok([TEST, true, false].includes(RELEASE[FOUR_PLUS]));
  if (RELEASE[FOUR_PLUS] === TEST) {
    assert.equal(released(FOUR_PLUS), false);
    assert.equal(resolveFlags(RELEASE, false)[FOUR_PLUS], false);
    assert.equal(resolveFlags(RELEASE, true)[FOUR_PLUS], true);
  }
  assert.match(SRC, /shownPuzzles\(all, isOn\(FOUR_PLUS\)\)/);
});

test('off: exactly as before (the 60 puzzles, ids 1-60 in order, 10 free = meta.free, the 4×4 from 3, the game 3-10)', () => {
  const shown = shownPuzzles(ALL, false);
  assert.equal(shown.length, 60);
  shown.forEach((p, i) => assert.equal(p.id, i + 1));
  assert.ok(shown.every((p) => !p.starter));
  assert.equal(shown.filter((p) => p.free).length, meta.free);
  assert.equal(meta.free, 10);
  assert.deepEqual(AGE, { 4: 3, 6: 6, 9: 8 });
  assert.deepEqual(gameAges('picturedoku', off), [3, 10]);
  assert.deepEqual(GAME_AGES.picturedoku, [3, 10]);
  assert.equal(gameShown('picturedoku', ['3-5'], off), true);
});

test('the starters: three 4×4 with 2 to 4 empty squares, new ids after the 60, free, unique and singles only', () => {
  const starters = ALL.filter((p) => p.starter);
  assert.equal(starters.length, STARTERS.count);
  assert.equal(starters.length, 3);
  assert.deepEqual(starters.map((p) => p.id), [61, 62, 63]);
  assert.deepEqual(starters.map(empties), [2, 3, 4], 'easiest first');
  const others = new Set(ALL.filter((p) => !p.starter).map((p) => p.givens));
  for (const p of starters) {
    assert.equal(p.n, 4);
    assert.equal(p.free, true);
    assert.deepEqual(validate(p), []);
    assert.equal(solve(4, p.givens, 3).count, 1, `puzzle ${p.id}: one solution`);
    assert.ok(solveWithSingles(4, p.givens).solved, `puzzle ${p.id}: singles only`);
    assert.ok(!others.has(p.givens), `puzzle ${p.id} is new`);
  }
});

test('on: the starters first in the 4×4 list, then the 60 in their order (same objects), 13 of 63 free', () => {
  const shown = shownPuzzles(ALL, true);
  assert.deepEqual(shown.slice(0, 3).map((p) => p.id), [61, 62, 63]);
  assert.deepEqual(shown.slice(3), shownPuzzles(ALL, false));
  shown.slice(3).forEach((p, i) => assert.equal(p, ALL[i], 'the same puzzle objects, never copies'));
  assert.deepEqual([...new Set(shown.map((p) => p.n))], [4, 6, 9]);
  // honest free count: the offer's line counts the list it shows
  assert.equal(shown.filter((p) => p.free).length, 13);
  assert.equal(shown.length, 63);
  assert.match(SRC, /list\.filter\(\(p\) => p\.free\)\.length \|\| meta\.free, total: list\.length/);
  // every free puzzle first within its size, the easiest first
  for (const n of [4, 6, 9]) {
    const ofSize = shown.filter((p) => p.n === n);
    const k = ofSize.filter((p) => p.free).length;
    assert.ok(ofSize.slice(0, k).every((p) => p.free), `${n}×${n}: free first`);
  }
  // nobody loses a free puzzle, and all of puzzles.json is never changed
  for (const p of shownPuzzles(ALL, false).filter((q) => q.free)) assert.ok(shown.includes(p) && p.free);
  assert.equal(ALL.length, 63);
});

test("on: the 4×4 says 4, the game is 4-10 for Leeftijden (shown for a parent's 3-5, like Klok kijken's 5-10)", () => {
  assert.deepEqual(AGE_4PLUS, { 4: 4, 6: 6, 9: 8 });
  assert.deepEqual(FLAG_AGES.picturedoku, { flag: FOUR_PLUS, ages: [4, 10], off: [3, 10] });
  assert.deepEqual(gameAges('picturedoku', on), [4, 10]);
  assert.equal(gameShown('picturedoku', ['3-5'], on), true);
  assert.equal(gameShown('picturedoku', ['8-10'], on), true);
});

test("'doku-meer': a 4×4 random card that was open never closes because the starters came", () => {
  const stars = { 1: 3, 2: 3, 3: 2, 4: 1 };
  assert.equal(freeSizeDone(shownPuzzles(ALL, false), stars, 4), true);
  assert.match(SRC, /freeSizeDone\(shownPuzzles\(all, false\)/);
});

test('the list shows a place, not an id: with the flag off the same numbers as before, the save keyed by id', () => {
  assert.match(SRC, /const num = list\.indexOf\(p\) \+ 1;/);
  assert.match(SRC, /b\.dataset\.puzzle = String\(p\.id\);/);
  assert.match(SRC, /t\('pdoku\.puzzle', \{ n: puzzles\(\)\.indexOf\(current\) \+ 1 \|\| current\.id \}\)/, 'the play screen says the same number');
  shownPuzzles(ALL, false).forEach((p, i) => assert.equal(i + 1, p.id));
});
