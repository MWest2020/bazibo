// Picturedoku: can every puzzle be finished, and is a child never stuck without knowing? The
// completability proof (AGENTS.md, Hard rules; #146): every puzzle in puzzles.json and
// SOLVABLE_SEEDS random puzzles per size have exactly one solution, reached by singles alone (what a
// child can see), and are then laid square by square through the game's own taps (input.js:
// a square, then a picture) to the win.
//
// Always finishable (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): a picture can break
// no rule and still not be the solution's; then the child goes on until a square is left where
// nothing fits, the board shows no clash, and with the hints used up nothing said what to take away.
// rules.js's stuckCells (what the game rings orange) must be exactly the pictures that do not belong,
// in exactly that position; taking those away through the game's own taps leaves a board that
// singles finish; and a child who only lays pictures that fit always ends at the win or at the ring,
// never stuck with nothing said.
//
// SOLVABLE_SEEDS=200 node --test tests/picturedoku.solvable.test.js for a bigger run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse, format, conflicts, candidates, isSolved, solve, solveWithSingles, stuckCells, tierOf } from '../web/games/picturedoku/rules.js';
import { tapCell, tapPicture, tapEraser } from '../web/games/picturedoku/input.js';
import { RANDOM_TIERS, randomPuzzle } from '../web/games/picturedoku/generate.js';

const PUZZLES = JSON.parse(readFileSync(new URL('../web/games/picturedoku/puzzles.json', import.meta.url), 'utf8'));
const SEEDS = Number(process.env.SOLVABLE_SEEDS) || 30;
const seedOf = (i) => Math.imul(i + 11, 2654435761) >>> 0 || 1;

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

/** A board being played, as the game keeps it, and taps on it through input.js. */
function newPlay(p) {
  const board = parse(p.givens);
  return { n: p.n, tier: tierOf(p.n), board, notes: new Array(board.length).fill(0), given: board.map(Boolean), selected: -1, brush: 0, pencil: false };
}
function apply(s, r) {
  for (const [i, v, mask] of r.changes) {
    s.board[i] = v;
    s.notes[i] = mask;
  }
  s.selected = r.selected;
  s.brush = r.brush;
}
/** Square first, then the picture (0: the eraser). */
function put(s, i, v) {
  apply(s, tapCell(s, i));
  apply(s, v ? tapPicture(s, v) : tapEraser(s));
}

const randoms = () => RANDOM_TIERS.flatMap((t) => Array.from({ length: SEEDS }, (_, k) => randomPuzzle(t.key, seedOf(k))));

test(`every puzzle in puzzles.json and ${SEEDS} random ones per size: one solution, reached by singles, laid by taps`, () => {
  // the 60, and the three very easy 4×4 starters of 'picturedoku-4plus' (ids 61-63, 2 to 4 empty squares), shown first
  // in the 4×4 list only while that flag is on: every puzzle a child can be shown, with the flag on or off
  assert.deepEqual(PUZZLES.filter((p) => p.starter).map((p) => p.id), [61, 62, 63]);
  const all = [...PUZZLES, ...randoms()];
  for (const p of all) {
    const r = solve(p.n, p.givens, 2);
    assert.equal(r.count, 1, `${p.id}: ${r.count} solutions`);
    assert.equal(r.solution, p.solution, `${p.id}: another solution than the stored one`);
    assert.ok(solveWithSingles(p.n, p.givens).solved, `${p.id}: singles alone do not finish it`);
    const s = newPlay(p);
    const sol = parse(p.solution);
    for (let i = 0; i < sol.length; i++) if (!s.board[i]) put(s, i, sol[i]);
    assert.ok(isSolved(p, s.board), `${p.id}: the taps did not finish it`);
  }
  console.log(`picturedoku: ${all.length} puzzles, each one solution, laid by taps`);
});

/** The ring's promises in one position. */
function checkRing(p, board, where) {
  const sol = parse(p.solution);
  const ring = stuckCells(p, board);
  const wrong = board.map((v, i) => (v && v !== sol[i] ? i : -1)).filter((i) => i >= 0);
  const clash = conflicts(p.n, board).length > 0;
  const noRoom = board.some((v, i) => !v && candidates(p.n, board, i).length === 0);
  if (isSolved(p, board) || clash || !noRoom) {
    assert.deepEqual(ring, [], `${where}: a ring when nothing is stuck`);
    return ring;
  }
  // stuck: the ring is every picture that does not belong, and never a fixed one
  assert.ok(ring.length, `${where}: stuck with no ring`);
  assert.deepEqual(ring, wrong, `${where}: the ring is not the wrong pictures`);
  for (const i of ring) assert.ok(p.givens[i] === '.', `${where}: a ring on a fixed picture`);
  // each ringed picture alone keeps it stuck: leaving any one there, the solver finds no way
  for (const keep of ring) {
    const b = board.map((v, i) => (ring.includes(i) && i !== keep ? 0 : v));
    assert.equal(solve(p.n, b, 1).count, 0, `${where}: ${keep} could stay`);
  }
  return ring;
}

