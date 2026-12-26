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
 * dan de undo"): back on the pin before it takes the last pin off again, nothing more. A pin on the band's last
 * straight stretch, between the pin before the last and the last, shortens the band to it (a finger going back along a
 * long side it laid by taps reels it in, never folds it back).
 * Returns { board, event }: 'start', 'add', 'close', 'back' (the last pin taken off: back on the pin before it),
 * 'shorten', or nothing changed: 'same' (the pin it is on now), 'used' (a pin the band already goes round).
 */
export function touchPin(board, pin, colour = COLOURS[0], { shorten = true } = {}) {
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
  if (shorten && pins.length >= 2 && onSegment(pins[pins.length - 2], pin, pins[pins.length - 1])) {
    const next = copyBoard(board);
    const o = openBand(next);
    o.pins[o.pins.length - 1] = [pin[0], pin[1]];
    return { board: next, event: 'shorten' };
  }
  const next = copyBoard(board);
  openBand(next).pins.push([pin[0], pin[1]]);
  return { board: next, event: 'add' };
}

/** Pin p strictly between a and b on the straight line from a to b. */
function onSegment(a, p, b) {
  if (cross(a, b, p) !== 0) return false;
  const t = (p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]);
  return t > 0 && t < (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
}

/**
 * A tap on a pin (a finger that did not move, the keyboard, a screen reader): as `touchPin`, and a tap on a pin in the
 * middle of the open band, or on a corner of a band that did not fit the round (`loose`: those bands' indexes), lets
 * the band go there (Mark, 26 Dec 2026: "Misschien waar hij vastloopt ook los kunnen maken?"): the band goes straight
 * from the pin before to the pin after (`releasePin`); only at a bend (`bendAt`: a pin on a straight side changes
 * nothing to see). The open band's first pin still closes it and the pin before the last still takes the last off
 * (Mark, 19 Dec 2026); while a band is open, a tap is always for that band (a band that did not fit lets go only when
 * none is open). Returns { board, event } as touchPin, or event 'release' with `band` (its index).
 */
export function tapPin(board, pin, colour = COLOURS[0], { loose = [] } = {}) {
  const open = openBand(board);
  if (open) {
    const i = open.pins.findIndex((p) => samePin(p, pin));
    if (bendAt(open.pins, i)) {
      const bi = board.bands.indexOf(open);
      return { board: releasePin(board, bi, i), event: 'release', band: bi };
    }
    return touchPin(board, pin, colour);
  }
  for (let k = loose.length - 1; k >= 0; k--) {
    const bi = loose[k];
    const band = board.bands[bi];
    if (!band?.closed || !corners(band.pins).some((c) => samePin(c, pin))) continue;
    const next = releasePin(board, bi, band.pins.findIndex((p) => samePin(p, pin)));
    if (next !== board) return { board: next, event: 'release', band: bi };
  }
  return touchPin(board, pin, colour);
}

/**
 * Band pins without the pins on the straight runs on either side of pin `pi`: the pins a band only went round on the way
 * to and from it, which a child does not see (a band stretched from pin to pin goes round every pin on a straight side).
 * Returns { pins, at } (`at`: where `pi` is now). An open band keeps its first and last pin.
 */
function dropRuns(pins, pi, closed) {
  const n = pins.length;
  const drop = new Set();
  const at = (k) => pins[((k % n) + n) % n];
  for (let j = pi - 1, k = 0; k < n - 3 && (closed || j > 0); j--, k++) {
    if (!onSegment(at(j - 1), at(j), pins[pi])) break;
    drop.add(((j % n) + n) % n);
  }
  for (let j = pi + 1, k = 0; k < n - 3 && (closed || j < n - 1); j++, k++) {
    const jj = ((j % n) + n) % n;
    if (drop.has(jj) || !onSegment(pins[pi], at(j), at(j + 1))) break;
    drop.add(jj);
  }
  const out = [];
  let where = -1;
  pins.forEach((p, k) => {
    if (drop.has(k)) return;
    if (k === pi) where = out.length;
    out.push([p[0], p[1]]);
  });
  return { pins: out, at: where };
}

