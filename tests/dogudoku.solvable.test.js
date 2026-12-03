// Dogudoku: can every puzzle be finished, and is a child never stuck without knowing? The
// completability proof (AGENTS.md, Hard rules; #146): every puzzle in puzzles.json and
// SOLVABLE_SEEDS random puzzles per size have exactly one solution, the stored one, and are then
// played by taps as the game takes them (4×4: a tap puts a puppy; from 5×5: a cross, then a puppy)
// to the win, and also by following the hints alone.
//
// Always finishable (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): a puppy can break
// no rule and still not be where the solution has it (or a cross can stand on that square); then a
// row, column or colour that still needs a puppy is left without a free square, the board shows no
// clash, and with the hints used up nothing said what to take away. rules.js's stuckMarks (what the
// game rings orange) must be exactly the puppies off the solution and every cross in a shut row,
// column or colour (never only the solution's square), in exactly that position; taking
// those away leaves a board the solution finishes; and a child who only puts puppies where no rule
// is broken always ends at the win or at the ring, never stuck with nothing said.
//
// SOLVABLE_SEEDS=60 node --test tests/dogudoku.solvable.test.js for a bigger run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { conflicts, isSolved, attacked, solve, nextHint, stuckMarks, bushSet, regionGrid } from '../web/games/dogudoku/rules.js';
import { RANDOM_TIERS, randomPuzzle } from '../web/games/dogudoku/generate.js';

const PUZZLES = JSON.parse(readFileSync(new URL('../web/games/dogudoku/puzzles.json', import.meta.url), 'utf8'));
const SEEDS = Number(process.env.SOLVABLE_SEEDS) || 12;
const seedOf = (i) => Math.imul(i + 17, 2654435761) >>> 0 || 1;
const key = (r, c) => `${r},${c}`;