/** Take the ringed pictures away by taps; then singles finish it, and the taps lay the rest. */
function finishFromRing(p, s, ring, where) {
  for (const i of ring) put(s, i, 0);
  assert.deepEqual(stuckCells(p, s.board), [], `${where}: still a ring after taking them away`);
  const r = solveWithSingles(p.n, s.board);
  assert.ok(r.solved, `${where}: singles do not finish it after taking the ring away`);
}

const PLAYS = Math.max(4, Math.round(SEEDS / 5));
test(`every puzzle, ${PLAYS} children laying pictures at random (some clash, some fit, some taken away): the ring is exactly right`, () => {
  const tally = {};
  for (const p of [...PUZZLES, ...randoms().filter((_, k) => k % 3 === 0)]) {
    const t = tierOf(p.n);
    tally[t] ||= { games: 0, rings: 0, won: 0 };
    for (let k = 0; k < PLAYS; k++) {
      const rand = rand32(k * 977 + String(p.id).length * 31 + (typeof p.id === 'number' ? p.id : p.seed));
      const s = newPlay(p);
      const where = `${p.id} child ${k}`;
      let rung = false;
      tally[t].games++;
      for (let m = 0; m < p.n * p.n * 3 && !isSolved(p, s.board); m++) {
        const free = s.board.map((v, i) => (!s.given[i] ? i : -1)).filter((i) => i >= 0);
        const i = free[Math.floor(rand() * free.length)];
        const x = rand();
        const fits = candidates(p.n, s.board, i);
        // mostly a picture that fits (as a careful child), now and then any picture or the eraser
        const v = x < 0.12 ? 0 : x < 0.25 || !fits.length ? 1 + Math.floor(rand() * p.n) : fits[Math.floor(rand() * fits.length)];
        if (s.board[i] === v) continue;
        put(s, i, v);
        const ring = checkRing(p, s.board, `${where} move ${m}`);
        if (ring.length) {
          rung = true;
          if (rand() < 0.5) {
            finishFromRing(p, { ...s, board: s.board.slice(), notes: s.notes.slice() }, ring, `${where} move ${m}`);
          }
        }
      }
      if (rung) tally[t].rings++;
      if (isSolved(p, s.board)) tally[t].won++;
    }
  }
  for (const [t, v] of Object.entries(tally)) console.log(`picturedoku ${t}: ${v.rings} of ${v.games} random children got stuck (now the ring), ${v.won} won by chance`);
});

test('a child who only lays pictures that fit always ends at the win or at the ring, never stuck with nothing said', () => {
  for (const p of [...PUZZLES, ...randoms().filter((_, k) => k % 3 === 1)]) {
    for (let k = 0; k < PLAYS; k++) {
      const rand = rand32(k * 131 + (typeof p.id === 'number' ? p.id : p.seed));
      const s = newPlay(p);
      for (;;) {
        if (isSolved(p, s.board)) break;
        const ring = stuckCells(p, s.board);
        if (ring.length) {
          finishFromRing(p, s, ring, `${p.id} careful ${k}`);
          break;
        }
        const open = s.board.map((v, i) => (!v ? i : -1)).filter((i) => i >= 0);
        assert.ok(open.length, `${p.id} careful ${k}: a full board, no clash, no win and no ring (${format(s.board)})`);
        const i = open[Math.floor(rand() * open.length)];
        const fits = candidates(p.n, s.board, i);
        assert.ok(fits.length, `${p.id} careful ${k}: nothing fits in ${i} and no ring`);
        put(s, i, fits[Math.floor(rand() * fits.length)]);
        assert.equal(conflicts(p.n, s.board).length, 0);
      }
    }
  }
});

test('regression: free puzzle 3 (4×4), a 4 that breaks no rule in square 1: a square with nothing left, the ring, then the win', () => {
  const p = PUZZLES.find((x) => x.id === 3);
  const s = newPlay(p);
  const sol = parse(p.solution);
  assert.equal(p.givens[1], '.');
  assert.ok(candidates(p.n, s.board, 1).includes(4) && sol[1] !== 4, 'a 4 fits there by the rules and is not the solution');
  put(s, 1, 4);
  assert.deepEqual(conflicts(p.n, s.board), [], 'no clash: before, the game said nothing here');
  assert.ok(s.board.some((v, i) => !v && candidates(p.n, s.board, i).length === 0), 'a square with nothing left');
  assert.deepEqual(stuckCells(p, s.board), [1]);
  finishFromRing(p, s, [1], 'puzzle 3');
  for (let i = 0; i < sol.length; i++) if (!s.board[i]) put(s, i, sol[i]);
  assert.ok(isSolved(p, s.board));
});