/** Whether the open band's pin `i` is one a tap lets go of: in its middle, not the pin before the last (a tap there
 *  takes the last off: Mark, 19 Dec 2026), and a bend (on a straight side letting go would change nothing to see). */
export function bendAt(pins, i) {
  return i > 0 && i < pins.length - 2 && !onSegment(pins[i - 1], pins[i], pins[i + 1]);
}

/** Band `bi` let go of its pin `pi`: it goes straight from the pin before to the pin after and stays round every other
 *  pin, as a real band does (a bend left on a pin it went round on the way is let go by a tap there too; the help points
 *  at it). A closed band keeps three corners at least (it never goes flat); nothing else moves. */
export function releasePin(board, bi, pi) {
  const band = board.bands[bi];
  if (!band || pi < 0 || pi >= band.pins.length) return board;
  if (!band.closed && band.pins.length < 2) return board;
  const pins = band.pins.filter((_, k) => k !== pi).map((p) => [p[0], p[1]]);
  if (band.closed && corners(pins).length < 3) return board;
  const next = copyBoard(board);
  next.bands[bi].pins = pins;
  return next;
}

/** Band `bi`'s pin `pi` pulled onto pin `to`: its sides come along straight (`dropRuns`); null when the band already
 *  goes round `to` or a closed band would go flat. */
export function movePin(board, bi, pi, to) {
  const band = board.bands[bi];
  if (!band || pi < 0 || pi >= band.pins.length) return null;
  if (samePin(band.pins[pi], to)) return board;
  const { pins, at } = dropRuns(band.pins, pi, band.closed);
  if (pins.some((p, k) => k !== at && samePin(p, to))) return null;
  pins[at] = [to[0], to[1]];
  if (band.closed && corners(pins).length < 3) return null;
  const next = copyBoard(board);
  next.bands[bi].pins = pins;
  return next;
}

/** The open band the other way round: its first pin becomes its end, to stretch on from there. */
export function reverseOpen(board) {
  const open = openBand(board);
  if (!open || open.pins.length < 2) return board;
  const next = copyBoard(board);
  openBand(next).pins.reverse();
  return next;
}

/** In a copy or mirror round: the indexes of the closed bands that do not fit (`check`), which a tap on a corner or a
 *  finger pulling one can still change. */
