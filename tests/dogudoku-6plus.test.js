import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SIX_PLUS, AGE, AGE_6PLUS, ageOf, sizeOffered, shownPuzzles } from '../web/games/dogudoku/rules.js';
import { RANDOM_TIERS } from '../web/games/dogudoku/generate.js';
import { meta } from '../web/games/dogudoku/meta.js';
import { freeSizeDone } from '../web/js/random.js';
import { GAME_AGES, FLAG_AGES, gameAges, gameShown } from '../web/js/ages.js';
import { RELEASE, TEST } from '../web/js/release.js';
import { PLAN } from '../tools/gen-dogudoku.mjs';
import * as store from '../web/js/storage.js';

// Dogudoku from 6 (release flag 'dogudoku-6plus'; Mark's chat of 16 Dec 2026: "Dogudoku is nu vet verwarrend. Age 3+.
// Geen enkel kind snapt dat.", and on dropping the 4×4: "Ja, de grotere borden zijn leuk. Die zeker niet weghalen.").

const ALL = JSON.parse(readFileSync(new URL('../web/games/dogudoku/puzzles.json', import.meta.url), 'utf8'));
const SRC = readFileSync(new URL('../web/games/dogudoku/dogudoku.js', import.meta.url), 'utf8');
const on = (flag) => flag === SIX_PLUS;
const off = () => false;

test("the flag is 'test' (acceptance only) until Mark's \"live\", then true (false after a kill)", () => {
  assert.equal(SIX_PLUS, 'dogudoku-6plus');
  assert.ok([TEST, true, false].includes(RELEASE[SIX_PLUS]));
});

test('off: the puzzles exactly as before (the same list, 4×4 included, the old 10 free)', () => {
  assert.equal(shownPuzzles(ALL, false), ALL);
  assert.equal(ALL.length, 60);
  assert.equal(ALL.filter((p) => p.free).length, meta.free);
  assert.ok(ALL.some((p) => p.n === 4 && p.free));
  assert.deepEqual(AGE, { 4: 3, 5: 5, 6: 7, 7: 8, 8: 9 });
  assert.equal(ageOf(4, false), 3);
  assert.equal(ageOf(5, false), 5);
  assert.ok(sizeOffered(4, false));
});

test('on: no 4×4 at all, the 5×5 to 8×8 boards exactly as they are (same ids, same content, same order)', () => {
  const shown = shownPuzzles(ALL, true);
  assert.ok(shown.every((p) => p.n >= 5));
  assert.deepEqual([...new Set(shown.map((p) => p.n))], [5, 6, 7, 8]);
  const kept = ALL.filter((p) => p.n >= 5);
  assert.equal(shown.length, kept.length);
  shown.forEach((p, i) => {
    const { free: _a, ...a } = p;
    const { free: _b, ...b } = kept[i];
    assert.deepEqual(a, b, `puzzle ${p.id}`);
  });
  assert.ok(!sizeOffered(4, true));
  for (const n of [5, 6, 7, 8]) assert.ok(sizeOffered(n, true));
  // the random cards come from the sizes shown: no random 4×4
  const tiers = RANDOM_TIERS.filter((t) => shown.some((p) => p.n === t.n)).map((t) => t.key);
  assert.deepEqual(tiers, ['s5', 's6', 's7', 's8']);
  // all of puzzles.json is never changed by it
  assert.equal(ALL.filter((p) => p.free).length, 10);
});

test('on: the free part is still 10 puzzles (meta.free, "10 gratis"), from 5×5 up, the easiest of each size first', () => {
  const shown = shownPuzzles(ALL, true);
  const free = shown.filter((p) => p.free);
  assert.equal(free.length, meta.free);
  assert.equal(meta.free, 10);
  assert.deepEqual(
    Object.fromEntries([5, 6, 7, 8].map((n) => [n, free.filter((p) => p.n === n).length])),
    Object.fromEntries(PLAN.filter((s) => s.n >= 5).map((s) => [s.n, s.free6plus])),
  );
  assert.ok(free.filter((p) => p.n === 5).length >= 5, 'the first board for a 6-year-old: a fair free set');
  for (const n of [5, 6, 7, 8]) {
    const ofSize = shown.filter((p) => p.n === n);
    const k = ofSize.filter((p) => p.free).length;
    assert.ok(k > 0, `${n}×${n} has free puzzles`);
    assert.ok(ofSize.slice(0, k).every((p) => p.free), `${n}×${n}: the free ones come first (the easiest)`);
  }
  // every puzzle that was free stays free (nobody loses one); the 4×4 are never free6plus
  for (const p of ALL.filter((q) => q.n >= 5 && q.free)) assert.equal(p.free6plus, true, `puzzle ${p.id}`);
  assert.ok(ALL.filter((p) => p.n === 4).every((p) => !p.free6plus));
  // 'doku-meer': every size shown can open its fresh puzzles once its free ones have stars
  for (const n of [5, 6, 7, 8]) {
    const stars = Object.fromEntries(shown.filter((p) => p.free && p.n === n).map((p) => [p.id, 1]));
    assert.equal(freeSizeDone(shown, stars, n), true, `${n}×${n}`);
  }
});

