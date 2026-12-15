#!/usr/bin/env node
// Code's menu puzzles (id `codeer`; Mark, 15 Dec 2026: "Bazibo Code!"): makes the 48 puzzles of the four sets and
// writes them to web/games/codeer/puzzles.js, with the fewest cards that finish each one (min), the places in the row
// (slots) and one way that does it (the solver's, for the footprints and "Zo kan het"). The output is the same every
// run (fixed seeds).
//
//   node tools/gen-codeer.mjs
//
// The sets (SETS in rules.js):
//   t1 Volgorde (3-5): arrows only, one apple, 3x3 then 4x4, the way from 1 to 6 cards; from 3 cards on it turns.
//   t2 Appels rapen (5-7): arrows only, two or three apples, 4x4 then 5x5, 5 to 10 cards.
//   t3 Herhalen (6-8): arrows and Herhaal. Made from a way with repeats; kept only when Herhaal is needed: the row has
//      min + 1 places and arrows alone need at least two more than that. Every other one needs a Herhaal of two cards.
//   t4 Als-dan (8-10): arrows, Herhaal and the jump card; puddles lie on every way (no way without jumping), Herhaal
//      is needed as in t3 from puzzle 3 on (the first two bring in the jump card), and from puzzle 4 on the solver's way has a jump card that jumps in one round and looks
//      (nothing to jump) in another: the "als" matters.
// Every puzzle: the start never on an apple, no two puzzles the same, and the fewest cards never fewer than the puzzle
// before in its set. tests/codeer.solvable.test.js checks all of it again with the solver.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SETS, SET_IDS, PUZZLES_PER_SET, DIRS, ARROWS, HOP, LOOP_COUNTS, parseBoard, solve, run, isLoop } from '../web/games/codeer/rules.js';

const OUT = fileURLToPath(new URL('../web/games/codeer/puzzles.js', import.meta.url));

function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pickOf = (rand, xs) => xs[Math.floor(rand() * xs.length)];

/** An empty garden h x w as an array of arrays of '.'. */
const empty = (h, w) => Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
const rowsOf = (g) => g.map((row) => row.join(''));

/** The plan of each set: per puzzle its size, apples, hedges and the fewest cards wanted. */
const PLAN = {
  t1: { size: (n) => (n <= 3 ? [3, 3] : [4, 4]), apples: () => 1, hedges: [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3], min: [1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6] },
  t2: { size: (n) => (n <= 4 ? [4, 4] : [5, 5]), apples: (n) => (n <= 6 ? 2 : 3), hedges: [2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5], min: [5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10] },
  t3: { size: (n) => (n <= 6 ? [5, 5] : [6, 6]), apples: (n) => (n <= 9 ? 1 : 2), hedges: [1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5], min: [2, 2, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6] },
  t4: { size: (n) => (n <= 4 ? [5, 5] : [6, 6]), apples: (n) => (n <= 9 ? 1 : 2), hedges: [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6], min: [3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7] },
};

const LIMIT = 16;

/** t1 and t2: a random garden, kept when its fewest cards are the ones wanted. */
function randomGarden(rand, set, n) {
  const p = PLAN[set];
  const [h, w] = p.size(n);
  const g = empty(h, w);
  const free = () => {
    for (;;) {
      const r = Math.floor(rand() * h);
      const c = Math.floor(rand() * w);
      if (g[r][c] === '.') return [r, c];
    }
  };
  const [sr, sc] = free();
  g[sr][sc] = 'S';
  for (let k = 0; k < p.apples(n); k++) {
    const [r, c] = free();
    g[r][c] = 'A';
  }
  for (let k = 0; k < p.hedges[n - 1]; k++) {
    const [r, c] = free();
    g[r][c] = '#';
  }
  return rowsOf(g);
}

