// Zoek de weg (find the way), the generator and the tracing rules of the lab page (docs/plans/designs-2026-12b.md):
// pure, no DOM, no imports, so the tests run it in Node and the lab page in the browser.
//
// Unlike Egeltje's garden (web/games/doolhof/maze.js: every dead end opened, loops everywhere, so a crow can always be
// walked round), this is a real maze: one way from start to goal (a "perfect" maze, a seeded depth-first walk), with
// dead ends to try and come back from. How hard it is comes from its size, how often its corridors bend (`straight`:
// the chance that the walk goes on in the same direction) and how long and bendy the way is, never from a clock.
export const N = 1;
export const E = 2;
export const S = 4;
export const W = 8;
const DIRS = [
  [-1, 0, N, S],
  [0, 1, E, W],
  [1, 0, S, N],
  [0, -1, W, E],
];

/** The age bands: cells across and down (on an upright screen; turned for a wide one), how straight the corridors
 *  run, how wide a path is drawn (a part of a cell), and what the way from start to goal must be like. */
export const BANDS = Object.freeze({
  '3-5': Object.freeze({ cols: 3, rows: 4, straight: 0.8, path: 0.74, turns: [1, 4], minLen: 6, deadEnds: [1, 2], forks: 1 }),
  '6-7': Object.freeze({ cols: 5, rows: 7, straight: 0.5, path: 0.64, turns: [5, 12], minLen: 14, deadEnds: [2, 99], forks: 2 }),
  '8-10': Object.freeze({ cols: 7, rows: 10, straight: 0.2, path: 0.56, turns: [14, 99], minLen: 30, deadEnds: [4, 99], forks: 4 }),
});
/** How far a quick finger may jump ahead in one move (cells along open corridors): a fast swipe that skips a cell or a
 *  cut corner (two steps) still draws the way. A cell on the other side of a wall is at least three steps round in a
 *  perfect maze, so a finger through a wall never draws a line round it. */
export const JUMP = 2;

/** A seeded random in [0, 1) (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rc = (m, c) => [Math.floor(c / m.cols), c % m.cols];
function beside(m, c, d) {
  const [r, k] = rc(m, c);
  const r2 = r + DIRS[d][0];
  const k2 = k + DIRS[d][1];
  return r2 < 0 || k2 < 0 || r2 >= m.rows || k2 >= m.cols ? -1 : r2 * m.cols + k2;
}
/** The cells one step from `c` through an open side. */
export function neighbours(m, c) {
  const out = [];
  for (let d = 0; d < 4; d++) if (m.open[c] & DIRS[d][2]) out.push(beside(m, c, d));
  return out;
}
/** Are cells a and b next to each other with no wall between them? */
export const linked = (m, a, b) => neighbours(m, a).includes(b);

/** A perfect maze of cols x rows: a seeded depth-first walk that goes on straight with chance `straight`. */
export function carve(cols, rows, straight, rand) {
  const m = { cols, rows, open: new Uint8Array(cols * rows) };
  const seen = new Uint8Array(cols * rows);
  const first = 0;
  const stack = [[first, -1]];
  seen[first] = 1;
  while (stack.length) {
    const [c, last] = stack[stack.length - 1];
    const ways = [0, 1, 2, 3].filter((d) => {
      const to = beside(m, c, d);
      return to >= 0 && !seen[to];
    });
    if (!ways.length) {
      stack.pop();
      continue;
    }
    const d = last >= 0 && ways.includes(last) && rand() < straight ? last : ways[Math.floor(rand() * ways.length)];
    const to = beside(m, c, d);
    m.open[c] |= DIRS[d][2];
    m.open[to] |= DIRS[d][3];
    seen[to] = 1;
    stack.push([to, d]);
  }
  return m;
}

/** Steps from `from` to every cell; with `prev`, the cell before each on a shortest way. */
export function bfs(m, from) {
  const n = m.cols * m.rows;
  const dist = new Int32Array(n).fill(-1);
  const prev = new Int32Array(n).fill(-1);
  dist[from] = 0;
  const q = [from];
  for (let i = 0; i < q.length; i++) {
    for (const to of neighbours(m, q[i])) {
      if (dist[to] >= 0) continue;
      dist[to] = dist[q[i]] + 1;
      prev[to] = q[i];
      q.push(to);
    }
  }
  return { dist, prev };
}

/** The one way from a to b (a perfect maze has exactly one), as a list of cells. */
export function wayBetween(m, a, b) {
  const { prev } = bfs(m, a);
  const way = [b];
  while (way[0] !== a) {
    const p = prev[way[0]];
    if (p < 0) return null;
    way.unshift(p);
  }
  return way;
}
/** How often a way changes direction. */
export function turnsOf(m, way) {
  let t = 0;
  for (let i = 2; i < way.length; i++) if (way[i] - way[i - 1] !== way[i - 1] - way[i - 2]) t++;
  return t;
}
/** The dead ends: cells with one way out, other than `skip` (the start and the goal are ends too, but not dead ones). */
export const deadEnds = (m, skip = []) => [...m.open].filter((v, c) => !skip.includes(c) && [N, E, S, W].filter((s) => v & s).length === 1).length;

