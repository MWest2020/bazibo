// Groeitegels (Grow Tiles): the rules, pure and tested (tests/groei.test.js, tests/groei.solvable.test.js).
// A square board of tiles; a slide moves every tile as far as it goes in one direction, and two tiles of the same
// stage that meet become one tile of the next stage (a tile merges once per slide). After every slide that moved
// something, one new tile of stage 1 grows on an empty square (stage 2 now and then from 6). A tile's stage is a
// number of dots for 3-5 (stage s shows 2^(s-1) dots: 1, 2, 4, 8) and the same number as a numeral from 6.
// The round is done when a tile reaches the tier's goal.
//
// Calm and finishable (AGENTS.md):
// - The new tile goes, when it can, where a slide is still possible afterwards (`spawn`).
// - 3-5 is never stuck: if the last empty square would leave no slide, the new tile is given the stage of one of
//   its neighbours, so two tiles can always meet (proved in tests/groei.solvable.test.js).
// - Every slide can be taken back (`undo` in groei.js keeps every state); the random source is part of the state,
//   so a slide taken back and done again grows the same tile, and another slide may grow another.
// - From 6 the board can fill up; then the game shows a calm card with a glowing Stap terug, never an end.
// - Vrij spelen (`FREE_ID`; Mark, 19 Dec 2026: "moet ook een vrije modus hebben die oneindig doorgaat"): 4 by 4 with
//   numbers and no goal. It never gets stuck: when a new tile on the last empty square would leave no slide, no tile
//   grows that time (the square stays empty, so a tile can always slide into it). No present of a big tile (3-5's
//   rule would hand out ever bigger ones on a full board), so the numbers grow only by the child's own merges.
//   Proved in tests/groei.solvable.test.js.
// No clock, no score: stars count only the steps taken back from 6 (3-5 always gets three).

export const DIRS = Object.freeze(['up', 'down', 'left', 'right']);
export const TIER_IDS = Object.freeze(['a3', 'a6', 'a8']);
/** Vrij spelen: not an age (TIER_IDS stays the three ages), a board with no goal that never gets stuck. */
export const FREE_ID = 'vrij';
/** size: squares per side; goal: the stage to reach; pips: dots instead of numbers; two: the chance that a new
 *  tile starts at stage 2; gentle: the never-stuck rule. */
export const TIERS = Object.freeze({
  a3: Object.freeze({ size: 3, goal: 4, pips: true, two: 0, gentle: true }),
  a6: Object.freeze({ size: 4, goal: 7, pips: false, two: 0.1, gentle: false }),
  a8: Object.freeze({ size: 4, goal: 9, pips: false, two: 0.1, gentle: false }),
  vrij: Object.freeze({ size: 4, goal: Infinity, pips: false, two: 0.1, gentle: false, endless: true }),
});

/** What a stage shows: 1, 2, 4, 8, ... (dots for 3-5, the numeral from 6). */
export const valueOf = (stage) => 2 ** (stage - 1);

/** Stars: 3-5 always 3; from 6 three with no step taken back, two with up to three, one with more. */
export function starsFor(tier, undos) {
  if (tier === 'a3') return 3;
  return undos === 0 ? 3 : undos <= 3 ? 2 : 1;
}

/** One step of the random source (mulberry32): [next state, a number in 0..1). Pure, so it lives in the state. */
export function step(a) {
  const n = (a + 0x6d2b79f5) >>> 0;
  let t = n;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [n, ((t ^ (t >>> 14)) >>> 0) / 4294967296];
}

/** The indexes of one line, in the order tiles travel (the first is where they pile up). */
export function lines(size, dir) {
  const out = [];
  for (let k = 0; k < size; k++) {
    const line = [];
    for (let j = 0; j < size; j++) {
      if (dir === 'left') line.push(k * size + j);
      else if (dir === 'right') line.push(k * size + (size - 1 - j));
      else if (dir === 'up') line.push(j * size + k);
      else line.push((size - 1 - j) * size + k);
    }
    out.push(line);
  }
  return out;
}

const neighbours = (size, i) => {
  const r = Math.floor(i / size);
  const c = i % size;
  const out = [];
  if (r > 0) out.push(i - size);
  if (r < size - 1) out.push(i + size);
  if (c > 0) out.push(i - 1);
  if (c < size - 1) out.push(i + 1);
  return out;
};

/** Can any slide move something? (an empty square, or two equal tiles side by side) */
export function canMoveCells(cells, size) {
  for (let i = 0; i < cells.length; i++) {
    if (!cells[i]) return true;
    for (const j of neighbours(size, i)) if (cells[j] && cells[j].s === cells[i].s) return true;
  }
  return false;
}
export const canMove = (st) => canMoveCells(st.cells, st.size);
export const stuck = (st) => !st.done && !canMove(st);
/** The highest stage on the board. */
export const best = (st) => st.cells.reduce((m, c) => (c && c.s > m ? c.s : m), 0);

/** Slide the cells (no new tile): { cells, moved, moves: [{id, from, to}], merges: [{id, gone, to, s}] }. */
export function slideCells(cells, size, dir) {
  const out = new Array(cells.length).fill(null);
  const moves = [];
  const merges = [];
  let moved = false;
  for (const line of lines(size, dir)) {
    let put = 0; // the next free place in this line
    let last = null; // the tile at put-1, if it may still merge: { at, tile }
    for (const from of line) {
      const tile = cells[from];
      if (!tile) continue;
      if (last && last.tile.s === tile.s) {
        const to = line[last.at];
        const grown = { id: last.tile.id, s: tile.s + 1 };
        out[to] = grown;
        merges.push({ id: last.tile.id, gone: tile.id, to, s: grown.s });
        moves.push({ id: tile.id, from, to });
        moved = true;
        last = null;
        continue;
      }
      const to = line[put];
      out[to] = tile;
      if (to !== from) moved = true;
      moves.push({ id: tile.id, from, to });
      last = { at: put, tile };
      put++;
    }
  }
  return { cells: out, moved, moves, merges };
}

