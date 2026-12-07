// Planeten (Planets): the geometry of the turning solar system, pure (tested in tests/planeten.test.js and
// tests/planeten.solvable.test.js).
//
// The solar system is drawn in a square seen from above: the Sun in the middle, one round orbit per planet
// of the round (in order from the Sun), and on each orbit the spot where its planet goes. Everything is
// in units of half the square (the centre is 0,0, the edge is 1; y points down like the screen). A child
// turns it with a finger: the whole system turns by `rot` (radians); the orbits are circles, so a spot
// only travels along its own orbit and never leaves the square, at any angle.
//
// The spots: `LAYOUTS[n]` gives, for a round of n planets, the size of a spot (its radius) and the angle
// of each spot on its orbit, found once by a search so that no two spots ever overlap (they keep at
// least SPACING times their size apart, at any angle, as the whole system turns as one). Fewer planets,
// bigger spots: 3-5 gets three or four big ones.
//
// The turning is calm: a drag follows the finger directly (`turnBy`); on letting go the system coasts a
// little (`releaseSpin`, at most MAX_SPIN, slowing down within a fraction of a second, `coast`), and with
// reduced motion not at all. It never turns by itself otherwise.

/** The Sun's radius in the middle (in half-square units); the first orbit keeps SUN_GAP clear of it. */
export const SUN_R = 0.15;
export const SUN_GAP = 0.05;
/** Room between the outermost spot and the edge of the square. */
export const EDGE = 0.02;
/** No two spots closer than SPACING times the width of a spot (tested). */
export const SPACING = 1.12;

/** Per number of planets: the spot radius and each spot's angle on its orbit (degrees, the first at 0). */
export const LAYOUTS = Object.freeze({
  3: Object.freeze({ spot: 0.27, angles: Object.freeze([0, 143, 244]) }),
  4: Object.freeze({ spot: 0.26, angles: Object.freeze([0, 190, 99, 272]) }),
  5: Object.freeze({ spot: 0.235, angles: Object.freeze([0, 134, 214, 283, 68]) }),
  6: Object.freeze({ spot: 0.22, angles: Object.freeze([0, 251, 121, 184, 62, 305]) }),
  7: Object.freeze({ spot: 0.205, angles: Object.freeze([0, 270, 101, 161, 214, 51, 316]) }),
  8: Object.freeze({ spot: 0.195, angles: Object.freeze([0, 287, 200, 96, 146, 49, 244, 325]) }),
});

/** Where a round starts turned (radians): the first spot up and to the right, not on a straight line. */
export const START_ROT = -0.5;

/**
 * The layout for n planets (3 to 8): `{ n, spot, orbits: [radius per planet, from the Sun out], angles:
 * [radians] }`. The orbits are spread evenly from just outside the Sun to the edge.
 */
export function orbitLayout(n) {
  const L = LAYOUTS[n];
  if (!L) throw new Error(`no layout for ${n} planets`);
  const s = L.spot;
  const r0 = SUN_R + SUN_GAP + s;
  const r1 = 1 - s - EDGE;
  const orbits = L.angles.map((_, k) => (n === 1 ? r0 : r0 + ((r1 - r0) * k) / (n - 1)));
  return { n, spot: s, orbits, angles: L.angles.map((d) => (d * Math.PI) / 180) };
}

/** The centre of spot k (0 = nearest the Sun) when the system is turned by `rot`: [x, y]. */
export function spotXY(lay, k, rot) {
  const a = lay.angles[k] + rot;
  return [lay.orbits[k] * Math.cos(a), lay.orbits[k] * Math.sin(a)];
}

/** How far a drop may land from its own spot and still snap in (in spot radii): generous. */
export const SNAP_OWN = 1.6;
/** A drop counts on another spot only right on it (in spot radii). */
export const SNAP_OTHER = 1;

/**
 * Where a planet dropped at (x, y) goes. `own`: the spot it belongs to; `open`: which spots are still
 * empty (a filled spot takes nothing). The nearest empty spot decides: if that is its own and the drop is
 * within SNAP_OWN of it, it snaps in; if it is another, only a drop right on it (SNAP_OTHER) counts as a
 * try there, otherwise its own still takes it when near enough. Anything else: null (it floats back,
 * nothing counted). Returns the spot index or null.
 */
export function dropSpot(lay, rot, x, y, own, open) {
  let near = null;
  let nearD = Infinity;
  for (let k = 0; k < lay.n; k++) {
    if (!open[k]) continue;
    const [sx, sy] = spotXY(lay, k, rot);
    const d = Math.hypot(x - sx, y - sy);
    if (d < nearD) {
      nearD = d;
      near = k;
    }
  }
  if (near === null) return null;
  const s = lay.spot;
  const [ox, oy] = spotXY(lay, own, rot);
  const ownD = open[own] ? Math.hypot(x - ox, y - oy) : Infinity;
  if (near === own) return ownD <= SNAP_OWN * s ? own : null;
  if (nearD <= SNAP_OTHER * s) return near;
  return ownD <= SNAP_OWN * s ? own : null;
}

/** The angle (radians, -PI..PI] from the centre to (x, y), or null inside the Sun (too jumpy to follow). */
export function angleAt(x, y) {
  return Math.hypot(x, y) < SUN_R ? null : Math.atan2(y, x);
}

/** How far the system turns when the finger goes from angle a to angle b: the short way round. */
export function turnBy(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d <= -Math.PI) d += 2 * Math.PI;
  return d;
}

/** The fastest the system ever coasts after letting go (radians per ms: 0.9 rad/s, about 50° a second). */
export const MAX_SPIN = 0.0009;
/** How quickly the coasting dies out (ms; after 4 of these it has all but stopped). */
export const SPIN_FADE_MS = 220;
/** Below this it stops (radians per ms). */
export const SPIN_STOP = 0.00003;

/**
 * The speed the system keeps on letting go: from the last samples of the drag (`[{ t, rot }]`, ms and
 * radians, the newest last) over the last 100 ms, capped at MAX_SPIN; 0 with reduced motion, after a
 * pause, or when too slow to notice.
 */
export function releaseSpin(samples, reduced) {
  if (reduced || !samples || samples.length < 2) return 0;
  const last = samples[samples.length - 1];
  const recent = samples.filter((s) => last.t - s.t <= 100);
  const first = recent[0];
  const dt = last.t - first.t;
  if (dt < 16) return 0;
  const v = (last.rot - first.rot) / dt;
  if (Math.abs(v) < SPIN_STOP) return 0;
  return Math.max(-MAX_SPIN, Math.min(MAX_SPIN, v));
}

/** The coasting speed after dt ms more (0 once it is too slow to notice). */
export function coast(v, dt) {
  const next = v * Math.exp(-Math.max(0, dt) / SPIN_FADE_MS);
  return Math.abs(next) < SPIN_STOP ? 0 : next;
}

/** How far it can coast at most after letting go (radians): MAX_SPIN × SPIN_FADE_MS, about 11°. */
export const MAX_COAST = MAX_SPIN * SPIN_FADE_MS;
