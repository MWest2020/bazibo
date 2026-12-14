// Completability (AGENTS.md, Hard rules; #148): every Afval sorteren round can be finished, with the
// release flag afval-meer off and on. Every
// thing of every menu round and of 300 random rounds per tier has exactly one bin among the tier's
// bins that takes it (judge), so a child always has a right answer on screen; and the round is
// played to its end through the game's own choice rule (tryBin), with two wrong bins first on every
// thing, the help glowing on the right one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS } from '../web/games/afval/items.js';
import { ROUNDS_PER_TIER, ROUND_LEN, MAX_TRIES, fixedRound, makeRound, judge, startThing, tryBin } from '../web/games/afval/rules.js';

function playRound(round, de = false) {
  const bins = TIERS[round.tier].bins;
  let done = 0;
  for (const id of round.items) {
    const right = bins.filter((b) => judge(id, b, de).right);
    assert.equal(right.length, 1, `${round.tier}: ${id} has exactly one bin on screen (${right})`);
    let st = startThing();
    for (const b of bins.filter((x) => x !== right[0]).slice(0, MAX_TRIES)) st = tryBin(st, id, b, de).st;
    assert.ok(st.help || bins.length - 1 < MAX_TRIES, `${id}: after ${MAX_TRIES} tries the right bin glows`);
    assert.ok(tryBin(st, id, right[0], de).right, `${id} goes into ${right[0]}`);
    done++;
  }
  return done === ROUND_LEN;
}

// with the release flag afval-meer off (the things of before) and on (more things for 3-5, Mark 5 Dec 2026)
for (const tier of TIER_IDS) for (const more of [false, true]) {
  test(`${tier}${more ? ' (afval-meer)' : ''}: every menu round and 300 random rounds can be finished`, () => {
    for (let n = 1; n <= ROUNDS_PER_TIER; n++) assert.ok(playRound(fixedRound(`${tier}-${n}`, more)), `${tier}-${n}`);
    for (let seed = 1; seed <= 300; seed++) assert.ok(playRound(makeRound({ tier, seed: seed * 104729, more })), `${tier} seed ${seed}`);
  });
}

// the German rule set (afval-de while the app speaks German, #262): the same, by Germany's bins
for (const tier of TIER_IDS) for (const more of [false, true]) {
  test(`${tier}${more ? ' (afval-meer)' : ''} (afval-de): every menu round and 300 random rounds can be finished the German way`, () => {
    for (let n = 1; n <= ROUNDS_PER_TIER; n++) assert.ok(playRound(fixedRound(`${tier}-${n}`, more, true), true), `${tier}-${n}`);
    for (let seed = 1; seed <= 300; seed++) assert.ok(playRound(makeRound({ tier, seed: seed * 104729, more, de: true }), true), `${tier} seed ${seed}`);
  });
}
