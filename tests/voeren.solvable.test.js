// Dieren voeren: every round of every tier can be finished under the game's own rules (AGENTS.md: completability).
// A child who picks the right food (or animal) at once, one who tries every option in turn, and a counting child who
// puts exactly the asked number in: each finishes every question; and over many seeds a random round can be finished.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIER_IDS } from '../web/games/voeren/data.js';
import { ROUNDS_PER_TIER, ROUND_LEN, fixedRound, makeRound, tryChoice, startQuestion, judgeCount } from '../web/games/voeren/rules.js';

function play(round, tryAll) {
  for (const q of round.questions) {
    if (q.kind === 'count') {
      const trough = [];
      for (const u of q.pile) if (u === q.unit && trough.length < q.n) trough.push(u);
      assert.equal(judgeCount(q, trough).right, true);
      continue;
    }
    let st = startQuestion();
    let done = false;
    for (const o of tryAll ? q.options : q.options.filter((x) => tryChoice(startQuestion(), q, x).right)) {
      const r = tryChoice(st, q, o);
      st = r.st;
      if (r.right) {
        done = true;
        break;
      }
    }
    assert.ok(done, JSON.stringify(q));
  }
  return round.questions.length;
}

test('every menu round of every tier can be finished, also by trying every option in turn', () => {
  for (const tier of TIER_IDS) for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
    const round = fixedRound(`${tier}-${r}`);
    assert.equal(play(round, false), ROUND_LEN);
    assert.equal(play(round, true), ROUND_LEN);
  }
});

test('400 seeds per tier: every generated round can be finished', () => {
  for (const tier of TIER_IDS) for (let seed = 1; seed <= 400; seed++) play(makeRound({ tier, seed }), seed % 2 === 0);
});
