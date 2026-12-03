// Treintje's checker: can a child finish this puzzle? Pure (tested in tests/treintje.test.js).
//
// It knows no rules of its own: every step it tries is asked of the game's own `whyNot` in
// rules.js, the same function a finger and the arrow keys go through, so the checker and the game
// can never disagree about what may be laid. Two things:
//   solve(p)    a search for a way through, ignoring any solution the puzzle carries: returns the
//               squares in order, or null when there is none (or the budget ran out: `out`);
//   problems(p) what is wrong with a puzzle's layout, as short lines (empty when it is fine): the
//               stations, the fences (only between neighbours, never across the railway, never
//               shutting a station or a square in) and its solution laid square by square with
//               `step`, as a finger would;
//   goodUpTo(p, path)  how much of a track laid so far can stay: the longest start of it from
//               which the puzzle can still be finished (Mark, 3 Dec 2026: "games moeten altijd
//               uitspeelbaar zijn"). The game shows the square to take the track back to.
// generate.js runs problems() on every puzzle it makes; the tests run solve() on thousands.
import { gridNeighbours, wallKey, hasWall, whyNot, startPath, isSolved, isValidPath, passed, step, stationCount, cellCount } from './rules.js';

/**
 * A way through `p` ({ w, h, nums, walls }) by the game's own rules, or null. Depth first, trying
 * first the squares nearest the next station; branches are cut only when they cannot be finished
 * (a square without track that can no longer be reached, or that has fewer than two ways in and
 * out left), which never cuts away a real way through. `from`: a track laid so far to go on from
 * (it must keep the rules; by default station 1 alone). Returns { path, nodes, out }.
 */
export function solve(p, { budget = 2_000_000, from = null } = {}) {
  const n = cellCount(p);
  const last = stationCount(p);
  const lastCell = p.nums.indexOf(last);
  const adj = Array.from({ length: n }, (_, i) => gridNeighbours(p.w, p.h, i).filter((j) => !hasWall(p, i, j)));
  const order = [...Array(last).keys()].map((k) => p.nums.indexOf(k + 1));
  const used = new Uint8Array(n);
  const seen = new Uint8Array(n);
  const queue = new Int32Array(n);
  const path = from ? from.slice() : startPath(p);
  if (path[0] < 0 || !isValidPath(p, path)) return { path: null, nodes: 0, out: false };
  for (const i of path) used[i] = 1;
  let nodes = 0;
  let out = false;
  const dist = (a, b) => Math.abs((a % p.w) - (b % p.w)) + Math.abs(Math.floor(a / p.w) - Math.floor(b / p.w));

  // every square without track can still be reached from the end, and still has a way in and out
  function open(end) {
    let left = 0;
    for (let u = 0; u < n; u++) {
      if (used[u]) continue;
      left++;
      let d = 0;
      for (const v of adj[u]) if (!used[v] || v === end) d++;
      if (d < (u === lastCell ? 1 : 2)) return false;
    }
    seen.fill(0);
    let qh = 0;
    let qt = 0;
    for (const v of adj[end]) if (!used[v]) (seen[v] = 1), (queue[qt++] = v);
    while (qh < qt) for (const v of adj[queue[qh++]]) if (!used[v] && !seen[v]) (seen[v] = 1), (queue[qt++] = v);
    return qt === left;
  }

  function dfs(next) {
    if (++nodes > budget) {
      out = true;
      return false;
    }
    if (path.length === n) return isSolved(p, path);
    const end = path[path.length - 1];
    const goal = order[Math.min(next, last) - 1];
    const tries = gridNeighbours(p.w, p.h, end)
      .filter((j) => whyNot(p, path, j) === null)
      .sort((a, b) => dist(a, goal) - dist(b, goal));
    for (const j of tries) {
      path.push(j);
      used[j] = 1;
      if (open(j) && dfs(p.nums[j] ? next + 1 : next)) return true;
      used[j] = 0;
      path.pop();
      if (out) return false;
    }
    return false;
  }
  const ok = isSolved(p, path) || (path.length < n && open(path[path.length - 1]) && dfs(passed(p, path) + 1));
  return { path: ok ? path.slice() : null, nodes, out };
}

/** The search budget for one question "can this track still be finished?" (a few ms on a phone). */
export const GOOD_BUDGET = 200_000;

/**
 * How many squares of the track laid so far can stay: the length of its longest start from which
 * the puzzle can still be finished by the rules (path.length when it all can). A start that can be
 * finished keeps every shorter start finishable, so this halves the range each time. null when a
 * search ran out of budget (then the game says nothing rather than something wrong).
 */
export function goodUpTo(p, path, { budget = GOOD_BUDGET } = {}) {
  const can = (k) => {
    const r = solve(p, { from: path.slice(0, k), budget });
    return r.out ? null : !!r.path;
  };
  const all = can(path.length);
  if (all !== false) return all === null ? null : path.length;
  let lo = 1; // station 1 alone: every puzzle the generator makes can be finished from there
  let hi = path.length; // cannot
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    const r = can(mid);
    if (r === null) return null;
    if (r) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * What is wrong with a puzzle, as short lines (none: it is fine). Checks the stations (1..k, each
 * once), the fences (between two neighbouring squares, each once, never across the solution, never
 * shutting a station or any square in) and that the solution, laid square by square with the
 * game's own `step`, finishes the puzzle.
 */
export function problems(p) {
  const out = [];
  const n = p.w * p.h;
  if (!Array.isArray(p.nums) || p.nums.length !== n) return [`nums has ${p.nums?.length} squares, want ${n}`];
  const last = stationCount(p);
  for (let k = 1; k <= last; k++) {
    const count = p.nums.filter((v) => v === k).length;
    if (count !== 1) out.push(`station ${k} is on ${count} squares`);
  }
  if (last < 2) out.push(`only ${last} station(s)`);
  const keys = new Set();
  for (const [a, b] of p.walls || []) {
    if (!gridNeighbours(p.w, p.h, a).includes(b)) out.push(`fence ${a}-${b} is not between neighbours`);
    const key = wallKey(a, b);
    if (keys.has(key)) out.push(`fence ${key} twice`);
    keys.add(key);
  }
  // a square with too few open sides cannot be passed (two sides) or ended on (the last station)
  for (let i = 0; i < n; i++) {
    const open = gridNeighbours(p.w, p.h, i).filter((j) => !hasWall(p, i, j)).length;
    const need = p.nums[i] === 1 || p.nums[i] === last ? 1 : 2;
    if (open < need) out.push(`square ${i}${p.nums[i] ? ` (station ${p.nums[i]})` : ''} is fenced in`);
  }
  const sol = p.solution;
  if (sol) {
    for (let k = 1; k < sol.length; k++) if (hasWall(p, sol[k - 1], sol[k])) out.push(`fence ${wallKey(sol[k - 1], sol[k])} is across the railway`);
    let path = startPath(p);
    if (sol[0] !== path[0]) out.push(`the solution starts on ${sol[0]}, station 1 is on ${path[0]}`);
    for (const j of sol.slice(1)) {
      const why = whyNot(p, path, j);
      if (why) {
        out.push(`the solution cannot step from ${path[path.length - 1]} to ${j} (${why})`);
        break;
      }
      path = step(p, path, j);
    }
    if (!out.length && !isSolved(p, path)) out.push('the solution does not finish the puzzle');
  }
  return out;
}
