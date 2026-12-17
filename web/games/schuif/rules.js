// Schuifpuzzel (Sliding Puzzle): the rules, pure and tested (no DOM). A picture cut into w × h
// squares with one square empty (the gap); a square next to the gap, or a row of squares in line
// with it, slides into the gap. Solved: every square in its own place, the gap in the bottom-right
// corner.
//
// The board is an array `tiles` of w * h numbers: tiles[pos] is the square at that place (1 to
// w*h-1, the number it has in the solved picture, read row by row) or 0 for the gap.
//
// Every shuffle is solvable: a shuffle is a walk of legal moves from the solved picture (never one
// straight back), so it can always be walked back; `isSolvable` (the parity rule) says the same for
// any arrangement and is tested against every arrangement a breadth-first search reaches. 3 × 3 is
// solved shortest by `solve` (IDA* on the Manhattan distance with linear conflicts); on 4 × 4 the
// help follows `way`, a sure way home that every move keeps up to date (`afterSteps`), and `solve`
// with a small budget shortens it when the board is close.
//
// The help never runs out and never says "wrong": a child is never stuck (the hint rings the next
// square of the way, any number of times). Stars count only the hints, never moves or time.

/** The ages: the board and how far it is shuffled (the shortest way home, in moves, for 3 × 3). */
export const AGES = Object.freeze({
  a3: Object.freeze({ w: 3, h: 3, walk: 14, min: 5, max: 9 }),
  a6: Object.freeze({ w: 3, h: 3, walk: 80, min: 14, max: 31 }),
  a8: Object.freeze({ w: 4, h: 4, walk: 160, minMan: 22 }),
});
export const AGE_IDS = Object.freeze(Object.keys(AGES));
/** Numbers in the corners: on by default only on the 4 × 4 board (a child can turn them on or off). */
export const NUMBERS_DEFAULT = Object.freeze({ a3: false, a6: false, a8: true });

/** A small seeded random number generator (mulberry32), so a seed always gives the same board. */
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function solved(w, h) {
  const n = w * h;
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? 0 : i + 1));
}

export const gapOf = (tiles) => tiles.indexOf(0);

export function isSolved(tiles) {
  const n = tiles.length;
  for (let i = 0; i < n - 1; i++) if (tiles[i] !== i + 1) return false;
  return tiles[n - 1] === 0;
}

/** The places next to `pos` (up, down, left, right). */
export function neighbours(pos, w, h) {
  const r = Math.floor(pos / w);
  const c = pos % w;
  const out = [];
  if (r > 0) out.push(pos - w);
  if (r < h - 1) out.push(pos + w);
  if (c > 0) out.push(pos - 1);
  if (c < w - 1) out.push(pos + 1);
  return out;
}

/** Can the square at `pos` slide (alone, or pushing the squares between it and the gap)? */
export function canSlide(tiles, w, pos) {
  const g = gapOf(tiles);
  if (pos === g || pos < 0 || pos >= tiles.length) return false;
  return Math.floor(pos / w) === Math.floor(g / w) || pos % w === g % w;
}

/**
 * Slide the square at `pos` toward the gap (with the squares between). Returns { tiles, steps }:
 * the new board and the single steps it took, each the place tapped for one square moving into
 * the gap (nearest the gap first), or null when it cannot slide.
 */
export function slide(tiles, w, pos) {
  if (!canSlide(tiles, w, pos)) return null;
  const out = tiles.slice();
  const steps = [];
  let g = gapOf(out);
  const d = Math.floor(pos / w) === Math.floor(g / w) ? (pos > g ? 1 : -1) : pos > g ? w : -w;
  while (g !== pos) {
    const next = g + d;
    out[g] = out[next];
    out[next] = 0;
    steps.push(next);
    g = next;
  }
  return { tiles: out, steps };
}

/** One single step: the square at `pos` (next to the gap) into the gap. */
export function step(tiles, w, pos) {
  const g = gapOf(tiles);
  const h = tiles.length / w;
  if (!neighbours(g, w, h).includes(pos)) return null;
  const out = tiles.slice();
  out[g] = out[pos];
  out[pos] = 0;
  return out;
}

/** Inversions among the squares (the gap left out). */
export function inversions(tiles) {
  const a = tiles.filter((x) => x !== 0);
  let n = 0;
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) n++;
  return n;
}

