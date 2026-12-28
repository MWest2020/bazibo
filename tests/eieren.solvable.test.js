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

// Wissel (flag 'eieren-wissel'): a child who tries the baskets in turn sorts both halves, before and after the switch.
import { WISSEL, makeSwitchRound, startSwitch, dropSwitch, switchRule, switchDone } from '../web/games/eieren/rules.js';

function playSwitch(round) {
  let sw = startSwitch(round);
  for (const h of [0, 1]) {
    round.halves[h].eggs.forEach((_, k) => {
      for (const b of round.halves[h].baskets) {
        const r = dropSwitch(round, sw, k, b);
        if (r.again && !r.right) continue;
        sw = r.sw;
        if (r.right) return;
      }
      assert.fail(`half ${h}, egg ${k} found no basket`);
    });
    if (h === 0) sw = switchRule(round, sw);
  }
  return switchDone(sw);
}

test('Wissel: every menu round and 400 generated rounds can be finished, before and after the switch', () => {
  for (let r = 1; r <= ROUNDS_PER_TIER; r++) assert.ok(playSwitch(fixedRound(`${WISSEL}-${r}`)));
  for (let seed = 1; seed <= 400; seed++) assert.ok(playSwitch(makeSwitchRound(seed)));
});

// Cijfers (flag 'eieren-cijfers'): a counting child puts the asked number in, however the sign shows it; a numeral or a
// word not yet right gets the dots under it, so a child who cannot read it yet counts them.
import { CIJFERS, CIJFERS_TIER, SHOWS, makeCijfersRound } from '../web/games/eieren/rules.js';

function playCijfers(round) {
  assert.equal(round.counts.length, round.shows.length);
  for (const s of round.shows) assert.ok(SHOWS.includes(s));
  for (const n of round.counts) assert.ok(n >= CIJFERS_TIER.min && n <= NEST);
  return play(round);
}

test('Cijfers: every menu round and 400 generated rounds of each kind (staged, mixed) can be finished', () => {
  for (let r = 1; r <= ROUNDS_PER_TIER; r++) assert.ok(playCijfers(fixedRound(`${CIJFERS}-${r}`)));
  for (const mixed of [false, true]) for (let seed = 1; seed <= 400; seed++) assert.ok(playCijfers(makeCijfersRound(seed, mixed)));
});
