// Boerderijgeluiden: every round of every tier can be finished under the game's own rules (AGENTS.md: completability):
// the asked animal is always among the options, so a child who tries them in turn always finds it (with the sound on or
// off: the question is the same, only heard or seen).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIER_IDS, ROUNDS_PER_TIER, fixedRound, makeRound, startQuestion, tryChoice } from '../web/games/geluiden/rules.js';

function play(round) {
  for (const q of round.questions) {
    let st = startQuestion();
    let done = false;
    for (const o of q.options) {
      const r = tryChoice(st, q, o);
      st = r.st;
      if (r.right) {
        done = true;
        break;
      }
    }
    assert.ok(done, JSON.stringify(q));
  }
}

test('every menu round of every tier can be finished', () => {
  for (const tier of TIER_IDS) for (let r = 1; r <= ROUNDS_PER_TIER; r++) play(fixedRound(`${tier}-${r}`));
});

test('400 seeds per tier: every generated round can be finished', () => {
  for (const tier of TIER_IDS) for (let seed = 1; seed <= 400; seed++) play(makeRound({ tier, seed }));
});
