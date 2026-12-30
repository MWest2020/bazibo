// Xylofoon: every Echo round can be finished (AGENTS.md, "Every level can be finished"). Free play has no goal. Echo
// generates its tunes, so this plays the generator over many seeds with three kinds of children, by Echo's own rules
// (bars.js createEcho), and every round must reach its end card: another bar never sets a tune back, and after
// HELP_AFTER other bars the right one glows, so even a child who taps at random gets there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEcho, rng, ROUND_TUNES, MIN_LEN, MAX_LEN, HELP_AFTER, BAR_COUNT } from '../web/games/xylofoon/bars.js';

const ROUNDS = 500;

/** Play one round with `pick(echo, r)` choosing each tap; returns the taps it took. */
function play(seed, pick) {
  const echo = createEcho(rng(seed));
  const r = rng(seed * 7919 + 1);
  let taps = 0;
  while (!echo.done) {
    echo.listen();
    echo.heardAll();
    const tuneNo = echo.tuneNo;
    while (!echo.done && echo.tuneNo === tuneNo) {
      const bar = pick(echo, r);
      assert.ok(Number.isInteger(bar) && bar >= 0 && bar < BAR_COUNT, `seed ${seed}: a tap off the frame`);
      const before = echo.pos;
      const res = echo.press(bar);
      if (res === 'other' || res === 'again') assert.equal(echo.pos, before, `seed ${seed}: another bar set the tune back`);
      taps++;
      assert.ok(taps < 20000, `seed ${seed}: the round never ends`);
    }
  }
  assert.equal(echo.lengths.length, ROUND_TUNES);
  for (const len of echo.lengths) assert.ok(len >= MIN_LEN && len <= MAX_LEN, `seed ${seed}: a tune of ${len}`);
  return { taps, lengths: echo.lengths };
}

test('a child who plays every tune right away finishes every round, the tunes growing to six bars', () => {
  for (let seed = 1; seed <= ROUNDS; seed++) {
    const { lengths } = play(seed, (e) => e.tune[e.pos]);
    assert.deepEqual(lengths, [2, 3, 4, 5, 6]);
  }
});

test('a child who plays one or two other bars before each right one finishes every round (the glow shows each bar)', () => {
  for (let seed = 1; seed <= ROUNDS; seed++) {
    const wrongs = new Map();
    play(seed, (e, r) => {
      const key = `${e.tuneNo}:${e.pos}`;
      const done = wrongs.get(key) || 0;
      const want = 1 + (seed % 2); // one other bar, or two (then the glow comes)
      if (done < want) {
        wrongs.set(key, done + 1);
        const others = [...Array(BAR_COUNT).keys()].filter((b) => b !== e.tune[e.pos] && (e.pos === 0 || b !== e.tune[e.pos - 1]));
        return others[Math.floor(r() * others.length)];
      }
      if (want >= HELP_AFTER) assert.deepEqual(e.glow(), [e.tune[e.pos]], `seed ${seed}: no glow after ${want} other bars`);
      return e.glow()[0] ?? e.tune[e.pos];
    });
  }
});

test('a child who taps at random, and the glowing bar once it glows, finishes every round', () => {
  for (let seed = 1; seed <= ROUNDS; seed++) {
    play(seed, (e, r) => {
      const g = e.glow();
      if (g.length && r() < 0.5) return g[0];
      return Math.floor(r() * BAR_COUNT);
    });
  }
});
