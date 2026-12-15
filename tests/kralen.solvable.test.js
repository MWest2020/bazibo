// Completability (AGENTS.md, Hard rules; #146): every Kralenketting round can be finished, with the release flag
// peuterregel off and on (#366: in 3-5 two beads). Every question of every menu round (the menu's own seeds,
// `kralen:<tier>-<n>`) and of 300 random rounds per tier has exactly one bead that fits among its choices, and is
// played to its end through the game's own rule: every other bead first (each a try, rolled back), then the right one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIER_IDS, ROUND_LEN, ROUNDS_PER_TIER, makeRound, hashSeed, judge } from '../web/games/kralen/rules.js';

function play(qs, label) {
  assert.equal(qs.length, ROUND_LEN, label);
  for (const [i, q] of qs.entries()) {
    const right = q.options.filter((b) => judge(q, b) === 'right');
    assert.equal(right.length, 1, `${label} q${i + 1}: exactly one bead fits`);
    for (const b of q.options.filter((x) => x !== right[0])) assert.equal(judge(q, b), 'try', `${label} q${i + 1}`);
    assert.equal(judge(q, right[0]), 'right', `${label} q${i + 1}: the right bead after every other`);
  }
}

for (const peuter of [false, true]) {
  test(`every menu round can be finished (peuterregel ${peuter ? 'on' : 'off'})`, () => {
    for (const tier of TIER_IDS) for (let n = 1; n <= ROUNDS_PER_TIER; n++) play(makeRound({ tier, seed: hashSeed(`kralen:${tier}-${n}`), peuter }), `${tier}-${n}`);
  });
  test(`300 random rounds per tier can be finished (peuterregel ${peuter ? 'on' : 'off'})`, () => {
    for (const tier of TIER_IDS) for (let s = 0; s < 300; s++) play(makeRound({ tier, seed: hashSeed(`kralen-random:${tier}:${s}`), peuter }), `${tier} seed ${s}`);
  });
}