/** A random way with repeats (t3, and with jump cards t4) laid out on an empty garden: the rows, or null. */
function wayGarden(rand, set, n) {
  const p = PLAN[set];
  const [h, w] = p.size(n);
  const hop = set === 't4';
  const g = empty(h, w);
  const sr = Math.floor(rand() * h);
  const sc = Math.floor(rand() * w);
  g[sr][sc] = 'S';
  const used = new Set([sr * w + sc]);
  let r = sr;
  let c = sc;
  let f = 'R';
  const path = [];
  const parts = 1 + Math.floor(rand() * 3);
  let jumps = 0;
  let looks = 0;
  const streams = []; // the puddles jumped over, with the way of the jump
  const stepTo = (d) => {
    const [dr, dc] = DIRS[d];
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nc < 0 || nr >= h || nc >= w || used.has(nr * w + nc) || g[nr][nc] !== '.') return false;
    r = nr;
    c = nc;
    f = d;
    used.add(r * w + c);
    path.push([r, c]);
    return true;
  };
  const hopHere = (wantJump) => {
    const [dr, dc] = DIRS[f];
    const ar = r + dr;
    const ac = c + dc;
    const inside = (y, x) => y >= 0 && x >= 0 && y < h && x < w;
    if (wantJump) {
      const lr = r + 2 * dr;
      const lc = c + 2 * dc;
      if (!inside(ar, ac) || !inside(lr, lc) || used.has(ar * w + ac) || used.has(lr * w + lc) || g[ar][ac] !== '.' || g[lr][lc] !== '.') return false;
      g[ar][ac] = 'P';
      used.add(ar * w + ac);
      streams.push([ar, ac, dr, dc]);
      r = lr;
      c = lc;
      used.add(r * w + c);
      path.push([r, c]);
      jumps++;
      return true;
    }
    if (inside(ar, ac) && g[ar][ac] === 'P') return false;
    looks++;
    return true;
  };
  for (let k = 0; k < parts; k++) {
    const kind = rand();
    if (kind < 0.25 && k) {
      if (!stepTo(pickOf(rand, ARROWS))) return null;
      continue;
    }
    const count = pickOf(rand, LOOP_COUNTS);
    const len = rand() < 0.5 ? 1 : 2;
    const body = [];
    for (let j = 0; j < len; j++) body.push(pickOf(rand, ARROWS));
    if (len === 2 && body[0] === body[1]) continue;
    if (hop && rand() < 0.7) body.push(HOP);
    for (let i = 0; i < count; i++) {
      for (const x of body) {
        if (x === HOP) {
          if (!hopHere(rand() < 0.5)) return null;
        } else if (!stepTo(x)) return null;
      }
    }
  }
  if (path.length < 2) return null;
  if (hop && (!jumps || (!looks && n > 2))) return null;
  // the apples: the last square, and for two apples one on the way
  const [er, ec] = path[path.length - 1];
  g[er][ec] = 'A';
  if (p.apples(n) === 2) {
    const mid = path[Math.floor(path.length / 2) - 1];
    if (!mid || g[mid[0]][mid[1]] !== '.') return null;
    g[mid[0]][mid[1]] = 'A';
  }
  // t4: most puddles are part of a little stream across the garden (more puddles beside them, across the way of the
  // jump), so going round is harder
  if (hop) {
    for (const [pr, pc, dr, dc] of streams) {
      if (rand() < 0.3) continue;
      for (const sgn of [1, -1]) {
        let y = pr + sgn * dc;
        let x = pc + sgn * dr;
        while (y >= 0 && x >= 0 && y < h && x < w && g[y][x] === '.' && !used.has(y * w + x)) {
          g[y][x] = 'P';
          y += sgn * dc;
          x += sgn * dr;
        }
      }
    }
  }
  // hedges off the way; in t4 first beside the puddles, so a way round them is less likely
  const spots = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y][x] === '.' && !used.has(y * w + x)) spots.push([y, x]);
  let left = p.hedges[n - 1];
  if (hop) {
    for (let y = 0; y < h && left > 0; y++)
      for (let x = 0; x < w && left > 0; x++) {
        if (g[y][x] !== 'P') continue;
        for (const [dy, dx] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const yy = y + dy;
          const xx = x + dx;
          if (left > 0 && yy >= 0 && xx >= 0 && yy < h && xx < w && g[yy][xx] === '.' && !used.has(yy * w + xx) && rand() < 0.6) {
            g[yy][xx] = '#';
            left--;
          }
        }
      }
  }
  while (left > 0 && spots.length) {
    const k = Math.floor(rand() * spots.length);
    const [y, x] = spots.splice(k, 1)[0];
    if (g[y][x] !== '.') continue;
    g[y][x] = '#';
    left--;
  }
  return rowsOf(g);
}