/**
 * A maze for an age band, the same for the same seed: { cols, rows, open, start, goal, way, turns, deadEnds, forks }.
 * Start in the bottom-left corner, goal the cell on the top or right edge the longest way off; the way passes at least
 * `forks` crossings (a real choice, not a corridor ending in a dead end past the goal). `wide`: a sideways screen (cols and rows swap).
 * Tries seeds after `seed` until the way fits the band.
 */
export function makeMaze(bandId, seed, { wide = false } = {}) {
  const band = BANDS[bandId];
  if (!band) throw new Error(`no band ${bandId}`);
  const [cols, rows] = wide ? [band.rows, band.cols] : [band.cols, band.rows];
  for (let t = 0; t < 400; t++) {
    const m = carve(cols, rows, band.straight, rng((seed + t * 2654435761) >>> 0));
    const start = (rows - 1) * cols; // bottom left: a right hand drawing up and on does not cover the way ahead
    const { dist } = bfs(m, start);
    const edge = [];
    for (let c = 0; c < cols * rows; c++) {
      const [r, k] = rc(m, c);
      if (r === 0 || k === cols - 1) edge.push(c);
    }
    const goal = edge.reduce((best, c) => (dist[c] > dist[best] ? c : best), edge[0]);
    const way = wayBetween(m, start, goal);
    const turns = turnsOf(m, way);
    const dead = deadEnds(m, [start, goal]);
    const forks = way.slice(1, -1).filter((c) => neighbours(m, c).length >= 3).length; // real choices on the way
    if (way.length < band.minLen || turns < band.turns[0] || turns > band.turns[1] || dead < band.deadEnds[0] || dead > band.deadEnds[1] || forks < band.forks) continue;
    return { ...m, start, goal, way, turns, deadEnds: dead, forks, band: bandId, tries: t + 1 };
  }
  return null;
}

/** A fresh trace: the child's line, starting on the start cell. */
export const newTrace = (m) => ({ path: [m.start], done: false });

/**
 * The finger is over `cell`: the line follows it, forgiving. Back onto the cell before: the line shortens; onto any
 * cell of the line: it shortens to there; a next cell through an open side: it grows; a cell a few open steps further
 * on (a quick swipe, a cut corner): it grows along the corridor; anything else (through a wall, far off): nothing
 * happens and the line waits where it is. Returns what happened: 'grow', 'back', 'same', 'wall', 'done'.
 */
export function follow(m, trace, cell) {
  if (trace.done) return 'done';
  const path = trace.path;
  const tip = path[path.length - 1];
  if (cell === tip || cell < 0) return 'same';
  const at = path.indexOf(cell);
  if (at >= 0) {
    path.length = at + 1;
    return 'back';
  }
  let run = null;
  if (linked(m, tip, cell)) run = [cell];
  else {
    // a few steps along open corridors, never through the line itself
    const on = new Set(path);
    const prev = new Map([[tip, -1]]);
    let edge = [tip];
    for (let depth = 0; depth < JUMP && !prev.has(cell); depth++) {
      const next = [];
      for (const c of edge) for (const to of neighbours(m, c)) if (!prev.has(to) && !on.has(to)) {
        prev.set(to, c);
        next.push(to);
      }
      edge = next;
    }
    if (prev.has(cell)) {
      run = [];
      for (let c = cell; c !== tip; c = prev.get(c)) run.unshift(c);
    }
  }
  if (!run) return 'wall';
  for (const c of run) {
    path.push(c);
    if (c === m.goal) {
      trace.done = true;
      return 'done';
    }
  }
  return 'grow';
}

/** Which cell a point (in cells, x across and y down) is in, with a little stickiness: a point near the edge of the
 *  cell the line is in stays in it (`keep`), so a finger that wobbles on a wall does not flicker the line. */
export function cellAt(m, x, y, keep = -1, sticky = 0.22) {
  const k = Math.floor(x);
  const r = Math.floor(y);
  if (k < 0 || r < 0 || k >= m.cols || r >= m.rows) return -1;
  const c = r * m.cols + k;
  if (keep >= 0 && c !== keep) {
    const [kr, kk] = rc(m, keep);
    const dx = x - (kk + 0.5);
    const dy = y - (kr + 0.5);
    if (Math.abs(dx) < 0.5 + sticky && Math.abs(dy) < 0.5 + sticky) return keep;
  }
  return c;
}

/** How near the middle of a cell of the line the finger must be to rub the line out to there (a part of a cell): a
 *  finger that cuts a corner over the line's last cells does not rub them out by accident. */
export const BACK_NEAR = 0.38;

/** The finger at (x, y) in cells: which cell the line should follow, with the stickiness of `cellAt` and the rule that
 *  going back onto the line needs the finger near that cell's middle (else the line stays as it is). */
export function fingerCell(m, trace, x, y) {
  const tip = trace.path[trace.path.length - 1];
  const c = cellAt(m, x, y, tip);
  if (c !== tip && trace.path.includes(c)) {
    const [r, k] = rc(m, c);
    if (Math.hypot(x - (k + 0.5), y - (r + 0.5)) > BACK_NEAR) return tip;
  }
  return c;
}
