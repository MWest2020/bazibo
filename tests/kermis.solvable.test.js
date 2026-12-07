// Completability (AGENTS.md, Hard rules; #146): every Kleurenkermis round can be finished, with the
// release flags kermis-eigen and kermis-meer off and on. Every question of every menu round and of
// 300 random rounds per tier has its answer among its options, and is played to its end through the
// game's own tap rule: in Rustig every wrong answer first (each counted once, then the answer glows
// and is right); racing, a child who taps wrong is out without the point, and a child who taps the
// answer of their own question wins it. With kermis-eigen each child's own round (alone, racing and
// taking turns) is played the same way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIER_IDS, ROUND_LEN, ROUNDS_PER_TIER, makeRound, makeRounds, takeTurns, hashSeed, startState, tapAnswer, answerOf, raceStart, raceNext, raceTap, isOut } from '../web/games/kermis/rules.js';

/** Rustig: every wrong answer, then the right one. */
function playCalm(qs, label) {
  assert.equal(qs.length, ROUND_LEN, label);
  for (const [i, q] of qs.entries()) {
    assert.ok(q.options.includes(q.answer), `${label} q${i + 1}: ${q.answer} not among ${q.options}`);
    let st = startState();
    for (const a of q.options.filter((o) => o !== q.answer)) {
      const r = tapAnswer(q, st, a);
      assert.equal(r.ok, false, `${label} q${i + 1}: ${a}`);
      st = r.st;
    }
    assert.equal(answerOf(q), q.answer);
    assert.equal(tapAnswer(q, st, q.answer).ok, true, `${label} q${i + 1}: the answer after every wrong one`);
  }
}

/** Racing two children on their own questions: one taps wrong first (and is out), the other wins. */
function playRace([a, b], label) {
  let st = raceStart(2);
  for (let i = 0; i < ROUND_LEN; i++) {
    const own = [a[i], b[i]];
    const loser = i % 2;
    const wrong = own[loser].options.find((o) => o !== own[loser].answer);
    st = raceTap(st, loser, wrong, own[loser], 0).st;
    if (own[loser].options.length === 2) assert.ok(isOut(st, loser, own[loser]), `${label} q${i + 1}`);
    const r = raceTap(st, 1 - loser, own[1 - loser].answer, own[1 - loser], 2000);
    assert.equal(r.res, 'right', `${label} q${i + 1}`);
    st = raceNext(r.st);
  }
  assert.equal(st.scores[0] + st.scores[1], ROUND_LEN, label);
}

for (const tier of TIER_IDS) {
  for (const more of [false, true]) {
    test(`${tier}${more ? ' (kermis-meer)' : ''}: every menu round and 300 random rounds can be finished, alone, racing and taking turns`, () => {
      const seeds = [...Array.from({ length: ROUNDS_PER_TIER }, (_, r) => [hashSeed(`kermis:${tier}-${r + 1}`), `menu ${r + 1}`]), ...Array.from({ length: 300 }, (_, k) => [(k + 1) * 104729, `seed ${k + 1}`])];
      for (const [seed, name] of seeds) {
        const label = `${tier}${more ? ' more' : ''} ${name}`;
        playCalm(makeRound({ tier, seed, more }), label);
        playCalm(takeTurns(makeRounds({ tier, seed, more, len: ROUND_LEN / 2 })), `${label} turns`);
        const own = makeRounds({ tier, seed, more });
        for (const r of own) playCalm(r, `${label} own`);
        playRace(own, `${label} race`);
      }
    });
  }
}
