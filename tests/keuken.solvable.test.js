// Completability (AGENTS.md, Hard rules; #146): every Keukentje round can be finished, with the release flag
// peuterregel off and on (#366: in 3-5 the dish's own things and one more). Every question of every menu round (the
// menu's own seeds and round numbers, `keuken:<tier>-<n>`) and of 300 random rounds per tier has its answers among
// its choices and is played to its end through the game's own tap rule: every choice that does not fit first (each
// a try, nothing placed), then what still has to be tapped, in order, until the question is done.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIER_IDS, ROUND_LEN, ROUNDS_PER_TIER, makeRound, hashSeed, startState, tapOption, stillToTap, answersOf } from '../web/games/keuken/rules.js';

function play(qs, label) {
  assert.equal(qs.length, ROUND_LEN, label);
  for (const [i, q] of qs.entries()) {
    const lab = `${label} q${i + 1} ${q.kind}`;
    const answers = answersOf(q);
    for (const a of answers) assert.ok(q.options.includes(a), `${lab}: ${a} not among the choices`);
    let st = startState();
    for (const o of q.options.filter((x) => !answers.includes(x))) {
      const r = tapOption(q, st, o);
      assert.equal(r.ok, false, `${lab}: ${o}`);
    }
    let done = false;
    for (let k = 0; k < q.options.length + 1 && !done; k++) {
      const next = stillToTap(q, st)[0];
      assert.ok(next !== undefined, `${lab}: nothing left to tap but not done`);
      const r = tapOption(q, st, next);
      assert.equal(r.ok, true, `${lab}: ${next}`);
      st = r.st;
      done = r.done;
    }
    assert.ok(done, `${lab}: finished`);
  }
}

for (const peuter of [false, true]) {
  test(`every menu round can be finished (peuterregel ${peuter ? 'on' : 'off'})`, () => {
    for (const tier of TIER_IDS) for (let n = 1; n <= ROUNDS_PER_TIER; n++) play(makeRound({ tier, seed: hashSeed(`keuken:${tier}-${n}`), round: n, peuter }), `${tier}-${n}`);
  });
  test(`300 random rounds per tier can be finished (peuterregel ${peuter ? 'on' : 'off'})`, () => {
    for (const tier of TIER_IDS) for (let s = 0; s < 300; s++) play(makeRound({ tier, seed: hashSeed(`keuken-random:${tier}:${s}`), round: 0, peuter }), `${tier} seed ${s}`);
  });
}