export function looseBands(board, round) {
  const out = [];
  board.bands.forEach((b, i) => {
    if (b.closed && !check(b.pins, round).ok) out.push(i);
  });
  return out;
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

// ---------- a stretching finger ----------

/** A stretching finger hooks a pin this close (board units: one step between pins is 1): 8-10 and the big free board. */
export const HOOK = 0.36;
/** The reach per age and free board (Mark, 26 Dec 2026: "zeker ruimte voor verbetering in standaardfunctionaliteit"):
 *  bigger for 3-5 and 6-7, whose fingers aim less precisely; on the big 9 x 9 board the pins are close, so as before. */
export const HOOKS = Object.freeze({ t1: 0.42, t2: 0.4, t3: HOOK, s5: 0.42, s9: HOOK });
export const hookFor = (id) => HOOKS[id] ?? HOOK;
/** A finger lifted this much further from a pin than its reach still lays the band on it (the pin shows it first). */
export const SNAP_MORE = 0.06;
/** A pin hooked on the way that lies closer than this to the straight line from the corner before it to the pin the
 *  finger hooks next can be one only passed (`passedBy`): one across and two down passes 0.447 from the pins beside it,
 *  two across and three down 0.277. A finger that bows toward such a pin by less than half the gap only passed it. */
export const PASS_GAP = 0.5;
/** In a round, with the shape to copy as a guide (`passedRun`'s `places`): pins up to this far beside the line (45
 *  degrees: 0.707) are let go when the band without them follows a place of the shape and with them does not, unless
 *  the finger came onto the pin (within PASS_ON); and a pin the shape needs is never let go. */
export const PASS_WIDE = 0.75;
export const PASS_ON = 0.12;
/** The finger's points this close to such a pin tell whether it went to the pin or only past it. */
export const PASS_NEAR = 0.6;
/** At most this many pins in a row are let go at once (a steep side passes two, one on either side). */
export const PASS_RUN = 3;

/** The pin a stretching finger at point q (board units) hooks: the nearest pin when within `hook` and not `last`. */
export function hookAt(q, n, last = null, hook = HOOK) {
  const p = [Math.max(0, Math.min(n - 1, Math.round(q[0]))), Math.max(0, Math.min(n - 1, Math.round(q[1])))];
  if (Math.hypot(q[0] - p[0], q[1] - p[1]) >= hook || samePin(p, last)) return null;
  return p;
}

/** Pin p beside the straight line a-b (not on it, between its ends, closer than PASS_WIDE): its gap to the line and how
 *  far the finger (`path`, its points near p) came from the line towards it; null otherwise. */
function passGeom(a, p, b, path) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (!len) return null;
  const side = cross(a, b, p) / len;
  const gap = Math.abs(side);
  if (gap < 1e-9 || gap >= PASS_WIDE) return null;
  const along = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (len * len);
  if (along <= 0 || along >= 1) return null;
  let dev = -Infinity;
  for (const q of path) if (Math.hypot(q[0] - p[0], q[1] - p[1]) < PASS_NEAR) dev = Math.max(dev, (cross(a, b, q) / len) * Math.sign(side));
  return { gap, dev };
}
const passedPlain = (g, gapMax = PASS_GAP) => g.gap < gapMax && g.dev < g.gap / 2;
/** Until round 2 (and with the flag 'elastiek-losmaken' off): only pins closer than HOOK could be ones passed. */
export const PASS_GAP_BEFORE = HOOK;

/**
 * Whether pin p, hooked by a stretching finger between band pin a and the pin b it hooks next, was only passed (Mark,
 * 26 Dec 2026: "Diagonaal gaat heel moeilijk"): a straight stretch along a slanted side comes close to the pins beside
 * it. p was passed when it lies close beside the straight line a-b (closer than PASS_GAP, not on it: a pin on a straight
 * side changes nothing) and the finger's points near p (`path`, board units) kept on the line's half of the gap: the
 * finger went along the line, not to the pin. Pins only for the line, so a shaky finger cannot make a corner look like
 * a pin passed (the Opus review of 26 Dec 2026).
 */
export function passedBy(a, p, b, path) {
  const g = passGeom(a, p, b, path);
  return !!g && passedPlain(g);
}

const pinKey = (p) => `${p[0]},${p[1]}`;

/** Whether the open band of `board` (or the band `bi` it closed) follows one of the round's places so far. */
function fitsPlaces(board, bi, places) {
  const band = board.bands[bi];
  if (!band) return false;
  return band.closed ? places.some((pl) => sameShape(band.pins, pl, { move: false })) : places.some((pl) => follow(band.pins, pl));
}

/**
 * How many of the open band's last pins to let go before the stretching finger hooks pin p (0: none): the longest run
 * of at most PASS_RUN pins at the end, all hooked in this stretch (`hooked`: pin key -> index in `path` when it was
 * hooked; the pin the stretch started on is not in it), that the finger only passed on its way from the corner before
 * them to p (`passedBy`), with p still hooking on without them ('add' or 'close'). A steep side passes two pins, the
 * second hooked before the line to the side's end is known: both go when the finger gets there.
 * In a round (`places`: `placements`), the shape guides it: when the band without the run follows a place and with
 * it does not, pins up to PASS_WIDE beside the line go unless the finger came onto them (PASS_ON); when only the band
 * with them follows, they stay; otherwise as without a round.
 */
