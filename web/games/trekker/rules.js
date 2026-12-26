// Trekkerroute's fields and what a move means, pure (tested in tests/trekker.test.js and tests/trekker.solvable.test.js).
// A field is N by N squares: the tractor's start, the barn, gates (hekjes) and things in the way (a stone, a pond, a
// tree). The child lays the tractor's route square by square (up, down, left, right): never through a thing in the way,
// never over its own route, through every gate, and it ends in the barn. Every field comes from `generate`: a random
// route that never crosses itself is laid first (so the field always has a way), the gates go on that route and the
// things in the way only beside it; the solver in the tests proves every field of every tier can be finished.

export const ROUNDS_PER_TIER = 6;

export const TIERS = Object.freeze({
  t1: Object.freeze({ age: '6-7', size: 4, gates: 1, things: 2 }),
  t2: Object.freeze({ age: '7-8', size: 5, gates: 2, things: 4 }),
  t3: Object.freeze({ age: '8-9', size: 6, gates: 3, things: 8 }),
  t4: Object.freeze({ age: '9-10', size: 7, gates: 4, things: 11 }),
});
export const TIER_IDS = Object.freeze(Object.keys(TIERS));
export const THINGS = Object.freeze(['steen', 'vijver', 'boom']);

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
export function hashSeed(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}
function shuffle(arr, rand) {
  for (let k = arr.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [arr[k], arr[j]] = [arr[j], arr[k]];
  }
  return arr;
}

/** The squares next to square `c` (up, down, left, right) on a field of `n` by `n`. */
export function neighbours(n, c) {
  const r = Math.floor(c / n);
  const k = c % n;
  const out = [];
  if (r > 0) out.push(c - n);
  if (r < n - 1) out.push(c + n);
  if (k > 0) out.push(c - 1);
  if (k < n - 1) out.push(c + 1);
  return out;
}
export const adjacent = (n, a, b) => neighbours(n, a).includes(b);

/** A random route of at least `min` squares that never crosses itself (a depth-first walk that may back up). */
function randomWalk(n, rand, min, max) {
  for (let tries = 0; tries < 200; tries++) {
    const start = Math.floor(rand() * n * n);
    const path = [start];
    const seen = new Set(path);
    const stack = [shuffle(neighbours(n, start), rand)];
    let budget = 4000;
    while (path.length && budget-- > 0) {
      if (path.length >= max) break;
      const opts = stack[stack.length - 1];
      const next = opts.pop();
      if (next === undefined) {
        if (path.length >= min) break;
        seen.delete(path.pop());
        stack.pop();
        continue;
      }
      if (seen.has(next)) continue;
      path.push(next);
      seen.add(next);
      // prefer squares with few free neighbours (a route that hugs the edges goes further)
      const free = neighbours(n, next).filter((x) => !seen.has(x));
      stack.push(shuffle(free, rand).sort((a, b) => neighbours(n, b).filter((x) => !seen.has(x)).length - neighbours(n, a).filter((x) => !seen.has(x)).length));
    }
    if (path.length >= min) return path;
  }
  throw new Error('trekker: no route');
}

/**
 * A field: { size, start, barn, gates: [square], things: { square: kind }, route: [square] (the route it was made
 * from: one way through, not the only one) }.
 */
export function generate({ size, gates, things }, seed) {
  const rand = rng(seed);
  const n = size;
  const route = randomWalk(n, rand, Math.ceil(n * n * 0.5), Math.ceil(n * n * 0.75));
  const start = route[0];
  const barn = route[route.length - 1];
  // the gates: spread along the route, never right next to the start or the barn
  const inner = route.slice(2, -2);
  const picked = [];
  for (let g = 0; g < gates; g++) {
    const at = Math.floor(((g + 0.5 + (rand() - 0.5) * 0.6) / gates) * inner.length);
    let c = inner[Math.max(0, Math.min(inner.length - 1, at))];
    for (let d = 0; picked.includes(c) && d < inner.length; d++) c = inner[(inner.indexOf(c) + 1) % inner.length];
    picked.push(c);
  }
  // the things in the way: off the route, the ones beside it first (they close a short cut)
  const onRoute = new Set(route);
  const off = shuffle([...Array(n * n).keys()].filter((c) => !onRoute.has(c)), rand);
  off.sort((a, b) => neighbours(n, b).filter((x) => onRoute.has(x)).length - neighbours(n, a).filter((x) => onRoute.has(x)).length);
  const thingMap = {};
  const first = Math.floor(rand() * THINGS.length);
  off.slice(0, things).forEach((c, i) => (thingMap[c] = THINGS[(first + i) % THINGS.length])); // a stone, a pond, a tree in turn
  return { size: n, start, barn, gates: route.filter((c) => picked.includes(c)), things: thingMap, route };
}

const fixed = new Map();
/** The field with this id ("t2-4"): always the same, or null. */
export function fixedField(id) {
  if (fixed.has(id)) return fixed.get(id);
  const [tier, k] = String(id).split('-');
  if (!TIER_IDS.includes(tier) || !(Number(k) >= 1 && Number(k) <= ROUNDS_PER_TIER)) return null;
  const f = { tier, ...generate(TIERS[tier], hashSeed(`trekker:${id}`)) };
  fixed.set(id, f);
  return f;
}

/** Can the route go on to square `c` (next to its end, free, not on the route, not past the barn)? */
export function canStep(field, path, c) {
  const end = path[path.length - 1];
  if (end === field.barn) return false;
  if (!adjacent(field.size, end, c)) return false;
  if (field.things[c] !== undefined) return false;
  return !path.includes(c);
}

/** All gates on the route? */
export const allGates = (field, path) => field.gates.every((g) => path.includes(g));

