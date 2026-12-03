// Treintje: can a child always finish every puzzle? (Mark, 1 Dec 2026: "de hekjes in treintje is
// niet goed getest. veel zijn nu onmogelijk op te lossen.") The completability proof (AGENTS.md, Hard
// rules): every age's generated puzzles solved over 500 seeds each by check.js, which asks only the
// game's own whyNot (what every finger goes through); a fence across the only way and a fenced-in
// square are caught; the old 8-10 age card with a fence across its own track as a regression; every
// age card a finishable puzzle; every fence drawn on the side its two squares share.
//
// Always finishable from where the child is (Mark, 3 Dec 2026: "treintje op de latere leeftijd heeft
// dezelfde bug met de muurtjes ... games moeten altijd uitspeelbaar zijn"): no puzzle was ever
// unsolvable, but a step the rules allow can leave a track that can never get round, and on the big
// boards with long fences a child could lay 20 more squares before getting stuck, with nothing
// saying so. check.js's goodUpTo (what the game uses) must find exactly the part that can stay, and
// taking the track back there must always lead to the end through the game's own finger rules.
//
// SOLVABLE_SEEDS=5000 npm test (or node --test tests/treintje.solvable.test.js) for a bigger run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasWall, isSolved, whyNot, gridNeighbours, startPath, dragOnto, pressAt, wallKey } from '../web/games/treintje/rules.js';
import { AGE_IDS, makePuzzle, rng } from '../web/games/treintje/generate.js';
import { solve, problems, goodUpTo } from '../web/games/treintje/check.js';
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


