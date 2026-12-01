// Mollentuin (Mole Garden): the gardens (the right number of moles, a safe first tap that opens an
// area, the counts), solvable by looking alone over 200 seeds per age, what a tap and a sign do, the
// win, and never a lost game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AGES, AGE_IDS, starsFor, neighbours, countsOf, floodFrom, solvable, makeGarden, newPlay, dig, toggleSign, isWon } from '../web/games/mollen/rules.js';
import { meta } from '../web/games/mollen/meta.js';
import { sanitizePayload } from '../web/js/transfer.js';

test('the ages: 5 by 5 for the youngest with dots, up to 9 by 9', () => {
  assert.deepEqual(AGE_IDS, ['a3', 'a6', 'a8']);
  assert.deepEqual([AGES.a3.w, AGES.a3.h, AGES.a3.pips], [5, 5, true]);
  assert.deepEqual([AGES.a8.w, AGES.a8.h], [9, 9]);
  for (const a of AGE_IDS) assert.ok(AGES[a].moles / (AGES[a].w * AGES[a].h) <= 0.16, `${a}: few moles, a calm garden`);
});

test('neighbours and counts', () => {
  assert.deepEqual(neighbours(3, 3, 0).sort(), [1, 3, 4]);
  assert.equal(neighbours(3, 3, 4).length, 8);
  const moles = [true, false, false, false, false, false, false, false, true];
  assert.deepEqual(countsOf(3, 3, moles), [0, 1, 0, 1, 2, 1, 0, 1, 0]);
});

test('the first tap is always safe, opens an area, and every count is right (200 seeds per age)', () => {
  for (const age of AGE_IDS) {
    const { w, h, moles } = AGES[age];
    let tries = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const first = seed % (w * h);
      const g = makeGarden(age, seed, first);
      assert.equal(g.moles.filter(Boolean).length, moles, `${age} seed ${seed}: moles`);
      assert.equal(g.moles[first], false);
      for (const j of neighbours(w, h, first)) assert.equal(g.moles[j], false, `${age} seed ${seed}: a mole next to the first tap`);
      assert.equal(g.counts[first], 0, 'the first tap opens an area');
      for (let i = 0; i < w * h; i++) assert.equal(g.counts[i], neighbours(w, h, i).filter((j) => g.moles[j]).length);
      assert.ok(solvable(g), `${age} seed ${seed}: solvable by looking`);
      const { play, kind, cells } = dig(g, newPlay(w, h), first);
      assert.equal(kind, 'open');
      assert.ok(cells.length > 1, `${age} seed ${seed}: the first tap opens more than one square`);
      assert.ok(cells.length < w * h - moles, `${age} seed ${seed}: the first tap never finishes the garden`);
      assert.ok(cells.every((i) => !g.moles[i]));
      assert.equal(play.peeks.length, 0);
      tries += g.tries;
      assert.deepEqual(makeGarden(age, seed, first), g, 'the same seed and tap, the same garden');
    }
    console.log(`mollen ${age}: ${(tries / 200).toFixed(1)} gardens tried per solvable one`);
  }
});

test('the solver needs to see: a garden where only a guess helps is not solvable', () => {
  const h = { w: 2, h: 2, moles: [false, false, true, false], counts: null, first: 0 };
  h.counts = countsOf(2, 2, h.moles);
  assert.equal(solvable(h), false, 'three closed squares and one mole: only a guess');
});

test('a 0 opens everything around it; a number opens only itself', () => {
  const g = makeGarden('a6', 9, 24);
  const open = floodFrom(g, new Array(49).fill(false), 24);
  for (const i of open) if (g.counts[i] === 0) for (const j of neighbours(7, 7, i)) assert.ok(open.includes(j) || g.moles[j]);
  const num = g.counts.findIndex((c, i) => c > 0 && !g.moles[i]);
  assert.deepEqual(floodFrom(g, new Array(49).fill(false), num), [num]);
});

test('a mole under the grass only peeks: a sign goes up, a peek is counted, nothing is lost', () => {
  const g = makeGarden('a3', 3, 12);
  let play = dig(g, newPlay(5, 5), 12).play;
  const mole = g.moles.indexOf(true);
  const r = dig(g, play, mole);
  assert.equal(r.kind, 'peek');
  assert.equal(r.play.signs[mole], true);
  assert.deepEqual(r.play.peeks, [mole]);
  assert.equal(r.play.done, false);
  assert.equal(dig(g, r.play, mole).kind, 'none', 'a sign keeps the grass closed');
  assert.equal(toggleSign(r.play, mole), r.play, 'a mole that peeked keeps its sign (never a second peek)');
  // signs: on and off, never on open grass
  const other = g.moles.indexOf(true, mole + 1);
  play = toggleSign(r.play, other);
  assert.equal(play.signs[other], true);
  play = toggleSign(play, other);
  assert.equal(play.signs[other], false);
  assert.equal(toggleSign(play, 12), play);
  // open every safe square: won, with or without signs
  for (let i = 0; i < 25; i++) if (!g.moles[i]) play = dig(g, play, i).play;
  assert.ok(play.done && isWon(g, play));
  assert.deepEqual([starsFor(0), starsFor(1), starsFor(4)], [3, 2, 1]);
});

test('the free part is ages 3-5; a transfer keeps the gardens per age', () => {
  assert.equal(meta.group, 'puzzles');
  assert.equal(meta.isLocked({ age: 'a3' }, false), false);
  assert.equal(meta.isLocked({ age: 'a6' }, false), true);
  assert.equal(meta.isLocked({ age: 'a8' }, true), false);
  const out = sanitizePayload(JSON.parse('{"games":{"mollen":{"random":{"a3":2,"a8":"x"},"howSeen":{"a3":true},"lastAge":"a3"}}}'));
  assert.deepEqual(out.games.mollen.random, { a3: 2 });
  assert.equal(out.games.mollen.lastAge, 'a3');
});
