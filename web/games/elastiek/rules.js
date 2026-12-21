// Elastiekjesbord (Rubber Band Board, id `elastiek`): the rules, pure and tested (tests/elastiek.test.js,
// tests/elastiek.solvable.test.js). A board of n x n pins; a pin is [x, y] (0 at the top left). A band is a list of
// pins, open while the child is still stretching it, closed once it comes back to its first pin. Nothing here
// touches the page.
//
// Shapes are compared by their corners: a pin on a straight line between two others is not a corner (a band laid
// over it looks the same), and where the band starts or which way round it goes does not matter. "Maak deze vorm
// na" (copy) accepts the shape anywhere on the board in the same orientation (moved, never turned or flipped: a
// child aged 3 compares by looking, and a turned square is a different picture to them). The mirror rounds (8-10)
// ask for the mirror image of a given half across a dotted line, in exactly its place.

/** The ages and their boards. t1 is free (meta.js). */
export const TIERS = Object.freeze({
  t1: Object.freeze({ size: 5, age: '3-5' }),
  t2: Object.freeze({ size: 7, age: '6-7' }),
  t3: Object.freeze({ size: 7, age: '8-10' }),
});
export const TIER_IDS = Object.freeze(Object.keys(TIERS));
/** Free play: a small and a big board, both free. */
export const FREE = Object.freeze({ s5: 5, s9: 9 });
export const FREE_IDS = Object.freeze(Object.keys(FREE));
/** The band colours; each also has its own line pattern (art.js), so they differ without colour too. */
export const COLOURS = Object.freeze(['red', 'blue', 'green', 'purple']);

const key = (p) => `${p[0]},${p[1]}`;
export const samePin = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
export const inBoard = (p, n) => Number.isInteger(p[0]) && Number.isInteger(p[1]) && p[0] >= 0 && p[1] >= 0 && p[0] < n && p[1] < n;
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

/** The corners of a closed band: no pin twice in a row, no pin on a straight line between its neighbours. */
export function corners(path) {
  let pts = path.map((p) => [p[0], p[1]]);
  for (let changed = true; changed && pts.length; ) {
    changed = false;
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const prev = out.length ? out[out.length - 1] : pts[pts.length - 1];
      if (samePin(prev, pts[i])) {
        changed = true;
        continue;
      }
      out.push(pts[i]);
    }
    if (out.length > 1 && samePin(out[0], out[out.length - 1])) out.pop();
    pts = out;
    if (pts.length < 3) return pts;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i + pts.length - 1) % pts.length];
      const c = pts[(i + 1) % pts.length];
      // a pin on a straight side (between its neighbours); a band that folds back on itself keeps its tip
      const between = (pts[i][0] - a[0]) * (c[0] - pts[i][0]) + (pts[i][1] - a[1]) * (c[1] - pts[i][1]) > 0;
      if (cross(a, pts[i], c) === 0 && between) {
        pts.splice(i, 1);
        changed = true;
        break;
      }
    }
    if (pts.length < 3) return pts;
  }
  return pts;
}

/** Moved so its smallest x and y are 0. */
export function toOrigin(pts) {
  if (!pts.length) return [];
  const mx = Math.min(...pts.map((p) => p[0]));
  const my = Math.min(...pts.map((p) => p[1]));
  return pts.map((p) => [p[0] - mx, p[1] - my]);
}

/** One text for a list of corners whichever corner it starts at and whichever way round it goes. */
export function canon(pts) {
  if (!pts.length) return '';
  const n = pts.length;
  let best = null;
  for (const dir of [1, -1]) {
    for (let s = 0; s < n; s++) {
      const out = [];
      for (let k = 0; k < n; k++) out.push(key(pts[(s + dir * k + n * n) % n]));
      const text = out.join(';');
      if (best === null || text < best) best = text;
    }
  }
  return best;
}

