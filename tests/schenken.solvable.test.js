// Completability (AGENTS.md, Hard rules; #148): every Limonade level can be poured to the end. Every
// menu level and 300 random seeds per tier are solved with no node budget, and the way found is then
// played through the game's own tap rule (tapGlass: pick up, then pour), ending with every glass
// done. A level the generator could not prove would throw, never ship.
//
// Always finishable from where the child is (Mark, 3 Dec 2026: "limonade op latere leeftijden is ook
// niet uit te spelen"): no level was ever unsolvable, but with six to eight kinds and two empty
// glasses a pour the rules allow can leave no way to the end, while pours stay possible, so a child
// pours on and on. rules.js's stepsBack (what the game uses) must say exactly how many undos lead
// back to a position that can be finished, and from there the taps finish it.
//
// SOLVABLE_SEEDS=3000 node --test tests/schenken.solvable.test.js for a bigger run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, LEVELS_PER_TIER, levelFor, randomLevel, RANDOM_EASY, makeLevel, solve, tapGlass, pour, isSolved, canPour, glassDone, minMoves, stepsBack, canFinish, rng } from '../web/games/schenken/rules.js';

/** Play a way through by taps, as a child does: a tap on the glass to pour from, a tap on the one to pour into. */
function playByTaps(level, moves) {
  let gs = level.glasses.map((g) => g.slice());
  for (const [a, b] of moves) {
    let r = tapGlass(gs, level.cap, null, a);
    assert.equal(r.sel, a, `the glass ${a} is picked up`);
    r = tapGlass(gs, level.cap, r.sel, b);
    assert.deepEqual(r.pour, [a, b], `a tap on ${b} pours`);
    gs = pour(gs, a, b, level.cap).glasses;
  }
  return isSolved(gs, level.cap);
}

const SEEDS = Number(process.env.SOLVABLE_SEEDS) || 300;

for (const tier of TIER_IDS) {
  test(`${tier}: every menu level can be finished by taps`, () => {
    for (let n = 1; n <= LEVELS_PER_TIER; n++) {
      const lv = levelFor(`${tier}-${n}`);
      const r = solve(lv.glasses, lv.cap, Infinity);
      assert.ok(r.moves, `${tier}-${n} has a way through`);
      assert.ok(playByTaps(lv, r.moves), `${tier}-${n} is finished by its way, tap by tap`);
    }
  });
  test(`${tier}: ${SEEDS} generated levels can be finished by taps`, () => {
    const t = TIERS[tier];
    for (let seed = 1; seed <= SEEDS; seed++) {
      const lv = makeLevel({ colours: t.colours[seed % LEVELS_PER_TIER], cap: t.cap, empty: t.empty, seed: seed * 7919 });
      const r = solve(lv.glasses, lv.cap, Infinity);
      assert.ok(r.moves && playByTaps(lv, r.moves), `${tier} seed ${seed}`);
    }
  });
  // Willekeurig per age ('schenken-willekeurig'): the random levels the cards pour, 3-5 never longer than its menu's first nine
  test(`${tier}: ${SEEDS} random levels (Willekeurig) can be finished by taps`, () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const lv = randomLevel(tier, seed * 104729);
      const r = solve(lv.glasses, lv.cap, Infinity);
      assert.ok(r.moves && playByTaps(lv, r.moves), `${tier} random seed ${seed}`);
      if (RANDOM_EASY[tier] !== undefined) assert.ok(minMoves(lv.glasses, lv.cap) <= RANDOM_EASY[tier], `${tier} random seed ${seed}: longer than the menu`);
    }
  });
}

/** Every pour a child can make here (never from a finished glass, which the game does not pick up). */
function pours(gs, cap) {
  const out = [];
  for (let a = 0; a < gs.length; a++) for (let b = 0; b < gs.length; b++) if (!glassDone(gs[a], cap) && canPour(gs, a, b, cap)) out.push([a, b]);
  return out;
}

const PLAYS = Math.max(10, Math.round(SEEDS / 15));
for (const tier of TIER_IDS) {
  test(`${tier}: every menu level, ${PLAYS} children pouring at random: the undo count always leads back to a way through`, () => {
    let lost = 0;
    let games = 0;
    for (let n = 1; n <= LEVELS_PER_TIER; n++) {
      const lv = levelFor(`${tier}-${n}`);
      for (let g = 0; g < PLAYS; g++) {
        const rand = rng(n * 1000 + g + 1);
        let gs = lv.glasses.map((x) => x.slice());
        const history = [];
        let wasLost = false;
        games++;
        for (let m = 0; m < 40 && !isSolved(gs, lv.cap); m++) {
          const list = pours(gs, lv.cap);
          if (!list.length) break;
          const [a, b] = list[Math.floor(rand() * list.length)];
          history.push(gs);
          gs = pour(gs, a, b, lv.cap).glasses;
          const k = stepsBack(history, gs, lv.cap);
          assert.notEqual(k, null, `${tier}-${n}: the check ran out of budget`);
          const back = k ? history[history.length - k] : gs;
          assert.ok(solve(back, lv.cap, Infinity).moves, `${tier}-${n}: ${k} undos do not lead to a way through`);
          if (k) {
            wasLost = true;
            // one undo fewer is not enough (checked by the other search, breadth first)
            const fewer = k === 1 ? gs : history[history.length - k + 1];
            assert.equal(minMoves(fewer, lv.cap), null, `${tier}-${n}: ${k - 1} undos would do`);
          }
        }
        if (wasLost) lost++;
      }
    }
    console.log(`schenken ${tier}: ${lost} of ${games} random children reached a position with no way through (now the undo button glows)`);
  });
}

test('regression (Mark, 3 Dec 2026): 8-10 level 8, three allowed pours and nothing can be poured any more', () => {
  const lv = levelFor('t3-8');
  let gs = lv.glasses.map((x) => x.slice());
  const history = [];
  for (const [a, b] of [[3, 8], [6, 9], [1, 3]]) {
    assert.ok(canPour(gs, a, b, lv.cap));
    history.push(gs);
    gs = pour(gs, a, b, lv.cap).glasses;
  }
  assert.equal(canFinish(gs, lv.cap), false);
  // both empty glasses hold one layer each and every pour is refused; before, the game only said
  // "Daar zit een andere limonade bovenop" for every tap, never that the undo was the way out
  assert.deepEqual(pours(gs, lv.cap), []);
  const k = stepsBack(history, gs, lv.cap);
  assert.ok(k >= 1 && k <= 3);
  assert.ok(solve(history[history.length - k], lv.cap, Infinity).moves);
});

test('stepsBack: 0 at the start and when it can still be finished', () => {
  const lv = levelFor('t2-1');
  assert.equal(stepsBack([], lv.glasses, lv.cap), 0);
  const once = pour(lv.glasses, 0, 4, lv.cap).glasses;
  assert.equal(stepsBack([lv.glasses], once, lv.cap), canFinish(once, lv.cap) ? 0 : 1);
});