/** Does the solver's way use a jump card that jumps in one round and looks in another? */
function jumpCardMatters(board, program) {
  const seen = new Map();
  for (const s of run(board, program).steps) {
    if (s.at.length !== 2) continue;
    const it = program[s.at[0]];
    if (!isLoop(it) || it.body[s.at[1]] !== HOP) continue;
    const k = s.at.join(',');
    const v = seen.get(k) || new Set();
    v.add(s.kind);
    seen.set(k, v);
  }
  return [...seen.values()].some((v) => v.has('jump') && v.has('look'));
}

const hasLongLoop = (program) => program.some((it) => isLoop(it) && it.body.filter((x) => x !== HOP).length >= 2);

/** One puzzle of `set` number n, or null for this seed. */
function tryPuzzle(set, n, seed) {
  const rand = rng(seed);
  const p = PLAN[set];
  const want = p.min[n - 1];
  const rows = set === 't1' || set === 't2' ? randomGarden(rand, set, n) : wayGarden(rand, set, n);
  if (!rows) return null;
  const board = parseBoard(rows);
  const cards = SETS[set].cards.slice();
  const best = solve(board, { cards, limit: want });
  if (!best || best.min !== want) return null;
  if (set === 't1' && want >= 3 && new Set(best.program).size < 2) return null; // from 3 cards on the way turns
  if (set === 't1' || set === 't2') return { rows, min: best.min, slots: best.min + 2, way: best.program };
  const slots = best.min + 1;
  const noLoop = solve(board, { cards: cards.filter((x) => x !== 'loop'), limit: slots + 1 });
  if (noLoop && noLoop.min < best.min + 2 && !(set === 't4' && n <= 2)) return null; // Herhaal must be needed (not in the first two jump puzzles)
  if (set === 't3' && n >= 5 && n % 2 === 1 && !hasLongLoop(best.program)) return null;
  if (set === 't4') {
    if (solve(board, { cards: ['arrows', 'loop'], limit: LIMIT })) return null; // no way without jumping
    if (n >= 4 && !jumpCardMatters(board, best.program)) return null;
  }
  return { rows, min: best.min, slots, way: best.program };
}

export function makePuzzles({ log = () => {} } = {}) {
  const out = {};
  for (const set of SET_IDS) {
    const seen = new Set();
    const list = [];
    for (let n = 1; n <= PUZZLES_PER_SET; n++) {
      let found = null;
      for (let k = 0; k < 200000 && !found; k++) {
        const pz = tryPuzzle(set, n, (set.charCodeAt(1) * 1000003 + n * 7919 + k * 104729) >>> 0);
        if (pz && !seen.has(pz.rows.join('/'))) found = pz;
      }
      if (!found) throw new Error(`codeer: no puzzle for ${set}-${n}`);
      seen.add(found.rows.join('/'));
      list.push(found);
      log(`${set}-${n}: ${found.rows.join('/')} min ${found.min} slots ${found.slots} way ${JSON.stringify(found.way)}`);
    }
    out[set] = list;
  }
  return out;
}

/** puzzles.js as text. */
export function puzzlesModule(puzzles) {
  const item = (it) => (isLoop(it) ? `{ n: ${it.n}, body: [${it.body.map((x) => `'${x}'`).join(', ')}] }` : `'${it}'`);
  const body = SET_IDS.map(
    (set) =>
      `  ${set}: [\n${puzzles[set]
        .map((p) => `    { rows: [${p.rows.map((r) => `'${r}'`).join(', ')}], min: ${p.min}, slots: ${p.slots}, way: [${p.way.map(item).join(', ')}] },`)
        .join('\n')}\n  ],`,
  );
  return `// Code's menu puzzles, written by tools/gen-codeer.mjs (do not edit by hand). Per set, in order: the garden (S
// Egeltje, A an apple, # a hedge, P a puddle, . grass), the fewest cards that finish it (min), the places in the row
// (slots) and one way with that many cards (way). tests/codeer.solvable.test.js checks every one with the solver.
export const PUZZLES = {
${body.join('\n')}
};
`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const t0 = Date.now();
  const puzzles = makePuzzles({ log: (s) => console.log(s) });
  writeFileSync(OUT, puzzlesModule(puzzles));
  console.log(`wrote ${OUT} in ${((Date.now() - t0) / 1000).toFixed(1)} s (${Object.values(puzzles).flat().length} puzzles)`);
}