/** Grow one new tile on an empty square: where a slide stays possible if it can; for a gentle tier on the last
 *  square, with a neighbour's stage if a stage-1 tile there would leave no slide; for an endless tier (Vrij spelen)
 *  no tile at all then (at -1: the square stays empty). Returns { cells, at, r, nextId }. */
export function spawn(cells, size, tier, r, nextId) {
  const empties = [];
  for (let i = 0; i < cells.length; i++) if (!cells[i]) empties.push(i);
  if (!empties.length) return { cells, at: -1, r, nextId };
  let x;
  [r, x] = step(r);
  let s = x < TIERS[tier].two ? 2 : 1;
  const fits = (i, stage) => {
    const c = cells.slice();
    c[i] = { id: 0, s: stage };
    return canMoveCells(c, size);
  };
  let good = empties.filter((i) => fits(i, s));
  if (!good.length && TIERS[tier].endless && s > 1) {
    s = 1;
    good = empties.filter((i) => fits(i, s));
  }
  if (!good.length && TIERS[tier].endless) return { cells, at: -1, r, nextId };
  const pool = good.length ? good : empties;
  [r, x] = step(r);
  const at = pool[Math.floor(x * pool.length)];
  if (!good.length && TIERS[tier].gentle) {
    // the last empty square, and a new tile there would leave no slide: give it a neighbour's stage (the lowest)
    const ns = neighbours(size, at).map((j) => cells[j].s);
    s = Math.min(...ns);
  }
  const out = cells.slice();
  out[at] = { id: nextId, s };
  return { cells: out, at, r, nextId: nextId + 1 };
}

/** A new round: two tiles of stage 1 on an empty board. */
export function newGame(tier, seed) {
  const { size } = TIERS[tier];
  let cells = new Array(size * size).fill(null);
  let r = seed >>> 0 || 1;
  let nextId = 1;
  for (let k = 0; k < 2; k++) {
    const sp = spawn(cells, size, tier, r, nextId);
    ({ cells, r, nextId } = sp);
    // the first two tiles start at stage 1 always
    cells[sp.at] = { id: cells[sp.at].id, s: 1 };
  }
  return Object.freeze({ tier, size, cells: Object.freeze(cells), r, nextId, slides: 0, done: false });
}

/** One slide: { st, moved, moves, merges, at (the new tile's square, -1 if none) }. A slide that moves nothing
 *  changes nothing (moved false, the same state). */
export function move(st, dir) {
  if (st.done || !DIRS.includes(dir)) return { st, moved: false, moves: [], merges: [], at: -1 };
  const sl = slideCells(st.cells, st.size, dir);
  if (!sl.moved) return { st, moved: false, moves: [], merges: [], at: -1 };
  const goal = TIERS[st.tier].goal;
  const done = sl.cells.some((c) => c && c.s >= goal);
  let cells = sl.cells;
  let r = st.r;
  let nextId = st.nextId;
  let at = -1;
  if (!done) ({ cells, r, nextId, at } = spawn(sl.cells, st.size, st.tier, st.r, st.nextId)); // no new tile after the goal
  const next = Object.freeze({ ...st, cells: Object.freeze(cells), r, nextId, slides: st.slides + 1, done });
  return { st: next, moved: true, moves: sl.moves, merges: sl.merges, at };
}

/** The slides that would move something now. */
export const movesNow = (st) => (st.done ? [] : DIRS.filter((d) => slideCells(st.cells, st.size, d).moved));

/** A simple helper's choice (the light bulb and the tests): the slide that keeps the biggest tile in a corner, the
 *  board in order and the most empty squares, looking one slide ahead. Null when nothing moves. */
export function hint(st) {
  let bestDir = null;
  let bestScore = -Infinity;
  for (const d of movesNow(st)) {
    const r = move(st, d);
    let score = judge(r.st);
    const later = movesNow(r.st);
    if (r.st.done) score += 1e9;
    else if (!later.length) score -= 1e8;
    else score += Math.max(...later.map((d2) => judge(slideCells(r.st.cells, r.st.size, d2).cells, r.st.size))) * 0.5;
    if (score > bestScore) {
      bestScore = score;
      bestDir = d;
    }
  }
  return bestDir;
}

const CORNER_ORDER = (size) => {
  // a snake from the bottom-left corner: the biggest tiles are kept there
  const out = [];
  for (let row = size - 1; row >= 0; row--) {
    const cols = [...Array(size).keys()];
    if ((size - 1 - row) % 2) cols.reverse();
    for (const c of cols) out.push(row * size + c);
  }
  return out;
};

/** How good a board looks to the helper: empty squares, equal neighbours and big tiles along the snake. */
export function judge(cellsOrSt, sizeArg) {
  const cells = Array.isArray(cellsOrSt) ? cellsOrSt : cellsOrSt.cells;
  const size = sizeArg || (Array.isArray(cellsOrSt) ? Math.round(Math.sqrt(cells.length)) : cellsOrSt.size);
  let empty = 0;
  let pairs = 0;
  for (let i = 0; i < cells.length; i++) {
    if (!cells[i]) {
      empty++;
      continue;
    }
    for (const j of neighbours(size, i)) if (j > i && cells[j] && cells[j].s === cells[i].s) pairs++;
  }
  let snake = 0;
  const order = CORNER_ORDER(size);
  let w = 1;
  for (const i of order) {
    if (cells[i]) snake += 4 ** cells[i].s * w;
    w *= 0.5;
  }
  return snake + empty * 40 + pairs * 20;
}