/** The same shape: by its corners, anywhere (`move`) or in exactly this place. */
export function sameShape(a, b, { move = true } = {}) {
  const ca = corners(a);
  const cb = corners(b);
  if (ca.length < 3 || ca.length !== cb.length) return false;
  return move ? canon(toOrigin(ca)) === canon(toOrigin(cb)) : canon(ca) === canon(cb);
}

/** The eight ways to turn or flip a shape. */
const TURNS = [
  ([x, y]) => [x, y],
  ([x, y]) => [-y, x],
  ([x, y]) => [-x, -y],
  ([x, y]) => [y, -x],
  ([x, y]) => [-x, y],
  ([x, y]) => [y, x],
  ([x, y]) => [x, -y],
  ([x, y]) => [-y, -x],
];
/** The same shape turned or flipped (and moved). */
export function turnedShape(a, b) {
  const ca = corners(a);
  const cb = corners(b);
  if (ca.length < 3 || ca.length !== cb.length) return false;
  const want = canon(toOrigin(cb));
  return TURNS.some((f) => canon(toOrigin(ca.map(f))) === want);
}

/** A shape mirrored across the vertical line x = axis. */
export const mirror = (pts, axis) => pts.map(([x, y]) => [2 * axis - x, y]);

/** Width and height of a shape (in steps between pins). */
export function extent(pts) {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
}

/** What a round asks for: `{ kind: 'copy', shape }` (anywhere) or `{ kind: 'mirror', given, axis }`. The target
 *  shape(s) on the board, the one most in the middle first. */
export function placements(round, n) {
  if (round.kind === 'mirror') return [mirror(round.given, round.axis)];
  const s = toOrigin(round.shape);
  const [w, h] = extent(s);
  const out = [];
  for (let dy = 0; dy + h < n; dy++) for (let dx = 0; dx + w < n; dx++) out.push(s.map(([x, y]) => [x + dx, y + dy]));
  const mid = (n - 1) / 2;
  const off = (p) => {
    const [cx, cy] = [Math.min(...p.map((q) => q[0])) + w / 2, Math.min(...p.map((q) => q[1])) + h / 2];
    return Math.abs(cx - mid) + Math.abs(cy - mid);
  };
  return out.sort((a, b) => off(a) - off(b) || a[0][1] - b[0][1] || a[0][0] - b[0][0]);
}

/** The target shape of a round (for drawing it small): the shape, or for a mirror round its mirror image. */
export const targetOf = (round) => (round.kind === 'mirror' ? mirror(round.given, round.axis) : round.shape);

// ---------- the bands on the board ----------

/** A new, empty board. */
export const newBoard = () => ({ bands: [] });
export const openBand = (b) => b.bands.find((x) => !x.closed) || null;
const copyBoard = (b) => ({ bands: b.bands.map((x) => ({ ...x, pins: x.pins.map((p) => [p[0], p[1]]) })) });

/**
 * A pin touched (a tap, or a finger that comes over it while stretching): starts a band, hooks the band onto it,
 * or closes the band when it comes back to its first pin with three pins or more. The band's last pin is the one
 * the child holds (Mark, 19 Dec 2026: "moet gewoon altijd laatste punt op te pakken zijn. terug naar voorlaatste is
 * dan de undo"): back on the pin before it takes the last pin off again, nothing more.
 * Returns { board, event }: 'start', 'add', 'close', 'back' (the last pin taken off: back on the pin before it), or
 * nothing changed: 'same' (the pin it is on now), 'used' (a pin the band already goes round).
 */
export function touchPin(board, pin, colour = COLOURS[0]) {
  const open = openBand(board);
  if (!open) {
    const next = copyBoard(board);
    next.bands.push({ pins: [[pin[0], pin[1]]], closed: false, colour });
    return { board: next, event: 'start' };
  }
  const pins = open.pins;
  if (samePin(pins[pins.length - 1], pin)) return { board, event: 'same' };
  if (pins.length >= 2 && samePin(pins[pins.length - 2], pin)) return { board: dropLast(board), event: 'back' };
  if (samePin(pins[0], pin)) {
    const next = copyBoard(board);
    openBand(next).closed = true;
    return { board: next, event: 'close' };
  }
  if (pins.some((p) => samePin(p, pin))) return { board, event: 'used' };
  const next = copyBoard(board);
  openBand(next).pins.push([pin[0], pin[1]]);
  return { board: next, event: 'add' };
}

