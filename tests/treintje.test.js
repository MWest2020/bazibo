// Treintje (Train Tracks): the rules, what a finger means, the track's shape, and the generator
// (200 seeds per age: solvable, exactly one way through, the sizes per age, within the budget), and
// the checker (500 seeds per age solved by check.js through the game's own step rule, the fences
// drawn on the right side, the age cards).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  linked,
  wallKey,
  hasWall,
  neighbours,
  startPath,
  passed,
  nextStation,
  whyNot,
  step,
  cutTo,
  isSolved,
  isValidPath,
  dragOnto,
  dragAlong,
  cellsOnMove,
  cellAt,
  pressAt,
  trackPieces,
  route,
  routeLength,
  pointAt,
} from '../web/games/treintje/rules.js';
import { AGES, AGE_IDS, NODE_BUDGET, PUZZLE_BUDGET, makePuzzle, randomPath, countSolutions, checkPuzzle, rng, placeWalls } from '../web/games/treintje/generate.js';
import { meta } from '../web/games/treintje/meta.js';
import { solve, problems } from '../web/games/treintje/check.js';
import { fenceSvg, AGE_ART, U } from '../web/games/treintje/art.js';
import { sanitizePayload } from '../web/js/transfer.js';

// a 3x3 puzzle with one way through: 0 1 2 / 5 4 3 / 6 7 8 (a snake), stations 1 on 0, 2 on 4, 3 on 8
//   1 . .
//   . 2 .
//   . . 3
const SNAKE = [0, 1, 2, 5, 4, 3, 6, 7, 8];
function snake(walls = []) {
  const nums = new Array(9).fill(0);
  nums[0] = 1;
  nums[4] = 2;
  nums[8] = 3;
  return { w: 3, h: 3, nums, walls, solution: SNAKE };
}

test('neighbours, fences and linked squares', () => {
  const p = snake([[1, 4]]);
  assert.ok(linked(p, 0, 1));
  assert.ok(!linked(p, 2, 3), 'the end of a row is not next to the start of the next');
  assert.ok(!linked(p, 0, 4), 'diagonal');
  assert.ok(hasWall(p, 4, 1) && !linked(p, 1, 4), 'a fence blocks both ways');
  assert.deepEqual(neighbours(p, 4).sort(), [3, 5, 7]);
  assert.deepEqual(neighbours(p, 0).sort(), [1, 3]);
});

test('a step only to a neighbour, never through a fence, never onto track, stations in order', () => {
  const p = snake([[3, 6]]);
  let path = startPath(p);
  assert.deepEqual(path, [0]);
  assert.equal(nextStation(p, path), 2);
  assert.equal(whyNot(p, path, 2), 'far');
  assert.equal(whyNot(p, path, 4), 'far', 'diagonal');
  assert.equal(whyNot(p, path, 0), 'far', 'the end itself');
  assert.equal(whyNot(p, path, 99), 'far');
  path = step(p, path, 1);
  assert.deepEqual(path, [0, 1]);
  assert.equal(whyNot(p, path, 4), null, 'station 2 is next');
  path = step(p, [0, 3], 4);
  assert.deepEqual(path, [0, 3, 4]);
  assert.equal(whyNot(p, [0, 3], 6), 'wall');
  assert.equal(whyNot(p, [0, 1, 2, 5, 4, 3], 4), 'used');
  assert.equal(whyNot(p, [0, 1, 2, 5, 4], 1), 'used');
  // station 3 before station 2: not allowed
  const q = snake();
  q.nums[2] = 2;
  q.nums[4] = 3;
  q.nums[8] = 4;
  assert.equal(whyNot(q, [0, 1], 4), 'order');
  assert.equal(whyNot(q, [0, 1], 2), null);
  assert.equal(whyNot(q, [0, 1, 2, 5], 4), null);
});