function rand32(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One tap, as the game's cycle() takes it: 4×4 puts or lifts a puppy; from 5×5 empty, cross, puppy, empty. */
function tap(p, marks, r, c) {
  assert.ok(!bushSet(p).has(r * p.n + c), 'a tap on a bush');
  const m = marks.get(key(r, c));
  const next = p.tier === 'tiny' ? (m === 'dog' ? null : 'dog') : !m ? 'cross' : m === 'cross' ? 'dog' : null;
  if (next) marks.set(key(r, c), next);
  else marks.delete(key(r, c));
}
/** Tap until the square shows `want` (null: empty). */
function tapTo(p, marks, r, c, want) {
  for (let k = 0; k < 3 && (marks.get(key(r, c)) || null) !== want; k++) tap(p, marks, r, c);
  assert.equal(marks.get(key(r, c)) || null, want);
}
const dogsOf = (marks) => [...marks].filter(([, v]) => v === 'dog').map(([k]) => k.split(',').map(Number));

let cached = null;
const randoms = () => (cached ||= RANDOM_TIERS.flatMap((t) => Array.from({ length: t.n >= 8 ? Math.max(3, Math.round(SEEDS / 3)) : SEEDS }, (_, k) => randomPuzzle(t.key, seedOf(k)))));

test(`every puzzle in puzzles.json and the random ones per size: one solution, played to the win by taps and by the hints`, () => {
  const all = [...PUZZLES, ...randoms()];
  for (const p of all) {
    const r = solve(p, 2);
    assert.equal(r.count, 1, `${p.id}: ${r.count} solutions`);
    assert.deepEqual(r.solution, p.solution, `${p.id}: another solution than the stored one`);
    const marks = new Map();
    p.solution.forEach((c, row) => tapTo(p, marks, row, c, 'dog'));
    assert.ok(isSolved(p, dogsOf(marks)), `${p.id}: the taps did not finish it`);
    // and by the hints alone, from an empty board
    const h = new Map();
    for (let k = 0; k < p.n * p.n * 3 && !isSolved(p, dogsOf(h)); k++) {
      const hint = nextHint(p, h);
      assert.ok(hint, `${p.id}: no hint`);
      if (hint.to === 'empty') h.delete(key(hint.r, hint.c));
      else h.set(key(hint.r, hint.c), hint.to);
    }
    assert.ok(isSolved(p, dogsOf(h)), `${p.id}: the hints did not finish it`);
  }
  console.log(`dogudoku: ${all.length} puzzles, each one solution, played by taps and by the hints`);
});

/** The ring's promises in one position. */
function checkRing(p, marks, where) {
  const dogs = dogsOf(marks);
  const ring = stuckMarks(p, marks);
  // a row, column or colour that needs a puppy and has no free square: the test's own look
  const regions = regionGrid(p);
  const cells = [...Array(p.n * p.n).keys()].map((i) => [Math.floor(i / p.n), i % p.n]);
  const groups = [
    ...[...Array(p.n).keys()].map((k) => cells.filter(([r]) => r === k)),
    ...[...Array(p.n).keys()].map((k) => cells.filter(([, c]) => c === k)),
    ...(p.tier !== 'tiny' && regions ? [...new Set(regions.flat())].map((g) => cells.filter(([r, c]) => regions[r][c] === g)) : []),
  ];
  const shut = groups.filter((g) => !g.some(([r, c]) => marks.get(key(r, c)) === 'dog') && !g.some(([r, c]) => !marks.get(key(r, c)) && !attacked(p, dogs, r, c)));
  if (isSolved(p, dogs) || conflicts(p, dogs).length || !shut.length) {
    assert.deepEqual(ring, [], `${where}: a ring when nothing is stuck`);
    return ring;
  }
  assert.ok(ring.length, `${where}: stuck with no ring`);
  // the ring: every puppy off the solution, and every cross in a shut row, column or colour
  const want = new Set(dogs.filter(([r, c]) => p.solution[r] !== c).map(([r, c]) => key(r, c)));
  for (const g of shut) for (const [r, c] of g) if (marks.get(key(r, c)) === 'cross') want.add(key(r, c));
  assert.deepEqual(ring.map((m) => key(m.r, m.c)).sort(), [...want].sort(), `${where}: the ring is not the wrong puppies and the shut crosses`);
  for (const m of ring) assert.equal(marks.get(key(m.r, m.c)), m.mark);
  // it holds the cause: every shut unit's solution square is ringed or next to / in line with a ringed puppy
  for (const g of shut) {
    const [r, c] = g.find(([gr, gc]) => p.solution[gr] === gc);
    const wrongDogs = ring.filter((m) => m.mark === 'dog').map((m) => [m.r, m.c]);
    assert.ok(want.has(key(r, c)) || attacked(p, wrongDogs, r, c), `${where}: the ring does not free ${r},${c}`);
  }
  return ring;
}

/** Take the ringed marks away by taps (again while a ring comes back: another shut unit's crosses);
 *  then every puppy left is right, and the solution's puppies finish it. */
function finishFromRing(p, marks, ring, where) {
  for (let round = 0; ring.length; round++) {
    assert.ok(round < p.n * 2, `${where}: the ring keeps coming back`);
    for (const m of ring) tapTo(p, marks, m.r, m.c, null);
    ring = stuckMarks(p, marks);
    for (const m of ring) assert.equal(m.mark, 'cross', `${where}: a wrong puppy left after taking the ring away`);
  }
  p.solution.forEach((c, r) => tapTo(p, marks, r, c, 'dog'));
  // crosses elsewhere may stay: a crossed square is no puppy
  assert.ok(isSolved(p, dogsOf(marks)), `${where}: not finished after taking the ring away`);
}

const PLAYS = Math.max(4, Math.round(SEEDS / 2));
test(`every puzzle, ${PLAYS} children tapping at random (crosses, puppies, clashes, taking away): the ring is exactly right`, () => {
  const tally = {};
  for (const p of [...PUZZLES, ...randoms()]) {
    const t = `${p.n}×${p.n}`;
    tally[t] ||= { games: 0, rings: 0 };
    const open = [...Array(p.n * p.n).keys()].filter((i) => !bushSet(p).has(i)).map((i) => [Math.floor(i / p.n), i % p.n]);
    for (let k = 0; k < PLAYS; k++) {
      const rand = rand32(k * 7919 + (typeof p.id === 'number' ? p.id : p.seed));
      const marks = new Map();
      let rung = false;
      tally[t].games++;
      for (let m = 0; m < p.n * p.n * 2 && !isSolved(p, dogsOf(marks)); m++) {
        // mostly a square where a puppy may go (as a careful child), else any square
        const dogs = dogsOf(marks);
        const fits = open.filter(([r, c]) => !marks.get(key(r, c)) && !attacked(p, dogs, r, c));
        const [r, c] = rand() < 0.7 && fits.length ? fits[Math.floor(rand() * fits.length)] : open[Math.floor(rand() * open.length)];
        tap(p, marks, r, c);
        const ring = checkRing(p, marks, `${p.id} child ${k} tap ${m}`);
        if (ring.length) {
          rung = true;
          if (rand() < 0.4) finishFromRing(p, new Map(marks), ring, `${p.id} child ${k} tap ${m}`);
        }
      }
      if (rung) tally[t].rings++;
    }
  }
  for (const [t, v] of Object.entries(tally)) console.log(`dogudoku ${t}: ${v.rings} of ${v.games} random children got stuck (now the ring)`);
});

test('a child who only puts puppies where no rule is broken always ends at the win or at the ring, never stuck with nothing said', () => {
  for (const p of [...PUZZLES, ...randoms()]) {
    for (let k = 0; k < PLAYS; k++) {
      const rand = rand32(k * 131 + (typeof p.id === 'number' ? p.id : p.seed));
      const marks = new Map();
      for (;;) {
        const dogs = dogsOf(marks);
        if (isSolved(p, dogs)) break;
        const ring = stuckMarks(p, marks);
        if (ring.length) {
          finishFromRing(p, marks, ring, `${p.id} careful ${k}`);
          break;
        }
        const fits = [...Array(p.n * p.n).keys()].map((i) => [Math.floor(i / p.n), i % p.n]).filter(([r, c]) => !marks.get(key(r, c)) && !attacked(p, dogs, r, c));
        assert.ok(fits.length, `${p.id} careful ${k}: no free square and no ring`);
        const [r, c] = fits[Math.floor(rand() * fits.length)];
        // now and then a cross first (5×5 and up), as a child marks a square it thinks is empty
        if (p.tier !== 'tiny' && rand() < 0.2) tapTo(p, marks, r, c, 'cross');
        else tapTo(p, marks, r, c, 'dog');
        assert.equal(conflicts(p, dogsOf(marks)).length, 0);
      }
    }
  }
});

test('regression: a cross on the only free square of a row, all puppies right: the ring is on the cross', () => {
  const p = PUZZLES.find((x) => x.tier === 'small');
  const marks = new Map();
  // every puppy right but the last row's; cross the last row's solution square
  for (let r = 0; r < p.n - 1; r++) tapTo(p, marks, r, p.solution[r], 'dog');
  const last = p.n - 1;
  tapTo(p, marks, last, p.solution[last], 'cross');
  assert.deepEqual(stuckMarks(p, marks), [{ r: last, c: p.solution[last], mark: 'cross' }]);
  tap(p, marks, last, p.solution[last]); // the cross becomes a puppy
  assert.ok(isSolved(p, dogsOf(marks)));
});

test(`review of #182: crossing a whole row rings every cross in it, never only the solution's square`, () => {
  for (const p of PUZZLES.filter((x) => x.tier !== 'tiny')) {
    const marks = new Map();
    for (let c = 0; c < p.n; c++) if (!bushSet(p).has(c)) tapTo(p, marks, 0, c, 'cross');
    const ring = stuckMarks(p, marks);
    const crosses = [...marks.keys()].filter((k) => k.startsWith('0,')).sort();
    assert.ok(crosses.length >= 2, `${p.id}: a row with one free square`);
    assert.deepEqual(ring.map((m) => key(m.r, m.c)).filter((k) => k.startsWith('0,')).sort(), crosses, `${p.id}: the ring points at one square of the row`);
    finishFromRing(p, marks, ring, `${p.id} crossed row`);
  }
});