/** The open band without its last pin (one pin left stays a band that has just started). */
export function dropLast(board) {
  const open = openBand(board);
  if (!open || open.pins.length < 2) return board;
  const next = copyBoard(board);
  openBand(next).pins.pop();
  return next;
}

/** Two boards with the same bands (pins, closed, colour). */
export const sameBoard = (a, b) =>
  a.bands.length === b.bands.length &&
  a.bands.every((x, i) => {
    const y = b.bands[i];
    return x.closed === y.closed && x.colour === y.colour && x.pins.length === y.pins.length && x.pins.every((p, k) => samePin(p, y.pins[k]));
  });

/** A band taken off the board. */
export function removeBand(board, i) {
  if (i < 0 || i >= board.bands.length) return board;
  const next = copyBoard(board);
  next.bands.splice(i, 1);
  return next;
}

/** The band the open one is stretched in gets another colour; with no open band, the last one does nothing. */
export function recolour(board, i, colour) {
  if (i < 0 || i >= board.bands.length || !COLOURS.includes(colour)) return board;
  const next = copyBoard(board);
  next.bands[i].colour = colour;
  return next;
}

/** Distance from point q to segment a-b (board units: one step between pins is 1). */
function segDist(q, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / len)) : 0;
  return Math.hypot(q[0] - (a[0] + t * dx), q[1] - (a[1] + t * dy));
}

/** The band nearest to point q (board units), the one on top first; -1 when none is within `reach`. */
export function bandAt(board, q, reach = 0.6) {
  let best = -1;
  let bestD = reach;
  for (let i = board.bands.length - 1; i >= 0; i--) {
    const pins = board.bands[i].pins;
    const segs = pins.length === 1 ? [[pins[0], pins[0]]] : pins.map((p, k) => [p, pins[(k + 1) % pins.length]]).slice(0, board.bands[i].closed ? pins.length : pins.length - 1);
    for (const [a, b] of segs) {
      const d = segDist(q, a, b);
      if (d < bestD - 1e-9) {
        bestD = d;
        best = i;
      }
    }
  }
  return best;
}

/** The band a pin belongs to, the one on top first (for a pin's button in the take-away tool). */
export function bandWithPin(board, pin) {
  for (let i = board.bands.length - 1; i >= 0; i--) {
    const b = board.bands[i];
    const pins = b.pins;
    const segs = pins.length === 1 ? [] : pins.map((p, k) => [p, pins[(k + 1) % pins.length]]).slice(0, b.closed ? pins.length : pins.length - 1);
    if (pins.some((p) => samePin(p, pin)) || segs.some(([a, c]) => segDist(pin, a, c) < 1e-9)) return i;
  }
  return -1;
}

// ---------- the check (copy and mirror rounds) ----------

/**
 * A closed band against the round. { ok: true } or a kind reason, never "wrong":
 * 'fewer' (a corner still missing), 'more' (one corner too many), 'turned' (the right shape turned or flipped),
 * 'mirror' (the given half copied, not mirrored), 'place' (the mirror image, but not across the line),
 * 'corner' (as many corners, another shape: look at the corners again).
 */
export function check(band, round) {
  const target = targetOf(round);
  const mine = corners(band);
  const want = corners(target);
  if (round.kind === 'mirror') {
    if (sameShape(mine, want, { move: false })) return { ok: true };
    if (sameShape(mine, want)) return { ok: false, why: 'place' };
    if (sameShape(mine, round.given)) return { ok: false, why: 'mirror' };
  } else if (sameShape(mine, want)) return { ok: true };
  if (mine.length < want.length) return { ok: false, why: 'fewer' };
  if (mine.length > want.length) return { ok: false, why: 'more' };
  if (turnedShape(mine, want)) return { ok: false, why: 'turned' };
  return { ok: false, why: 'corner' };
}

