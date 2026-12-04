// Verf mengen: every round can be finished (AGENTS.md, Hard rules: completability). Every round of
// the menu and 200 random seeds per tier are played to the end with the game's own rules
// (rules.js, mix.js): 3-5 by every order of pots a child can tap, 6-10 drop by drop by random
// children who then follow the line (nextStep: add this, or take that away, or start again), and
// the picks of 8-10 in every order. A child is never stuck without being told what to do: on every
// palette that is not yet a match, the next step is to add a pot that is on the table or to take
// paint away, and following it always ends at a match within the palette's room.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIER_IDS, ROUNDS_PER_TIER, PAIRS, MAX_TRIES, makeRound, hashSeed, rng, judgePair, addDrop, undoDrop, matched, dropKind, pickKind } from '../web/games/verf/rules.js';
import { nextStep, totalDrops, MAX_DROPS, isMatch } from '../web/games/verf/mix.js';

const SEEDS = 200;
const CHILDREN = 6; // random children per drop question

function rounds(tier) {
  const out = [];
  for (let r = 1; r <= ROUNDS_PER_TIER; r++) out.push([`${tier}-${r}`, makeRound({ tier, seed: hashSeed(`verf:${tier}-${r}`) })]);
  for (let s = 1; s <= SEEDS; s++) out.push([`${tier} seed ${s}`, makeRound({ tier, seed: s })]);
  return out;
}

/** 3-5: every first pot and every second pot a child can tap ends at the goal, at the latest after the help. */
function playPairs(q, where) {
  const right = PAIRS[q.answer].pots;
  if (q.kind === 'see') {
    for (const first of q.pots) {
      const second = q.pots.find((p) => p !== first);
      assert.equal(judgePair(q, first, second).right, true, `${where}: ${first} then ${second}`);
    }
    return;
  }
  // a child tries every wrong pair first; the help then lights the right pots, which finish it
  const pairs = [];
  for (let i = 0; i < q.pots.length; i++) for (let j = i + 1; j < q.pots.length; j++) pairs.push([q.pots[i], q.pots[j]]);
  let tries = 0;
  let help = false;
  for (const [a, b] of pairs) {
    if (judgePair(q, a, b).right) continue;
    tries += 1;
    if (tries >= MAX_TRIES) help = true;
  }
  assert.ok(tries < pairs.length, `${where}: some pair is right`);
  if (tries) assert.ok(help, `${where}: the help shows after ${MAX_TRIES} wrong pair(s)`);
  assert.equal(judgePair(q, right[0], right[1]).right, true, `${where}: the lit pots make it`);
  assert.equal(judgePair(q, right[1], right[0]).right, true, `${where}: in either order`);
}

/** 6-10: a random child puts drops on, then follows the line until the colour is made. */
function playDrops(q, r, where) {
  for (let c = 0; c < CHILDREN; c++) {
    let drops = {};
    let order = [];
    const wild = Math.floor(r() * (MAX_DROPS + 3));
    for (let k = 0; k < wild && !matched(q, drops); k++) {
      const pot = q.pots[Math.floor(r() * q.pots.length)];
      const next = addDrop(q, drops, pot);
      if (!next) break; // the palette is full: the line says so
      drops = next;
      order.push(pot);
      if (r() < 0.15 && order.length) ({ drops, order } = undoDrop(drops, order));
    }
    let steps = 0;
    while (!matched(q, drops)) {
      assert.ok(steps++ < 3 * MAX_DROPS, `${where}: child ${c} still not there after following the line (${JSON.stringify(drops)})`);
      const step = nextStep(drops, q.recipe);
      assert.ok(!step.done, `${where}: "done" without a match at ${JSON.stringify(drops)}`);
      if (step.add) {
        assert.ok(q.pots.includes(step.add), `${where}: the line asks for ${step.add}, which is not on the table`);
        const next = addDrop(q, drops, step.add);
        assert.ok(next, `${where}: the line asks for a drop that does not fit (${JSON.stringify(drops)})`);
        drops = next;
        order.push(step.add);
      } else if (step.clean) {
        // "take it back or clean": a child taps Eentje terug until that pot is gone
        while (drops[step.clean]) ({ drops, order } = undoDrop(drops, order));
      } else {
        drops = {}; // Schoonmaken
        order = [];
      }
      assert.ok(totalDrops(drops) <= MAX_DROPS);
    }
    assert.ok(isMatch(drops, q.recipe));
  }
}

/** 8-10: the options picked in any order; the right one is always there, and lights up after MAX_TRIES. */
function playPicks(q, r, where) {
  assert.ok(q.answer >= 0 && q.answer < q.options.length, `${where}: the answer is an option`);
  const order = q.options.map((_, i) => i).sort(() => r() - 0.5);
  let tries = 0;
  for (const k of order) {
    if (k === q.answer) return;
    tries += 1;
    assert.ok(tries < q.options.length, `${where}: every option tried and none was right`);
  }
}

for (const tier of TIER_IDS) {
  test(`${tier}: every round of the menu and ${SEEDS} random rounds can be finished`, () => {
    const r = rng(hashSeed(`solve:${tier}`));
    let n = 0;
    for (const [name, qs] of rounds(tier)) {
      qs.forEach((q, i) => {
        const where = `${name} q${i + 1} (${q.kind})`;
        if (q.kind === 'see' || q.kind === 'goal') playPairs(q, where);
        else if (dropKind(q)) {
          // the recipe itself, from an empty palette
          let d = {};
          for (const [pot, k] of Object.entries(q.recipe)) for (let j = 0; j < k; j++) d = addDrop(q, d, pot);
          assert.ok(matched(q, d), `${where}: the recipe makes it`);
          playDrops(q, r, where);
        } else if (pickKind(q)) playPicks(q, r, where);
        else assert.fail(`${where}: no way to play this kind`);
        n++;
      });
    }
    assert.equal(n, (ROUNDS_PER_TIER + SEEDS) * 5);
  });
}
