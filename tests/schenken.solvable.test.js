// Completability (AGENTS.md, Hard rules; #148): every Limonade level can be poured to the end. Every
// menu level and 300 random seeds per tier are solved with no node budget, and the way found is then
// played through the game's own tap rule (tapGlass: pick up, then pour), ending with every glass
// done. A level the generator could not prove would throw, never ship.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, TIER_IDS, LEVELS_PER_TIER, levelFor, makeLevel, solve, tapGlass, pour, isSolved } from '../web/games/schenken/rules.js';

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

for (const tier of TIER_IDS) {
  test(`${tier}: every menu level can be finished by taps`, () => {
    for (let n = 1; n <= LEVELS_PER_TIER; n++) {
      const lv = levelFor(`${tier}-${n}`);
      const r = solve(lv.glasses, lv.cap, Infinity);
      assert.ok(r.moves, `${tier}-${n} has a way through`);
      assert.ok(playByTaps(lv, r.moves), `${tier}-${n} is finished by its way, tap by tap`);
    }
  });
  test(`${tier}: 300 generated levels can be finished by taps`, () => {
    const t = TIERS[tier];
    for (let seed = 1; seed <= 300; seed++) {
      const lv = makeLevel({ colours: t.colours[seed % LEVELS_PER_TIER], cap: t.cap, empty: t.empty, seed: seed * 7919 });
      const r = solve(lv.glasses, lv.cap, Infinity);
      assert.ok(r.moves && playByTaps(lv, r.moves), `${tier} seed ${seed}`);
    }
  });
}
