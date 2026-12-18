// Groeitegels (Grow Tiles): every board can be finished (AGENTS.md, "every level can be finished").
// - 3-5 is never stuck: thousands of children who slide at random always have a slide that moves something, after
//   every new tile, until the flower with 8 dots grows (the gentle new tile of rules.js).
// - Every age reaches its goal: a helper who slides the way rules.js `hint` says, and takes a step back (Stap terug,
//   always there) when the board is full, reaches the goal on every seed tried, under the game's own rules (the new
//   tile after a step back and another slide is the one the game itself would grow).
// SOLVABLE_SEEDS=500 node --test tests/groei.solvable.test.js for a bigger run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, DIRS, newGame, move, movesNow, canMove, stuck, hint, judge } from '../web/games/groei/rules.js';
import { rng } from '../web/games/mollen/rules.js';

const SEEDS = Number(process.env.SOLVABLE_SEEDS) || 0;
const PER_TIER = { a3: SEEDS || 400, a6: SEEDS || 120, a8: SEEDS || 40 };

test('3-5: a child sliding at random is never stuck and always grows the flower', () => {
  let slides = 0;
  const PLAYS = SEEDS || 2000;
  for (let seed = 1; seed <= PLAYS; seed++) {
    const r = rng(seed * 104729);
    let st = newGame('a3', seed * 7919);
    let k = 0;
    while (!st.done) {
      assert.ok(canMove(st) && !stuck(st), `seed ${seed}: stuck after ${k} slides`);
      const d = DIRS[Math.floor(r() * 4)];
      st = move(st, d).st;
      k++;
      assert.ok(k < 5000, `seed ${seed}: no end`);
    }
    slides += st.slides;
  }
  console.log(`groei a3: ${PLAYS} random children grew the flower, ${(slides / PLAYS).toFixed(0)} slides on average, never stuck`);
});

/** The helper with Stap terug: the hint first, the other slides when a way runs into a full board (depth first, the
 *  states before kept like the game's own history). Returns the finished state or null within the budget. */
function finish(st0, budget = 200000) {
  const stack = [{ st: st0, tried: new Set() }];
  let steps = 0;
  let backs = 0;
  while (stack.length && steps < budget) {
    const top = stack[stack.length - 1];
    if (top.st.done) return { st: top.st, backs };
    const order = [hint(top.st), ...movesNow(top.st).sort((a, b) => judge(move(top.st, b).st) - judge(move(top.st, a).st))].filter((d, i, a) => d && a.indexOf(d) === i && !top.tried.has(d));
    if (!order.length) {
      stack.pop(); // Stap terug
      backs++;
      continue;
    }
    top.tried.add(order[0]);
    stack.push({ st: move(top.st, order[0]).st, tried: new Set() });
    steps++;
  }
  return null;
}

for (const tier of TIER_IDS) {
  test(`${tier}: every board reaches its goal (${PER_TIER[tier]} seeds), taking steps back where needed`, () => {
    let backs = 0;
    let slides = 0;
    let hard = 0;
    for (let seed = 1; seed <= PER_TIER[tier]; seed++) {
      const out = finish(newGame(tier, seed * 7919));
      assert.ok(out, `${tier} seed ${seed}: the goal was not reached`);
      assert.ok(out.st.cells.some((c) => c && c.s === TIERS[tier].goal));
      backs += out.backs;
      if (out.backs) hard++;
      slides += out.st.slides;
    }
    console.log(`groei ${tier}: ${PER_TIER[tier]} boards to the goal, ${(slides / PER_TIER[tier]).toFixed(0)} slides on average, ${hard} needed a step back (${backs} in all)`);
  });
}