test('the last station only as the last square; solved means every square in order', () => {
  const p = snake();
  assert.equal(whyNot(p, [0, 1, 2, 5, 4, 3, 6, 7], 8), null);
  assert.equal(whyNot(p, [0, 1, 4, 5], 8), 'early');
  assert.ok(isSolved(p, SNAKE));
  assert.ok(!isSolved(p, SNAKE.slice(0, 8)));
  assert.ok(isValidPath(p, SNAKE));
  assert.ok(!isValidPath(p, [0, 1, 2, 3]), 'not neighbours');
  assert.ok(!isValidPath(p, [1, 0]), 'must start on station 1');
  assert.equal(passed(p, [0, 1, 4]), 2);
  assert.equal(nextStation(p, SNAKE), 0);
  assert.equal(whyNot(p, SNAKE, 7), 'done');
});

test('dragging: on to a neighbour, back over the track takes it back, anything else does nothing', () => {
  const p = snake();
  let r = dragOnto(p, [0, 1, 2], 5);
  assert.deepEqual(r, { path: [0, 1, 2, 5], why: null });
  r = dragOnto(p, [0, 1, 2, 5], 2);
  assert.deepEqual(r.path, [0, 1, 2], 'back one square');
  r = dragOnto(p, [0, 1, 2, 5], 5);
  assert.deepEqual(r.path, [0, 1, 2, 5], 'the end itself: nothing');
  r = dragOnto(p, [0, 1, 4, 3], 0);
  assert.deepEqual(r, { path: [0, 1, 4, 3], why: 'used' }, 'older track is not taken back by a drag');
  r = dragOnto(p, [0], 4);
  assert.equal(r.why, 'far');
  assert.deepEqual(cutTo([0, 1, 2, 5], 1), [0, 1]);
  assert.deepEqual(cutTo([0, 1], 7), [0, 1]);
});

test('a fast finger walks the squares in between, also across a corner', () => {
  const p = snake();
  assert.deepEqual(dragAlong(p, [0], [1, 2, 5]).path, [0, 1, 2, 5]);
  // across a corner from 2 to 4: through 5 (1 is track), so 2 -> 5 -> 4
  assert.deepEqual(dragAlong(p, [0, 1, 2], [4]).path, [0, 1, 2, 5, 4]);
  // and back across the same corner takes both back
  assert.deepEqual(dragAlong(p, [0, 1, 2, 5, 4], [2]).path, [0, 1, 2]);
  // a blocked square in the middle: the rest is still tried from the end
  // the last station is too early; then 7, across the corner from 5, goes back through 4
  const r = dragAlong(p, [0, 1, 4, 5], [8, 7]);
  assert.deepEqual(r.path, [0, 1, 4, 7]);
  assert.equal(r.why, 'early');
  // a square two away (the finger skipped a whole square's middle): nothing
  assert.deepEqual(dragAlong(p, [0], [2]), { path: [0], why: 'far' });
});

test('a fast move onto station 2 and on to station 4 lays station 2, and then station 3 is next', () => {
  // 4 x 3:  1 2 4 .  /  . . . .  /  . 3 . 5   (the way: 0 1 5 4 8 9 10 6 2 3 7 11)
  const nums = new Array(12).fill(0);
  nums[0] = 1;
  nums[1] = 2;
  nums[9] = 3;
  nums[2] = 4;
  nums[11] = 5;
  const p = { w: 4, h: 3, nums, walls: [] };
  assert.ok(isValidPath(p, [0, 1, 5, 4, 8, 9, 10, 6, 2, 3, 7, 11]));
  assert.equal(nextStation(p, [0]), 2);
  const r = dragAlong(p, [0], cellsOnMove(4, 3, 0.5, 0.5, 2.5, 0.5));
  assert.deepEqual(r, { path: [0, 1], why: 'order' });
  // the line under the board is made from the path after the move (treintje.js): station 3
  assert.equal(nextStation(p, r.path), 3);
});