/**
 * A move to square `c`: { path, why } — the route one square longer, or back to `c` when `c` is on it already (a step
 * back), or as it was with a reason: 'thing', 'far' (not next to the end), 'gates' (the barn before every gate).
 */
export function move(field, path, c) {
  const at = path.indexOf(c);
  if (at >= 0) return { path: path.slice(0, at + 1), why: at === path.length - 1 ? 'same' : 'back' };
  if (field.things[c] !== undefined) return { path, why: 'thing' };
  if (!canStep(field, path, c)) return { path, why: 'far' };
  if (c === field.barn && !allGates(field, path)) return { path, why: 'gates' };
  return { path: [...path, c], why: 'ok' };
}

/**
 * A square a sliding finger reached: the route goes on to it when it is the next free square, or one square back when it
 * is the square before the end; any other square of the route is never a step back while dragging (only a real tap goes
 * back to there). Returns move()'s answer, or { path, why: 'drag' } when the finger's square changes nothing.
 */
export function dragStep(field, path, c) {
  if (path.length > 1 && c === path[path.length - 2]) return { path: path.slice(0, -1), why: 'back' };
  if (path.includes(c)) return { path, why: 'drag' };
  return move(field, path, c);
}

/**
 * The squares a straight finger move from (x0, y0) to (x1, y1) passes, in order, in field units where a square is 1 by 1
 * (Treintje's way): only points well inside a square count (`inset` of its side kept free at every edge), so a finger
 * along the line between two squares does not flicker; each square once per visit; off the field nothing.
 */
export function cellsOnMove(n, x0, y0, x1, y1, inset = 0.18) {
  const out = [];
  const d = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(d / 0.2));
  for (let k = 1; k <= steps; k++) {
    const x = x0 + ((x1 - x0) * k) / steps;
    const y = y0 + ((y1 - y0) * k) / steps;
    if (x < 0 || y < 0 || x >= n || y >= n) continue;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    if (fx < inset || fx > 1 - inset || fy < inset || fy > 1 - inset) continue;
    const c = Math.floor(y) * n + Math.floor(x);
    if (out[out.length - 1] !== c) out.push(c);
  }
  return out;
}

/**
 * The squares a finger's route takes from the route's end to square `c`: `c` itself when it is next to the end, or the
 * corner square in between when the finger cut a corner (a diagonal: the one of the two that the route can take), else
 * nothing.
 */
export function viaCorner(field, path, c) {
  const n = field.size;
  const end = path[path.length - 1];
  if (adjacent(n, end, c) || c === path[path.length - 2]) return [c];
  const er = Math.floor(end / n), ek = end % n, cr = Math.floor(c / n), ck = c % n;
  if (Math.abs(er - cr) !== 1 || Math.abs(ek - ck) !== 1) return [];
  for (const mid of [er * n + ck, cr * n + ek]) {
    if (move(field, path, mid).why === 'ok') return [mid, c];
  }
  return [];
}

/** Finished: the route ends in the barn through every gate. */
export const done = (field, path) => path[path.length - 1] === field.barn && allGates(field, path);

/**
 * Could the route still be finished from here? A quick check, never wrong when it says no: every gate not yet passed and
 * the barn can be reached from the route's end through free squares not on the route.
 */
export function stillOpen(field, path) {
  if (done(field, path)) return true;
  const end = path[path.length - 1];
  if (end === field.barn) return false;
  const used = new Set(path);
  const seen = new Set([end]);
  const queue = [end];
  while (queue.length) {
    const c = queue.shift();
    for (const x of neighbours(field.size, c)) {
      if (seen.has(x) || used.has(x) || field.things[x] !== undefined) continue;
      seen.add(x);
      if (x !== field.barn) queue.push(x); // the barn ends a route: nothing goes on past it
    }
  }
  return seen.has(field.barn) && field.gates.every((g) => used.has(g) || seen.has(g));
}

/**
 * The rest of a route from `path` (a full route through every gate into the barn), or null when there is none; a depth-
 * first search pruned by stillOpen, at most `limit` steps (then null, "not sure").
 */
export function solve(field, path, limit = 200000, info = null) {
  let steps = 0;
  const cur = path.slice();
  const go = () => {
    if (done(field, cur)) return true;
    if (++steps > limit || !stillOpen(field, cur)) return false;
    const end = cur[cur.length - 1];
    // squares nearer the nearest gate still to pass (or the barn, when every gate is done) first
    const goals = field.gates.filter((g) => !cur.includes(g));
    const aims = goals.length ? goals : [field.barn];
    const far = (c) => Math.min(...aims.map((g) => Math.abs((g % field.size) - (c % field.size)) + Math.abs(Math.floor(g / field.size) - Math.floor(c / field.size))));
    const opts = neighbours(field.size, end).filter((c) => canStep(field, cur, c) && (c !== field.barn || allGates(field, cur))).sort((a, b) => far(a) - far(b));
    for (const c of opts) {
      cur.push(c);
      if (go()) return true;
      cur.pop();
    }
    return false;
  };
  const found = go();
  if (info) info.unsure = !found && steps > limit; // the search stopped at its limit: not sure there is no way
  return found ? cur : null;
}

/** A hint: the next square of a way that works from here, or 'back' when the route has to go back first. */
export function hint(field, path) {
  if (done(field, path)) return null;
  // on the route the field was made from: its next square at once
  if (path.every((c, i) => c === field.route?.[i])) return field.route[path.length];
  const info = {};
  const full = solve(field, path, 200000, info);
  if (full) return full[path.length];
  return info.unsure ? null : 'back'; // not sure: no hint, never a wrong "go back"
}

/** Three stars without a hint, two with one, one with more. */
export function starsFor(hints) {
  return hints === 0 ? 3 : hints === 1 ? 2 : 1;
}
