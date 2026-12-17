// Schuifpuzzel: every shuffle of every age can be finished under its own rules (AGENTS.md: every level can be
// finished). A shuffle is a walk of legal moves from the solved picture; here, for SEEDS seeds per age (every age is
// an endless stream of shuffles, so the generator is the level content):
//   - the board is solvable by the parity rule, never already solved, and the way the game keeps (the light bulb's)
//     slides it to the whole picture by single taps through `slide`, the same function a child's tap uses;
//   - 3 by 3 is solved shortest by the solver, within the age's distance;
//   - random children (taps anywhere, long or short slides) never lose the way: after every move the bulb's way still
//     leads home from where they are, and following it from there finishes the picture.
// SOLVABLE_SEEDS=500 node --test tests/schuif.solvable.test.js for a bigger run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AGES, AGE_IDS, makePuzzle, isSolvable, isSolved, slide, walk, nextWay, afterSteps, rng } from '../web/games/schuif/rules.js';

const SEEDS = Number(process.env.SOLVABLE_SEEDS) || 120;
const CHILDREN = 12;

/** Follow the way by real slides (each one tap of the place), like the bulb's ring asks. */
function follow(tiles, w, way) {
  let b = tiles;
  let k = 0;
  let wy = way;
  while (!isSolved(b) && k < 2000) {
    const p = wy[0];
    const r = slide(b, w, p);
    assert.ok(r && r.steps.length === 1, 'the way names a square next to the gap');
    wy = w === 3 ? nextWay(r.tiles, w, wy) : nextWay(r.tiles, w, afterSteps(wy, b, w, r.steps));
    b = r.tiles;
    k++;
  }
  return { b, k };
}

for (const age of AGE_IDS) {
  test(`${age}: ${SEEDS} shuffles, each solvable and finished by the bulb's way`, () => {
    const { w, h } = AGES[age];
    let longest = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const p = makePuzzle(age, seed * 2654435761);
      assert.ok(isSolvable(p.tiles, w, h), `${age} seed ${seed}`);
      assert.ok(!isSolved(p.tiles));
      assert.ok(isSolved(walk(p.tiles, w, p.way)));
      if (w === 3) assert.ok(p.way.length >= AGES[age].min && p.way.length <= AGES[age].max);
      const { b, k } = follow(p.tiles, w, p.way);
      assert.ok(isSolved(b), `${age} seed ${seed}: the way finished the picture`);
      longest = Math.max(longest, k);
    }
    console.log(`schuif ${age}: ${SEEDS} shuffles finished, the longest way ${longest} taps`);
  });

  test(`${age}: random children never lose the way home`, () => {
    const { w } = AGES[age];
    for (let c = 0; c < CHILDREN; c++) {
      const rand = rng(1000 + c);
      let { tiles, way } = makePuzzle(age, 77 + c * 13);
      for (let m = 0; m < 60; m++) {
        const r = slide(tiles, w, Math.floor(rand() * tiles.length));
        if (!r) continue;
        way = w === 3 ? nextWay(r.tiles, w, way) : nextWay(r.tiles, w, afterSteps(way, tiles, w, r.steps));
        tiles = r.tiles;
        if (isSolved(tiles)) break;
        assert.ok(isSolved(walk(tiles, w, way)), `${age} child ${c} move ${m}`);
      }
      if (!isSolved(tiles)) assert.ok(isSolved(follow(tiles, w, way).b));
    }
  });
}