/** Every pin along a closed shape, in order, from corner `start`, each step one pin (a straight run of pins). */
export function pinsAround(pts) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const g = gcd(b[0] - a[0], b[1] - a[1]) || 1;
    const sx = (b[0] - a[0]) / g;
    const sy = (b[1] - a[1]) / g;
    for (let k = 0; k < g; k++) out.push([a[0] + k * sx, a[1] + k * sy]);
  }
  return out;
}

/** Whether pin q lies on the straight run of pins `run` (every pin of it on one line). */
const straight = (run) => run.length < 3 || run.every((p) => cross(run[0], run[run.length - 1], p) === 0);

/**
 * Where the open band stands against one target place: the way round the place that the band follows so far, and
 * the next corner to go to (back to the band's first pin when every corner has been). null: the band does not
 * follow this place.
 */
function follow(pins, place) {
  const ring = pinsAround(corners(place));
  const isCorner = (p) => corners(place).some((c) => samePin(c, p));
  const n = ring.length;
  for (const dir of [1, -1]) {
    for (let s = 0; s < n; s++) {
      if (!samePin(ring[s], pins[0])) continue;
      const at = (k) => ring[(s + dir * k + n * n) % n];
      let k = 0;
      let ok = true;
      for (let j = 1; j < pins.length && ok; j++) {
        let m = k + 1;
        while (m < n && !samePin(at(m), pins[j])) m++;
        if (m >= n) ok = false;
        else {
          const run = [];
          for (let q = k; q <= m; q++) run.push(at(q));
          if (!straight(run)) ok = false;
          k = m;
        }
      }
      if (!ok) continue;
      // the next corner after k (or back to the start)
      let m = k + 1;
      while (m < n && !isCorner(at(m))) m++;
      return { next: m >= n ? at(0) : at(m), place };
    }
  }
  return null;
}

/**
 * The help: which pin to go to next. { pin, place } (the next corner of a place the open band follows, or the first
 * corner of the place most in the middle when no band is open), or { undo: true, place } when the open band does not
 * follow any place (take the last bit off with the undo button).
 */
export function nextHint(board, round, n) {
  const places = placements(round, n);
  const open = openBand(board);
  if (!open) return { pin: corners(places[0])[0], place: places[0] };
  for (const place of places) {
    const f = follow(open.pins, place);
    if (f) return { pin: f.next, place };
  }
  return { undo: true, place: places[0] };
}

/** Stars: every try that did not fit yet and every help asked for costs, never time. */
export function starsFor(misses, asked) {
  const n = misses + asked;
  return n === 0 ? 3 : n <= 2 ? 2 : 1;
}

/** After this many tries that did not fit, the help shows by itself: the next pin glows (1), then the whole shape (2). */
export const HELP_AFTER = Object.freeze([1, 3]);
export const helpAfter = (misses) => (misses >= HELP_AFTER[1] ? 2 : misses >= HELP_AFTER[0] ? 1 : 0);

/** Whether a polygon's sides never cross (a band shape a child can lay around the pins). */
export function simple(pts) {
  const n = pts.length;
  const segs = pts.map((p, i) => [p, pts[(i + 1) % n]]);
  const inter = (a, b, c, d) => {
    const d1 = cross(c, d, a);
    const d2 = cross(c, d, b);
    const d3 = cross(a, b, c);
    const d4 = cross(a, b, d);
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
  };
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue;
      if (inter(segs[i][0], segs[i][1], segs[j][0], segs[j][1])) return false;
    }
  }
  return true;
}

/** Twice the area (for tests: a band shape is never flat). */
export const area2 = (pts) => Math.abs(pts.reduce((s, p, i) => s + cross([0, 0], p, pts[(i + 1) % pts.length]), 0));