/**
 * The parity rule: can this arrangement be slid back to the solved picture? With an odd width a
 * vertical move jumps an even number of squares, so the inversions stay even; with an even width
 * each vertical move flips both the inversions' parity and the gap's row, so (inversions + the gap's
 * row counted from the bottom, 1 for the bottom row) stays odd, as it is when solved.
 */
export function isSolvable(perm, w, h) {
  if (!Array.isArray(perm) || perm.length !== w * h) return false;
  const seen = new Set(perm);
  if (seen.size !== perm.length || !perm.every((x) => Number.isInteger(x) && x >= 0 && x < w * h)) return false;
  const inv = inversions(perm);
  if (w % 2 === 1) return inv % 2 === 0;
  const fromBottom = h - Math.floor(gapOf(perm) / w);
  return (inv + fromBottom) % 2 === 1;
}

/** The sum over the squares of how far each is from its own place. */
export function manhattan(tiles, w) {
  let d = 0;
  for (let p = 0; p < tiles.length; p++) {
    const v = tiles[p];
    if (!v) continue;
    const goal = v - 1;
    d += Math.abs(Math.floor(p / w) - Math.floor(goal / w)) + Math.abs((p % w) - (goal % w));
  }
  return d;
}

/**
 * Moves a line's conflicts add at least: of the squares in their own line (in the order they stand), every square
 * that has to leave the line to let the others pass costs 2 more moves. The fewest to take out is found by taking
 * out, again and again, the square in conflict with the most others (the usual linear-conflict count; summing +2 per
 * pair would count too much when three or more are the wrong way round, and the solver would not be shortest).
 */
function lineConflicts(goals) {
  const g = goals.slice();
  let extra = 0;
  for (;;) {
    let most = 0;
    let at = -1;
    for (let a = 0; a < g.length; a++) {
      if (g[a] < 0) continue;
      let c = 0;
      for (let b = 0; b < g.length; b++) if (b !== a && g[b] >= 0 && (b > a ? g[a] > g[b] : g[b] > g[a])) c++;
      if (c > most) {
        most = c;
        at = a;
      }
    }
    if (at < 0) return extra;
    g[at] = -1;
    extra += 2;
  }
}

/** Manhattan plus linear conflicts (squares in their own row or column, the wrong way round); never too much. */
export function heuristic(tiles, w) {
  const h = tiles.length / w;
  let d = manhattan(tiles, w);
  for (let r = 0; r < h; r++) {
    const goals = [];
    for (let c = 0; c < w; c++) {
      const v = tiles[r * w + c];
      goals.push(v && Math.floor((v - 1) / w) === r ? (v - 1) % w : -1);
    }
    d += lineConflicts(goals);
  }
  for (let c = 0; c < w; c++) {
    const goals = [];
    for (let r = 0; r < h; r++) {
      const v = tiles[r * w + c];
      goals.push(v && (v - 1) % w === c ? Math.floor((v - 1) / w) : -1);
    }
    d += lineConflicts(goals);
  }
  return d;
}

/**
 * The shortest way home (IDA*): the places to tap, one square at a time. `maxNodes` bounds the
 * search; past it the answer is null (used on 4 × 4, where the way is kept instead).
 */
export function solve(tiles, w, { maxNodes = Infinity } = {}) {
  const h = tiles.length / w;
  if (!isSolvable(tiles, w, h)) return null;
  if (isSolved(tiles)) return [];
  const board = tiles.slice();
  const path = [];
  let nodes = 0;
  let bound = heuristic(board, w);
  const FOUND = -1;
  const search = (g, gap, prev, est) => {
    const f = g + est;
    if (f > bound) return f;
    if (est === 0) return FOUND;
    if (++nodes > maxNodes) return Infinity;
    let min = Infinity;
    for (const p of neighbours(gap, w, h)) {
      if (p === prev) continue;
      board[gap] = board[p];
      board[p] = 0;
      path.push(p);
      const t = search(g + 1, p, gap, heuristic(board, w));
      if (t === FOUND) return FOUND;
      path.pop();
      board[p] = board[gap];
      board[gap] = 0;
      if (t < min) min = t;
    }
    return min;
  };
  for (;;) {
    const t = search(0, gapOf(board), -1, bound);
    if (t === FOUND) return path.slice();
    if (t === Infinity) return null;
    bound = t;
  }
}

