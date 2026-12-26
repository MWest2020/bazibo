// Eieren rapen: every round of every tier can be finished under the game's own rules (AGENTS.md: completability).
// A child who tries the baskets in turn sorts every egg; a counting child puts the asked number from the nest in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIER_IDS, ROUNDS_PER_TIER, NEST, fixedRound, makeRound, startSort, dropEgg, sorted, countRight } from '../web/games/eieren/rules.js';

function play(round) {
  if (round.kind === 'count') {
    for (const n of round.counts) {
      assert.ok(n <= NEST);
      assert.equal(countRight(n, n), true);
    }
    return true;
  }
  let st = startSort(round);
  round.eggs.forEach((_, k) => {
    for (const b of round.baskets) {
      const r = dropEgg(round, st, k, b);
      st = r.st;
      if (r.right) return;
    }
    assert.fail(`egg ${k} found no basket`);
  });
  return sorted(st);
}

test('every menu round of every tier can be finished', () => {
  for (const tier of TIER_IDS) for (let r = 1; r <= ROUNDS_PER_TIER; r++) assert.ok(play(fixedRound(`${tier}-${r}`)));
});

test('400 seeds per tier: every generated round can be finished', () => {
  for (const tier of TIER_IDS) for (let seed = 1; seed <= 400; seed++) assert.ok(play(makeRound({ tier, seed })));
});
