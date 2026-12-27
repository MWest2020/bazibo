// Moestuin: every round of every tier can be finished under the game's own rules (AGENTS.md: completability): a child
// who tries every choice in turn finishes every step, and every step's answer is among the choices shown.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, VEGGIES, ROUND_LEN, TOOLS, fixedRound, makeRound, startStep, choose } from '../web/games/moestuin/rules.js';

function play(round) {
  let n = 0;
  for (const s of round.steps) {
    const options = s.kind === 'tool' ? TOOLS : s.kind === 'bed' ? s.beds.map((_, k) => k) : s.shown;
    let st = startStep();
    let finished = false;
    for (let guard = 0; guard < 40 && !finished; guard++) {
      for (const o of options) {
        const r = choose(s, st, o);
        st = r.st;
        if (r.done) {
          finished = true;
          break;
        }
        if (r.right) break; // the next card: start trying again from the first
      }
    }
    assert.ok(finished, JSON.stringify(s));
    n++;
  }
  return n;
}

test('every menu round of every tier can be finished by trying the choices in turn', () => {
  for (const tier of TIER_IDS) for (let r = 1; r <= TIERS[tier].rounds; r++) assert.equal(play(fixedRound(`${tier}-${r}`)), ROUND_LEN);
});

test('400 seeds per tier: every generated round can be finished', () => {
  for (const tier of TIER_IDS) for (let seed = 1; seed <= 400; seed++) {
    assert.equal(play(makeRound({ tier, seed })), ROUND_LEN);
    if (tier === 'm1') for (const veg of VEGGIES) assert.equal(play(makeRound({ tier, seed, veg })), ROUND_LEN);
  }
});