export function passedRun(board, p, hooked, path, colour = COLOURS[0], places = null, passGap = PASS_GAP) {
  const open = openBand(board);
  if (!open) return 0;
  const bi = board.bands.indexOf(open);
  const pins = open.pins;
  for (let k = Math.min(PASS_RUN, pins.length - 1); k >= 1; k--) {
    const run = pins.slice(pins.length - k);
    if (!run.every((x) => hooked.has(pinKey(x)))) continue;
    // judged from the corner before the run: back over the pins on the straight run that leads to it
    let i = pins.length - k - 1;
    const first = run[0];
    while (i > 0 && cross(pins[i - 1], pins[i], first) === 0 && (pins[i][0] - pins[i - 1][0]) * (first[0] - pins[i][0]) + (pins[i][1] - pins[i - 1][1]) * (first[1] - pins[i][1]) > 0) i--;
    const a = pins[i];
    const since = path.slice(hooked.get(pinKey(a)) ?? 0);
    const geos = run.map((x) => passGeom(a, x, p, since));
    if (geos.some((g) => !g)) continue;
    let without = board;
    for (let j = 0; j < k; j++) without = dropLast(without);
    const next = touchPin(without, p, colour);
    if (next.event !== 'add' && next.event !== 'close') continue;
    let ok = geos.every((g) => passedPlain(g, passGap));
    if (places?.length) {
      const kept = touchPin(board, p, colour);
      const fw = fitsPlaces(next.board, bi, places);
      const fk = (kept.event === 'add' || kept.event === 'close') && fitsPlaces(kept.board, bi, places);
      if (fw && !fk) ok = geos.every((g) => g.gap < PASS_GAP || g.dev < g.gap - PASS_ON);
      else if (fk && !fw) ok = false;
    }
    if (ok) return k;
  }
  return 0;
}

/** A stretching finger's trail: the pin it is on (`last`), its points (board units) and the pins it hooked (pin key ->
 *  index in `path`). The screen keeps it after the finger is lifted, so a stretch carried on from the band's end goes
 *  on judging the pins of before (a pin hooked just before a lift is still let go if the finger only passed it). */
export const newTrail = (q, last) => ({ last, path: [q], hooked: new Map() });

/** One point of a stretching finger: null, or { pin, letGo } when it hooks `pin` now after letting go of `letGo` pins
 *  it only passed (`passedRun`). `snap`: the finger is lifted here, so a pin a little further than its reach counts. */
export function stretchStep(board, trail, q, n, { colour = COLOURS[0], hook = HOOK, places = null, snap = false, passGap = PASS_GAP } = {}) {
  trail.path.push(q);
  const p = hookAt(q, n, trail.last, snap ? hook + SNAP_MORE : hook);
  if (!p) return null;
  trail.last = p;
  return { pin: p, letGo: passedRun(board, p, trail.hooked, trail.path, colour, places, passGap) };
}

/** The trail after a pin was let go (`before`: the open band's last pin then). */
export const trailLetGo = (trail, before) => trail.hooked.delete(pinKey(before));
/** The trail after the finger touched `pin` with this event (`before`: the open band's pins then). */
export function trailTouched(trail, pin, event, before) {
  if (event === 'add') trail.hooked.set(pinKey(pin), trail.path.length - 1);
  if (event === 'back' && before) trail.hooked.delete(pinKey(before[before.length - 1]));
  if (event === 'shorten' && before) {
    trail.hooked.delete(pinKey(before[before.length - 1]));
    trail.hooked.set(pinKey(pin), trail.path.length - 1);
  }
}

/**
 * One continuous stretch by a finger along these points (board units), as the screen does it (elastiek.js, the
 * pointer moves): the first point starts the band or picks up the open band's last pin within `grab`, every later
 * point hooks the pin it comes within `hook` of (`hookAt`), a pin hooked on the way that the finger only passed is let
 * go again when the next pin hooks (`passedRun`, guided by `places` in a round), and with `snap` the last point lays the
 * band on a pin a little further off too. With `trail` (the result of a stretch before) the finger carries on from
 * the band's end where it was lifted. For the tests; returns { board, event, events, trail }.
 */