/** Walk the steps (places tapped, one square each) from `tiles`; null if one is not legal. */
export function walk(tiles, w, steps) {
  let b = tiles;
  for (const p of steps) {
    b = step(b, w, p);
    if (!b) return null;
  }
  return b;
}

/**
 * Keep the way home up to date after the child's single steps: a step that is the way's next one
 * takes it off; any other step puts its own undo in front (the square tapped moved into the old
 * gap, so tapping the old gap's place slides it back). The way stays a sure way home.
 */
export function afterSteps(way, before, w, steps) {
  let out = way.slice();
  let b = before;
  for (const p of steps) {
    const g = gapOf(b);
    if (out[0] === p) out.shift();
    else out.unshift(g);
    b = step(b, w, p);
  }
  return out;
}

/**
 * A board for this age and seed: { tiles, way } (way: the places to tap to solve it). 3 × 3 is
 * shuffled until its shortest way home is between the age's min and max; 4 × 4 until its squares are
 * far enough from home (Manhattan `minMan`), with the walk back as its way.
 */
export function makePuzzle(age, seed) {
  const cfg = AGES[age] || AGES.a3;
  const { w, h } = cfg;
  const rand = rng(seed);
  for (let tries = 0; tries < 400; tries++) {
    let b = solved(w, h);
    const taps = [];
    let prevGap = -1;
    for (let k = 0; k < cfg.walk; k++) {
      const g = gapOf(b);
      const opts = neighbours(g, w, h).filter((p) => p !== prevGap);
      const p = opts[Math.floor(rand() * opts.length)];
      b = step(b, w, p);
      taps.push(p);
      prevGap = g;
    }
    if (isSolved(b)) continue;
    if (w === 3) {
      const way = solve(b, w);
      if (way.length >= cfg.min && way.length <= cfg.max) return { tiles: b, way };
    } else if (manhattan(b, w) >= cfg.minMan) {
      // the walk back: undo each tap from the last (the gap's place before each tap)
      const way = [];
      let x = solved(w, h);
      const gaps = [];
      for (const p of taps) {
        gaps.push(gapOf(x));
        x = step(x, w, p);
      }
      for (let k = gaps.length - 1; k >= 0; k--) way.push(gaps[k]);
      return { tiles: b, way: shorten(b, w, way) };
    }
  }
  // never reached in practice (tested); a sure fallback: two squares slid
  const b = slide(solved(w, h), w, w * h - 3).tiles;
  return { tiles: b, way: solve(b, w) };
}

/** A way home made shorter: a solver with a small budget when the board is close, else loops cut out. */
export function shorten(tiles, w, way, budget = 40000) {
  if (way.length > 24 && manhattan(tiles, w) <= 18) {
    const s = solve(tiles, w, { maxNodes: budget });
    if (s && s.length < way.length) return s;
  }
  // cut every stretch that comes back to a board seen before on the way
  const seen = new Map();
  let b = tiles;
  const boards = [b.join(',')];
  seen.set(boards[0], 0);
  const out = [];
  for (const p of way) {
    b = step(b, w, p);
    const k = b.join(',');
    out.push(p);
    if (seen.has(k)) {
      const at = seen.get(k);
      out.length = at;
      boards.length = at + 1;
      for (const [key, i] of seen) if (i > at) seen.delete(key);
    } else {
      seen.set(k, out.length);
      boards.push(k);
    }
  }
  return out;
}

/** The way home from a board after a move: 3 × 3 the shortest, 4 × 4 the kept way (shortened). */
export function nextWay(tiles, w, way) {
  if (w === 3) return solve(tiles, w);
  return shorten(tiles, w, way);
}

/** Stars: 3 without a hint, 2 with one or two, 1 with more (the peek is free; moves and time never count). */
export function starsFor(hints) {
  return hints === 0 ? 3 : hints <= 2 ? 2 : 1;
}

/** The arrow keys: the square on that side of the gap slides into it (ArrowLeft: the one right of the gap moves left). */
export function keyTarget(tiles, w, key) {
  const h = tiles.length / w;
  const g = gapOf(tiles);
  const r = Math.floor(g / w);
  const c = g % w;
  if (key === 'ArrowLeft') return c < w - 1 ? g + 1 : -1;
  if (key === 'ArrowRight') return c > 0 ? g - 1 : -1;
  if (key === 'ArrowUp') return r < h - 1 ? g + w : -1;
  if (key === 'ArrowDown') return r > 0 ? g - w : -1;
  return -1;
}
