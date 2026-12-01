// Treintje: can a child always finish every puzzle? (Mark, 1 Dec 2026: "de hekjes in treintje is
// niet goed getest. veel zijn nu onmogelijk op te lossen.") The completability proof (AGENTS.md, Hard
// rules): every age's generated puzzles solved over 500 seeds each by check.js, which asks only the
// game's own whyNot (what every finger goes through); a fence across the only way and a fenced-in
// square are caught; the old 8-10 age card with a fence across its own track as a regression; every
// age card a finishable puzzle; every fence drawn on the side its two squares share.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasWall, isSolved } from '../web/games/treintje/rules.js';
import { AGE_IDS, makePuzzle } from '../web/games/treintje/generate.js';
import { solve, problems } from '../web/games/treintje/check.js';
import { fenceSvg, AGE_ART, U } from '../web/games/treintje/art.js';

// a 3x3 puzzle with one way through: 0 1 2 / 5 4 3 / 6 7 8 (a snake), stations 1 on 0, 2 on 4, 3 on 8
const SNAKE = [0, 1, 2, 5, 4, 3, 6, 7, 8];
function snake(walls = []) {
  const nums = new Array(9).fill(0);
  nums[0] = 1;
  nums[4] = 2;
  nums[8] = 3;
  return { w: 3, h: 3, nums, walls, solution: SNAKE };
}
const seedOf = (i) => (Math.imul(i + 1, 2654435761) >>> 0) || 1;


const CHECK_SEEDS = 500;
for (const age of AGE_IDS) {
  test(`${age}: ${CHECK_SEEDS} puzzles, each finished by the checker through the game's own rules, never past a fence`, () => {
    let most = 0;
    for (let i = 0; i < CHECK_SEEDS; i++) {
      const seed = (Math.imul(i + 7, 2246822519) >>> 0) || 1;
      const p = makePuzzle(age, seed);
      assert.deepEqual(problems(p), [], `${age} seed ${seed}`);
      // the checker does not look at the solution: it searches with whyNot, as a finger lays track
      const r = solve({ w: p.w, h: p.h, nums: p.nums, walls: p.walls });
      assert.ok(!r.out, `${age} seed ${seed}: the checker ran out after ${r.nodes} steps`);
      assert.ok(r.path, `${age} seed ${seed}: no way through`);
      assert.ok(isSolved(p, r.path), `${age} seed ${seed}: the way found does not finish the puzzle`);
      for (let k = 1; k < r.path.length; k++) assert.ok(!hasWall(p, r.path[k - 1], r.path[k]), `${age} seed ${seed}: through a fence`);
      // there is one way only, so the checker finds the generator's own railway
      assert.deepEqual(r.path, p.solution, `${age} seed ${seed}: another way than the generator's`);
      most = Math.max(most, r.nodes);
    }
    console.log(`treintje ${age}: ${CHECK_SEEDS} puzzles checked, the longest search ${most} steps`);
  });
}

test('the checker finds no way when a fence shuts the only one, and says what is wrong', () => {
  // the 3x3 with four stations has one way only (the snake); a fence across it leaves none
  const one = snake([[4, 5]]);
  one.nums[2] = 2;
  one.nums[4] = 3;
  one.nums[8] = 4;
  assert.equal(solve(one).path, null);
  assert.deepEqual(problems(one), ['fence 4-5 is across the railway', 'the solution cannot step from 5 to 4 (wall)']);
  const open = { ...one, walls: [] }; // a new object: rules.js remembers each puzzle's fences
  assert.deepEqual(solve(open).path, SNAKE);
  assert.deepEqual(problems(open), []);
  // a square fenced in on both open sides (the corner 2) can never be passed
  const shut = snake([[1, 2], [2, 5]]);
  assert.equal(solve(shut).path, null);
  assert.ok(problems(shut).includes('square 2 is fenced in'));
  assert.ok(problems(snake([[0, 5]])).includes('fence 0-5 is not between neighbours'));
  // a fence beside the railway changes nothing
  assert.deepEqual(problems(snake([[1, 4]])), []);
  assert.ok(solve(snake([[1, 4]])).path);
});

test('regression: the 8-10 age card once had a fence across its own track (9-13); every card is a finished puzzle now', () => {
  const asPuzzle = ({ w, h, path, stations, fences }) => {
    const nums = new Array(w * h).fill(0);
    stations.forEach((i, k) => (nums[i] = k + 1));
    return { w, h, nums, walls: fences, solution: path };
  };
  const before = asPuzzle({ w: 4, h: 4, path: [0, 1, 2, 3, 7, 6, 5, 4, 8, 12, 13, 9, 10, 14, 15, 11], stations: [0, 5, 11], fences: [[9, 13], [6, 10]] });
  assert.ok(problems(before).includes('fence 9-13 is across the railway'));
  for (const age of AGE_IDS) {
    const p = asPuzzle(AGE_ART[age]);
    assert.deepEqual(problems(p), [], `the ${age} card`);
    assert.ok(solve(p).path, `the ${age} card`);
  }
});

test('a fence is drawn on the side between its two squares, and only there', () => {
  const centre = (w, i) => [((i % w) + 0.5) * U, (Math.floor(i / w) + 0.5) * U];
  for (const age of AGE_IDS) {
    for (let i = 0; i < 60; i++) {
      const p = makePuzzle(age, seedOf(i));
      for (const [a, b] of p.walls) {
        const svg = fenceSvg(p.w, a, b);
        assert.ok(svg.includes(`data-wall="${Math.min(a, b)}-${Math.max(a, b)}"`));
        const [x0, y0, x1, y1] = svg.match(/d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/).slice(1).map(Number);
        const [ax, ay] = centre(p.w, a);
        const [bx, by] = centre(p.w, b);
        // the fence's middle is the middle of the side the two squares share, it stands across the
        // way from a to b and covers most of that side, and it is the same for (b, a)
        assert.deepEqual([(x0 + x1) / 2, (y0 + y1) / 2], [(ax + bx) / 2, (ay + by) / 2], `${age} fence ${a}-${b}`);
        assert.equal((x1 - x0) * (bx - ax) + (y1 - y0) * (by - ay), 0, `${age} fence ${a}-${b} along the way`);
        assert.ok(Math.hypot(x1 - x0, y1 - y0) >= 0.8 * U);
        assert.equal(fenceSvg(p.w, b, a), svg);
      }
    }
  }
});