test('the finger on the board: squares well inside only, pressing on the track takes it back to there', () => {
  assert.equal(cellAt(3, 3, 1.5, 1.5), 4);
  assert.equal(cellAt(3, 3, 1.05, 1.5, 0.18), -1, 'in the margin');
  assert.equal(cellAt(3, 3, -0.1, 1), -1);
  assert.equal(cellAt(3, 3, 3, 1), -1);
  assert.deepEqual(cellsOnMove(3, 3, 0.5, 0.5, 2.5, 0.5), [0, 1, 2]);
  assert.deepEqual(cellsOnMove(3, 3, 0.5, 0.5, 0.5, 0.5), [0]);
  // along the line between two rows nothing flickers
  assert.deepEqual(cellsOnMove(3, 3, 0.5, 1.0, 2.5, 1.0), []);
  const p = snake();
  assert.deepEqual(pressAt(p, [0, 1, 2, 5], 1), { path: [0, 1], grabbed: true, why: null });
  assert.deepEqual(pressAt(p, [0, 1, 2], 5), { path: [0, 1, 2, 5], grabbed: true, why: null });
  assert.deepEqual(pressAt(p, [0, 1, 2], 7), { path: [0, 1, 2], grabbed: false, why: 'far' });
  assert.deepEqual(pressAt(p, [0], -1), { path: [0], grabbed: false, why: null });
});

test('the track pieces and the route the train rides', () => {
  const p = snake();
  assert.deepEqual(trackPieces(p, [0, 1, 4]).map((x) => x.sides), [['e'], ['w', 's'], ['n']]);
  assert.deepEqual(trackPieces(p, [0]).map((x) => x.sides), [[]]);
  const segs = route(3, SNAKE);
  assert.equal(segs.length, 9);
  assert.deepEqual(segs.map((s) => s.kind), ['line', 'line', 'arc', 'arc', 'line', 'arc', 'arc', 'line', 'line']);
  // every segment starts where the one before ended
  for (let k = 1; k < segs.length; k++) {
    assert.ok(Math.abs(segs[k].x0 - segs[k - 1].x1) < 1e-9 && Math.abs(segs[k].y0 - segs[k - 1].y1) < 1e-9, `gap before segment ${k}`);
  }
  const len = routeLength(segs);
  assert.ok(Math.abs(len - (0.5 + 1 + Math.PI / 4 + Math.PI / 4 + 1 + Math.PI / 4 + Math.PI / 4 + 1 + 0.5)) < 1e-9);
  assert.deepEqual([pointAt(segs, 0).x, pointAt(segs, 0).y], [0.5, 0.5]);
  const end = pointAt(segs, len + 5);
  assert.ok(Math.abs(end.x - 2.5) < 1e-9 && Math.abs(end.y - 2.5) < 1e-9, 'clamped to the last square');
  // the way stays on the track and the heading is a unit vector
  for (let s = 0; s <= len; s += 0.05) {
    const q = pointAt(segs, s);
    assert.ok(q.x >= 0.5 - 1e-9 && q.x <= 2.5 + 1e-9 && q.y >= 0.5 - 1e-9 && q.y <= 2.5 + 1e-9);
    assert.ok(Math.abs(Math.hypot(q.dx, q.dy) - 1) < 1e-9);
  }
  assert.deepEqual(route(3, [0]), []);
});

test('a random path goes through every square once, one step at a time', () => {
  for (const [w, h] of [[4, 4], [5, 5], [6, 6], [7, 7], [3, 4]]) {
    for (let s = 1; s <= 20; s++) {
      const path = randomPath(w, h, rng(s * 7919));
      assert.equal(new Set(path).size, w * h);
      for (let k = 1; k < path.length; k++) assert.ok(linked({ w, h, walls: [] }, path[k - 1], path[k]));
    }
  }
});

test('the solver counts the ways through', () => {
  // only stations 1 and 3 on the 3x3: several ways (e.g. the snake by rows or by columns)
  const p = snake();
  p.nums[4] = 0;
  p.nums[8] = 2;
  assert.equal(countSolutions(p).count, 2);
  assert.equal(countSolutions(snake()).count, 2, 'the snake by rows and by columns');
  const one = snake();
  one.nums[2] = 2;
  one.nums[4] = 3;
  one.nums[8] = 4;
  const r1 = countSolutions(one);
  assert.equal(r1.count, 1);
  assert.deepEqual(r1.first, SNAKE);
  // a fence that blocks the only way: none
  one.walls = [[4, 5]];
  assert.equal(countSolutions(one).count, 0);
  // the node budget: a search that runs out is "not proven unique"
  const big = { w: 7, h: 7, nums: new Array(49).fill(0), walls: [] };
  big.nums[0] = 1;
  big.nums[48] = 2;
  const r = countSolutions(big, { budget: 50 });
  assert.equal(r.count, 2);
});

