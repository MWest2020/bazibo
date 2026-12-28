// Boerderijgeluiden: every round of the set can be finished under the game's own rules (AGENTS.md: completability):
// the asked animal is always among the options, so a child who tries them in turn always finds it (with the sound on or
// off: the question is the same, only heard or seen).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROUND_IDS, fixedRound, makeSet, startQuestion, tryChoice } from '../web/games/geluiden/rules.js';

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

test('every round of the menu set can be finished', () => {
  for (const id of ROUND_IDS) play(fixedRound(id));
});

test('400 seeds: every round of every generated set can be finished', () => {
  for (let seed = 1; seed <= 400; seed++) for (const round of makeSet({ seed })) play(round);
});
