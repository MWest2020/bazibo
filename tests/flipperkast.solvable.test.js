import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AGE_IDS, AGES, STEP, newGame, step, botInput, rng, goalCount, litCount } from '../web/games/flipperkast/rules.js';

// Flipperkast / Pinball: every table can be finished (AGENTS.md, completability). A table is finished when every goal
// shines (the stars; the sea's loop and slide; space's lanes and loop, on a replay its second loop or the jackpot) and
// the ball is in the glowing hole; a ball that runs out only brings the next one, so nothing ever ends a game. Proof by
// play with the game's own rules: a simple player (rules.js botInput, flipping when the ball comes near) finishes every
// table on many seeds (first games and replays, every layout both ways), and a child who only taps at random finishes
// the garden (3-5) too.

const MINUTES = 15;

function play(age, seed, input, won = 0, calm = false) {
  const st = newGame(age, seed, -1, won, calm);
  const rand = rng(seed * 7919 + 5);
  const me = {};
  const max = (MINUTES * 60) / STEP;
  for (let i = 0; i < max && st.phase !== 'done'; i++) step(st, input(st, me, rand), rand);
  return st;
}

for (const age of AGE_IDS) {
  test(`${age} (${AGES[age].table}): a player who flips when the ball comes near makes every star shine, on 24 seeds`, () => {
    const times = [];
    for (let seed = 1; seed <= 24; seed++) {
      const st = play(age, seed, (s, me, rand) => botInput(s, me, rand, 0.5));
      assert.equal(st.phase, 'done', `${age} seed ${seed}: ${litCount(st)} of ${goalCount(age)} after ${MINUTES} minutes`);
      assert.equal(st.resets, 0);
      times.push(st.time);
    }
    times.sort((a, b) => a - b);
    // not only possible: within a few minutes for most games
    assert.ok(times[Math.floor(times.length / 2)] < 120, `${age}: the median game takes ${times[12].toFixed(0)} s`);
  });
}

for (const age of ['a6', 'a8']) {
  test(`${age} (${AGES[age].table}): the replays (two rides on the slide; the jackpot, then two loops) are finished too, on 12 seeds each`, () => {
    for (const won of [1, 2]) {
      const times = [];
      for (let seed = 1; seed <= 12; seed++) {
        const st = play(age, seed, (s, me, rand) => botInput(s, me, rand, 0.5), won);
        assert.equal(st.phase, 'done', `${age} won ${won} seed ${seed}: ${litCount(st)} of ${goalCount(age, won)} after ${MINUTES} minutes`);
        assert.equal(st.resets, 0);
        times.push(st.time);
      }
      times.sort((a, b) => a - b);
      assert.ok(times[6] < 120, `${age} won ${won}: the median game takes ${times[6].toFixed(0)} s`);
    }
  });
}

test('a6 (zee) with reduced motion (the fish stands still at its middle): finished too, on 12 seeds', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const st = play('a6', seed, (s, me, rand) => botInput(s, me, rand, 0.5), 0, true);
    assert.equal(st.phase, 'done', `seed ${seed}: ${litCount(st)} of ${goalCount('a6')}`);
    assert.equal(st.resets, 0);
  }
});

test('the garden (3-5): a child who taps at random, left or right, also makes every star shine, and never loses a ball', () => {
  for (let seed = 1; seed <= 16; seed++) {
    const st = play('a3', seed, (s, me, rand) => {
      me.wait = (me.wait ?? 0) - STEP;
      me.left = (me.left ?? 0) - STEP;
      me.right = (me.right ?? 0) - STEP;
      if (me.wait <= 0) {
        me.wait = 0.3 + rand() * 1.2;
        me[rand() < 0.5 ? 'left' : 'right'] = 0.1 + rand() * 0.4;
      }
      return { left: me.left > 0, right: me.right > 0, pull: me.right > 0 };
    });
    assert.equal(st.phase, 'done', `seed ${seed}: ${litCount(st)} of ${goalCount('a3')}`);
    assert.equal(st.lost, 0);
  }
});