test('ages: 5-10 with the flag on (live: README.md\'s table), 3-10 again with it off (a kill)', () => {
  assert.equal(RELEASE[SIX_PLUS], true, 'live on Mark\'s "Goed maar 5x5 mag vanaf 5. Mag live" (16 Dec 2026)');
  assert.deepEqual(GAME_AGES.dogudoku, [5, 10], "README.md's table: what players have now");
  assert.deepEqual(FLAG_AGES.dogudoku, { flag: SIX_PLUS, ages: [5, 10], off: [3, 10] });
  assert.deepEqual(gameAges('dogudoku', on), [5, 10]);
  assert.deepEqual(gameAges('dogudoku', off), [3, 10]);
  assert.deepEqual(gameAges('dogudoku'), [5, 10], 'RELEASE as it is');
  // a parent's 3-5 shows it (its 5×5 is for 5), like Klok kijken's 5-10
  assert.equal(gameShown('dogudoku', ['3-5'], on), true);
  assert.equal(gameShown('dogudoku', ['6-7'], on), true);
  assert.equal(gameShown('dogudoku', ['8-10'], on), true);
  assert.equal(gameShown('dogudoku', ['3-5'], off), true);
  assert.equal(gameShown('dogudoku', [], on), true, 'no choice: no filter');
  // Picturedoku is not touched
  assert.deepEqual(gameAges('picturedoku', on), [3, 10]);
  // the sizes' lines: the first board says 5, the game's own lowest age; the rest as before
  assert.deepEqual(AGE_6PLUS, { 5: 5, 6: 7, 7: 8, 8: 9 });
  assert.equal(ageOf(5, true), 5);
  for (const n of [6, 7, 8]) assert.equal(ageOf(n, true), AGE[n]);
  assert.equal(Math.min(...Object.values(AGE_6PLUS)), FLAG_AGES.dogudoku.ages[0]);
});

test('the game asks the flag everywhere a 4×4 could come in: the list, a puzzle, a random card, the ages', () => {
  assert.match(SRC, /const sixPlus = \(\) => isOn\(SIX_PLUS\);/);
  assert.match(SRC, /puzzles = shownPuzzles\(all, on\);/);
  assert.match(SRC, /function play\(id\) \{\n {4}pick\(\);/);
  assert.match(SRC, /if \(!sizeOffered\(sizeOf\(key\), sixPlus\(\)\)\) return;/);
  assert.match(SRC, /levelShown\(ageOf\(p\.n, six\)\)/);
  assert.match(SRC, /tagAges\(ageOf\(n, six\), head, grid\)/);
  assert.match(SRC, /t\('dogudoku\.age', \{ age: ageOf\(n, six\) \}\)/);
  assert.doesNotMatch(SRC, /AGE\[/, 'no board age without the flag');
  // the 4×4 stars are kept: the game writes stars only through recordStars (they only go up), never saveProgress
  assert.doesNotMatch(SRC, /saveProgress\(/);
});

// a minimal in-memory backend for storage.init
function memoryBackend(initial = null) {
  let value = initial;
  return { name: 'memory', get: async () => value, set: async (k, v) => void (value = v), dump: () => value };
}

test('a save with stars on 4×4 puzzles keeps them while a 5×5 is won (the size is only not shown)', async () => {
  const stored = JSON.stringify({ version: 1, games: { dogudoku: { stars: { 1: 3, 2: 2, 12: 1 }, howSeen: { tiny: true } } }, settings: {}, purchase: { owned: false } });
  const b = memoryBackend(stored);
  await store.init({ backend: b, legacyStorage: null });
  store.recordStars('dogudoku', 13, 3);
  await store.flushed();
  const saved = JSON.parse(b.dump()).games.dogudoku;
  assert.deepEqual(saved.stars, { 1: 3, 2: 2, 12: 1, 13: 3 });
  assert.deepEqual(saved.howSeen, { tiny: true });
  // and with the flag on none of those ids is in the list, so none counts as "next" or as a free puzzle done
  const shown = shownPuzzles(ALL, true);
  assert.ok(![1, 2, 12].some((id) => shown.some((p) => p.id === id)));
  assert.equal(freeSizeDone(shown, saved.stars, 4), false);
});