const SEEDS = 200;
const seedOf = (i) => (Math.imul(i + 1, 2654435761) >>> 0) || 1;

for (const age of AGE_IDS) {
  test(`${age}: 200 puzzles, each solvable with exactly one way through, the age's size, in time`, () => {
    const times = [];
    const stations = {};
    for (let i = 0; i < SEEDS; i++) {
      const seed = seedOf(i);
      const a = performance.now();
      const p = makePuzzle(age, seed);
      times.push(performance.now() - a);
      assert.ok(AGES[age].sizes.some(([w, h, f]) => w === p.w && h === p.h && p.walls.length <= f), `${age} seed ${seed}: ${p.w}x${p.h} with ${p.walls.length} fences`);
      assert.ok(isSolved(p, p.solution), `${age} seed ${seed}: the solution breaks the rules`);
      assert.ok(checkPuzzle(p), `${age} seed ${seed}: not exactly one way through`);
      for (const [a2, b2] of p.walls) assert.ok(linked({ w: p.w, h: p.h, walls: [] }, a2, b2), 'a fence between neighbours');
      const k = Math.max(...p.nums);
      assert.ok(k >= Math.min(AGES[age].keep, p.w * p.h) && k <= p.w * p.h, `${age} seed ${seed}: ${k} stations`);
      stations[k] = (stations[k] || 0) + 1;
      assert.ok(p.nodes <= PUZZLE_BUDGET + NODE_BUDGET, `${age} seed ${seed}: searched ${p.nodes} nodes`);
      assert.deepEqual(makePuzzle(age, seed), p, 'the same seed gives the same puzzle');
    }
    times.sort((a, b) => a - b);
    const median = times[SEEDS / 2];
    const max = times[SEEDS - 1];
    console.log(`treintje ${age}: median ${median.toFixed(1)} ms, max ${max.toFixed(1)} ms; stations ${JSON.stringify(stations)}`);
    // phones are about 10x slower than this machine; the game makes them in a worker, one ahead
    assert.ok(median < 30, `${age}: median ${median.toFixed(1)} ms`);
    assert.ok(max < 400, `${age}: max ${max.toFixed(1)} ms`);
    if (age === 'a3') assert.ok(Object.keys(stations).every((k) => k <= 6), 'small children: at most 6 stations on 4x4');
    if (age === 'a8') assert.ok(Object.keys(stations).every((k) => k <= 14), 'older children: few stations');
  });
}

/** The walls of a puzzle: its fence pieces grouped into straight runs along one grid line. */
function wallRuns(w, walls) {
  const key = ([a, b]) => `${a}-${b}`;
  const set = new Map(walls.map((x) => [key(x), x]));
  const seen = new Set();
  const runs = [];
  for (const x of walls) {
    if (seen.has(key(x))) continue;
    const step = x[1] === x[0] + 1 ? w : 1; // a side between columns runs down, one between rows runs right
    let [a, b] = x;
    while (set.has(`${a - step}-${b - step}`) && (step === w || Math.floor((a - 1) / w) === Math.floor(a / w))) [a, b] = [a - step, b - step];
    let len = 0;
    while (set.has(`${a}-${b}`)) {
      seen.add(`${a}-${b}`);
      len++;
      if (step === 1 && Math.floor((a + 1) / w) !== Math.floor(a / w)) break;
      [a, b] = [a + step, b + step];
    }
    runs.push(len);
  }
  return runs;
}