export function stretch(board, points, n, { colour = COLOURS[0], grab = 0.7, hook = HOOK, places = null, snap = false, trail = null, passGap = PASS_GAP, shorten = true } = {}) {
  const q0 = points[0];
  let r = { board, event: 'same' };
  const events = [];
  if (trail) trail.path.push(q0);
  else {
    const open = openBand(board);
    const lastPin = open?.pins[open.pins.length - 1];
    const near = [Math.max(0, Math.min(n - 1, Math.round(q0[0]))), Math.max(0, Math.min(n - 1, Math.round(q0[1])))];
    const last = lastPin && Math.hypot(q0[0] - lastPin[0], q0[1] - lastPin[1]) < grab ? lastPin : near;
    r = touchPin(board, last, colour, { shorten });
    events.push(r.event);
    board = r.board;
    trail = newTrail(q0, last);
    if (r.event === 'close') return { board, event: r.event, events, trail };
  }
  const rest = points.slice(1);
  rest.forEach((q, j) => {
    if (r.event === 'close') return;
    const step = stretchStep(board, trail, q, n, { colour, hook, places, snap: snap && j === rest.length - 1, passGap });
    if (!step) return;
    for (let k = step.letGo; k > 0; k--) {
      const pins = openBand(board).pins;
      trailLetGo(trail, pins[pins.length - 1]);
      board = dropLast(board);
      events.push('passed');
    }
    const before = openBand(board)?.pins;
    r = touchPin(board, step.pin, colour, { shorten });
    board = r.board;
    events.push(r.event);
    trailTouched(trail, step.pin, r.event, before);
  });
  return { board, event: r.event, events, trail };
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
 * The help: which pin to go to next. { pin, place } (the next corner of a place the open band follows, or a corner of
 * the place most in the middle when no band is open), { pin, release: true, place } (a pin to tap so the band lets go
 * of it: a pin in the middle of the open band, or a corner of a band that did not fit, after which it follows or fits a
 * place), or { undo: true, place } when nothing else helps (take the last bit off with the undo button). A new band's
 * first pin is never a corner of a band that did not fit (a tap there lets that band go).
 */
export function nextHint(board, round, n, { letGo = true } = {}) {
  const places = placements(round, n);
  const open = openBand(board);
  if (!letGo) {
    // as until round 2 (the flag 'elastiek-losmaken' off): no band lets go by a tap
    if (!open) return { pin: corners(places[0])[0], place: places[0] };
    for (const place of places) {
      const f = follow(open.pins, place);
      if (f) return { pin: f.next, place };
    }
    return { undo: true, place: places[0] };
  }
  if (!open) {
    const loose = looseBands(board, round);
    for (let k = loose.length - 1; k >= 0; k--) {
      const bi = loose[k];
      const band = board.bands[bi];
      for (const c of corners(band.pins)) {
        const next = releasePin(board, bi, band.pins.findIndex((p) => samePin(p, c)));
        if (next === board || !check(next.bands[bi].pins, round).ok) continue;
        return { pin: c, release: true, place: places.find((pl) => sameShape(next.bands[bi].pins, pl, { move: false })) || places[0] };
      }
    }
    const taken = loose.flatMap((i) => corners(board.bands[i].pins));
    for (const place of places) for (const c of corners(place)) if (!taken.some((t) => samePin(t, c))) return { pin: c, place };
    return { undo: true, place: places[0] };
  }
  for (const place of places) {
    const f = follow(open.pins, place);
    if (f) return { pin: f.next, place };
  }
  const bi = board.bands.indexOf(open);
  for (let i = 1; i < open.pins.length - 2; i++) {
    if (!bendAt(open.pins, i)) continue;
    const without = openBand(releasePin(board, bi, i)).pins;
    const place = places.find((pl) => follow(without, pl));
    if (place) return { pin: open.pins[i], release: true, place };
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