const CHECK_SEEDS = Number(process.env.SOLVABLE_SEEDS) || 500;
for (const age of AGE_IDS) {
  test(`${age}: ${CHECK_SEEDS} puzzles, each finished by the checker through the game's own rules, never past a fence`, () => {
    let most = 0;
    for (let i = 0; i < CHECK_SEEDS; i++) {
      // spread over all 32 bits, as the game's crypto seeds are (both sizes of an age come up)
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

// ---------- always finishable from where the child is ----------

/** Can this track still be finished? A plain search with no cuts at all and its own idea of the grid
 *  and the fences (only for the small boards: it is slow), to check goodUpTo's quick search. */
function plainCanFinish(p, path) {
  const n = p.w * p.h;
  const fence = new Set(p.walls.map(([a, b]) => wallKey(a, b)));
  const last = Math.max(...p.nums);
  const used = new Set(path);
  let next = 1;
  for (const i of path) if (p.nums[i]) next = p.nums[i] + 1;
  const go = (end, len, nx) => {
    if (len === n) return p.nums[end] === last;
    const r = Math.floor(end / p.w);
    const c = end % p.w;
    const around = [r > 0 && end - p.w, c < p.w - 1 && end + 1, r < p.h - 1 && end + p.w, c > 0 && end - 1].filter((x) => x !== false);
    for (const j of around) {
      if (used.has(j) || fence.has(wallKey(end, j))) continue;
      const k = p.nums[j];
      if (k && (k !== nx || (k === last && len !== n - 1))) continue;
      used.add(j);
      const ok = go(j, len + 1, k ? nx + 1 : nx);
      used.delete(j);
      if (ok) return true;
    }
    return false;
  };
  return go(path[path.length - 1], path.length, next);
}

/** A child's way of playing: lay track one allowed square at a time, picked at random, until no step
 *  is allowed (stuck) or it is done. Returns every track on the way. */
function childTracks(p, rand) {
  let path = startPath(p);
  const out = [path];
  for (;;) {
    const end = path[path.length - 1];
    const ok = gridNeighbours(p.w, p.h, end).filter((j) => whyNot(p, path, j) === null);
    if (!ok.length) return out;
    path = [...path, ok[Math.floor(rand() * ok.length)]];
    out.push(path);
  }
}

const CHILD_PUZZLES = Math.max(20, Math.round(CHECK_SEEDS / 10));
for (const age of AGE_IDS) {
  test(`${age}: from every track a child can lay (${CHILD_PUZZLES} puzzles), the ring points to where it can still get round, and from there the finger finishes it`, () => {
    let lost = 0;
    let longest = 0;
    for (let i = 0; i < CHILD_PUZZLES; i++) {
      const seed = (Math.imul(i + 101, 2654435761) >>> 0) || 1;
      const p = makePuzzle(age, seed);
      const rand = rng(seed ^ 0x5bd1e995);
      const tracks = childTracks(p, rand);
      let firstLost = -1;
      for (const path of tracks) {
        const k = goodUpTo(p, path);
        assert.notEqual(k, null, `${age} seed ${seed}: the check ran out of budget`);
        // the part that can stay can be finished, one square more cannot
        assert.ok(solve(p, { from: path.slice(0, k) }).path, `${age} seed ${seed}: ${k} squares can stay, but no way on from there`);
        if (k < path.length) {
          assert.equal(solve(p, { from: path.slice(0, k + 1) }).path, null, `${age} seed ${seed}: ${k + 1} squares could stay too`);
          if (firstLost < 0) firstLost = path.length;
        }
      }
      // the last track (stuck, or done): take it back to the ring by a tap on that square, then lay
      // the rest with the finger, square by square, as the game does
      const end = tracks[tracks.length - 1];
      const k = goodUpTo(p, end);
      let path = k < end.length ? pressAt(p, end, end[k - 1]).path : end;
      assert.equal(path.length, k);
      const way = solve(p, { from: path }).path;
      for (const j of way.slice(path.length)) {
        const r = dragOnto(p, path, j);
        assert.equal(r.why, null, `${age} seed ${seed}: the finger cannot lay ${j}`);
        path = r.path;
      }
      assert.ok(isSolved(p, path), `${age} seed ${seed}: not finished after following the ring`);
      if (firstLost >= 0) {
        lost++;
        longest = Math.max(longest, end.length - firstLost);
      }
    }
    console.log(`treintje ${age}: ${lost} of ${CHILD_PUZZLES} random children lost the way; the longest went on ${longest} squares past it (now the ring shows when the finger lets go)`);
  });
}

test('goodUpTo agrees with a plain search with no cuts, on every track of small puzzles', () => {
  for (let i = 0; i < 40; i++) {
    const seed = (Math.imul(i + 3, 2246822519) >>> 0) || 1;
    const p = makePuzzle('a3', seed);
    for (const path of childTracks(p, rng(seed))) {
      const k = goodUpTo(p, path);
      assert.equal(k === path.length, plainCanFinish(p, path), `a3 seed ${seed} track ${path}`);
      if (k < path.length) {
        assert.ok(plainCanFinish(p, path.slice(0, k)));
        assert.ok(!plainCanFinish(p, path.slice(0, k + 1)));
      }
    }
  }
});

test('regression (Mark, 3 Dec 2026): 8-10, seed 1, a wrong second step beside a fence; the ring shows it when the finger lets go', () => {
  const p = makePuzzle('a8', 1);
  assert.equal(p.w, 7);
  assert.deepEqual(p.solution.slice(0, 3), [36, 29, 30]);
  assert.ok(p.walls.some(([a, b]) => wallKey(a, b) === '21-22'));
  // 36 -> 29 -> 22 (up beside the fence 21-22) is allowed, but the track can never get round again
  const wrong = [36, 29, 22];
  assert.equal(whyNot(p, wrong.slice(0, 2), 22), null);
  assert.equal(goodUpTo(p, wrong), 2);
  // before, nothing said so: a child could lay 22 more squares, every one allowed, before being stuck
  let path = wrong;
  for (;;) {
    const ok = gridNeighbours(p.w, p.h, path[path.length - 1]).filter((j) => whyNot(p, path, j) === null);
    if (!ok.length) break;
    path = [...path, ok[0]];
  }
  assert.ok(path.length - wrong.length >= 20, `only ${path.length - wrong.length} more squares`);
  assert.equal(goodUpTo(p, path), 2);
});