test('trains need walls (Mark, 1 Dec 2026): every age has fences, straight walls up to its length, never on the way through', () => {
  for (const age of AGE_IDS) {
    const lens = {};
    for (let i = 0; i < SEEDS; i++) {
      const seed = seedOf(i);
      const p = makePuzzle(age, seed);
      const want = AGES[age].sizes.find(([w, h]) => w === p.w && h === p.h)[2];
      assert.equal(p.walls.length, want, `${age} seed ${seed}: ${p.walls.length} fences, want ${want}`);
      const on = new Set();
      for (let k = 1; k < p.solution.length; k++) on.add(wallKey(p.solution[k - 1], p.solution[k]));
      const per = new Map();
      for (const [a, b] of p.walls) {
        assert.ok(a < b && linked({ w: p.w, h: p.h, walls: [] }, a, b), `${age} seed ${seed}: a fence between neighbours ${a}-${b}`);
        assert.ok(!on.has(wallKey(a, b)), `${age} seed ${seed}: a fence on the way through`);
        for (const c of [a, b]) per.set(c, (per.get(c) || 0) + 1);
      }
      for (const [c, k] of per) assert.equal(k, 1, `${age} seed ${seed}: square ${c} borders ${k} fences`);
      const runs = wallRuns(p.w, p.walls);
      assert.equal(runs.reduce((x, y) => x + y, 0), p.walls.length);
      for (const r of runs) {
        assert.ok(r >= 1 && r <= AGES[age].wallLen, `${age} seed ${seed}: a wall of ${r}`);
        lens[r] = (lens[r] || 0) + 1;
      }
    }
    // the older ages really get longer walls now and then
    if (AGES[age].wallLen > 1) assert.ok(lens[2] > 0, `${age}: no wall of two (${JSON.stringify(lens)})`);
    if (AGES[age].wallLen > 2) assert.ok(lens[3] > 0, `${age}: no wall of three (${JSON.stringify(lens)})`);
  }
});

test('placeWalls: straight runs along one line, never across the railway, never two on a square', () => {
  // a 4x4 snake: every side between rows except the turns is free
  const snake4 = [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12];
  for (let seed = 1; seed <= 50; seed++) {
    const walls = placeWalls(4, 4, snake4, 4, 3, rng(seed));
    assert.ok(walls.length >= 1 && walls.length <= 4);
    for (const [a, b] of walls) assert.equal(b - a, 4, 'only sides between rows are free in a row-by-row snake');
    for (const r of wallRuns(4, walls)) assert.ok(r <= 3);
  }
  assert.deepEqual(placeWalls(4, 4, snake4, 0, 3, rng(1)), []);
});

test('a finger never lays track through a fence: a drag across it stops at the fence and says why', () => {
  const p = snake([[1, 2]]); // a fence between squares 1 and 2 (the snake goes 0 1 2: blocked)
  let r = dragAlong(p, [0, 1], [2]);
  assert.deepEqual(r.path, [0, 1]);
  assert.equal(r.why, 'wall');
  r = pressAt(p, [0, 1], 2);
  assert.deepEqual(r.path, [0, 1]);
  assert.equal(r.why, 'wall');
  // across a corner: the side square behind a fence is skipped, the other side is taken
  const q = snake([[1, 4]]);
  r = dragAlong(q, [0, 1], [5]); // 1 -> 5 is a corner via 2 (free) or 4 (fenced)
  assert.deepEqual(r.path, [0, 1, 2, 5]);
});

test('free: ages 3-5; 6-7 and 8-10 in the full version', () => {
  assert.equal(meta.group, 'puzzles');
  assert.ok(!meta.isLocked({ age: 'a3' }, false));
  assert.ok(meta.isLocked({ age: 'a6' }, false));
  assert.ok(meta.isLocked({ age: 'a8' }, false));
  for (const age of AGE_IDS) assert.ok(!meta.isLocked({ age }, true));
});

test('what is saved travels with Voortgang overzetten, and nothing odd gets through', () => {
  const out = sanitizePayload(
    JSON.parse('{"games":{"treintje":{"random":{"a3":12,"a6":3,"a8":-1,"__proto__":4},"howSeen":{"a3":true,"a6":"yes"},"lastAge":"a6","junk":{"deep":{"er":1}}}}}'),
  );
  assert.deepEqual(out.games.treintje.random, { a3: 12, a6: 3 });
  assert.deepEqual(out.games.treintje.howSeen, { a3: true });
  assert.equal(out.games.treintje.lastAge, 'a6');
  assert.deepEqual(out.games.treintje.junk, { }, 'a nested object loses its inner objects');
});

// ---------- can a child always finish? (Mark, 1 Dec 2026: "veel zijn nu onmogelijk op te lossen") ----------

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
