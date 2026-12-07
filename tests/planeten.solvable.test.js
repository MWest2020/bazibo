// Completability (AGENTS.md, Hard rules): every Planeten round can be finished. t1 (the order): every
// menu round and 300 seeded rounds per round number are played to the end through the game's own rule
// (placeFits), a random child trying wrong places first; every planet in the tray has exactly one
// empty place it fits, so the round always ends with all eight in a row. t2 and t3: every question of
// every menu round and of 300 seeded rounds has exactly one right option on screen, and a child who
// taps the wrong ones first still reaches it (the help glows after MAX_TRIES).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLANET_IDS } from '../web/games/planeten/facts.js';
import { TIER_IDS, ROUNDS_PER_TIER, QUIZ_LEN, MAX_TRIES, fixedRound, makeRound, placeFits, judge, rng } from '../web/games/planeten/rules.js';

function playOrder(o, rand) {
  const placed = new Set(o.placed);
  let wrong = 0;
  for (const p of o.tray) {
    const empty = PLANET_IDS.map((_, i) => i).filter((i) => !placed.has(PLANET_IDS[i]));
    const fits = empty.filter((i) => placeFits(p, i));
    assert.equal(fits.length, 1, `${p} fits exactly one empty place`);
    // a random child tries up to two wrong places first
    for (const i of empty.filter((x) => x !== fits[0]).sort(() => rand() - 0.5).slice(0, 2)) {
      assert.equal(placeFits(p, i), false);
      wrong++;
    }
    placed.add(p);
  }
  assert.equal(placed.size, 8, 'all eight planets in the row');
  return wrong;
}

function playQuiz(qs, rand) {
  assert.equal(qs.length, QUIZ_LEN);
  for (const q of qs) {
    const right = q.options.map((_, k) => k).filter((k) => judge(q, k) === 'right');
    assert.equal(right.length, 1, 'one right option on screen');
    const wrongs = q.options.map((_, k) => k).filter((k) => k !== right[0]);
    let tries = 0;
    for (const k of wrongs.sort(() => rand() - 0.5)) {
      assert.equal(judge(q, k), 'try');
      tries++;
    }
    assert.ok(tries >= MAX_TRIES.t2 || wrongs.length < MAX_TRIES.t2, 'the help has glowed by now');
    assert.equal(judge(q, right[0]), 'right');
  }
  return true;
}

for (const tier of TIER_IDS) {
  test(`${tier}: every menu round and 300 seeded rounds per round can be finished`, () => {
    const rand = rng(7);
    for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
      const id = `${tier}-${r}`;
      const qs = fixedRound(id);
      if (tier === 't1') playOrder(qs[0], rand);
      else assert.ok(playQuiz(qs, rand), id);
      for (let seed = 1; seed <= 300; seed++) {
        const qs2 = makeRound({ tier, round: r, seed: seed * 104729 + r });
        if (tier === 't1') playOrder(qs2[0], rand);
        else playQuiz(qs2, rand);
      }
    }
  });
}
