// Verbind de puntjes: the rules, pure (no DOM). The dots of a picture (spread over its outline), what each dot is
// called (1, 2, 3 …; A, B, C …; or counting on in jumps: 2, 4, 6 …), where its name sits (never on a line, a dot or
// another name), and what a tap does: the next dot joins the line; another dot only shows the next one with a calm
// orange ring and a kind line (never "wrong"); the last dot closes the drawing. Stars count the taps on another dot
// and the light bulb, never time.
import { SHAPES, SETS, SMOOTH, ROUND, smoothSegs, pictureFor } from './pictures.js';

export const SIZE = 200; // the page, in its own units
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; // the same order in all five languages (no Ñ, IJ or umlauts: docs/games/puntjes.md)
/** A dot's radius and its name's font size, in page units: big for 3-5, smaller from 6. */
export const DOT_R = Object.freeze({ big: 6, small: 4 });
export const FONT = Object.freeze({ big: 12, small: 8.5 });
/** No two dots closer than this (page units): at the smallest board (about 290 px) still about 17 px apart. */
export const MIN_GAP = 12;
/** A tap within this distance of a dot is a tap on that dot (the nearest one); a finger dragged within DRAG_R of
 *  the next dot joins it. Both in page units. */
export const TAP_R = 24;
export const DRAG_R = 11;

/** What dot `i` (0-based) is called. */
export function labelOf(kind, i, step = 1) {
  if (kind === 'abc') return LETTERS[i] ?? '';
  if (kind === 'skip') return String((i + 1) * step);
  return String(i + 1);
}

/** The size of a picture's dots and names. */
export const sizeOf = (pic) => (pic.set === 's10' ? 'big' : 'small');

/**
 * The dots: every corner of the outline, and the rest spread over its sides (each next one on the side whose dots are
 * furthest apart), in the order they are joined. Always `count` dots, never fewer than the corners. With `curve`
 * (smoothSegs of the outline, 'puntjes-glad') the dots between two corners sit on that side's curve, evenly along it,
 * instead of on the straight side; how many go on each side stays the same.
 */
export function dotsFor(outline, count, curve = null) {
  const k = outline.length;
  if (count < k) throw new Error(`${count} dots for ${k} corners`);
  const len = outline.map((p, i) => dist(p, outline[(i + 1) % k]));
  // one dot at a time on the side whose dots are furthest apart, so the dots stay as far apart as they can
  const per = len.map(() => 0);
  for (let e = count - k; e > 0; e--) {
    let best = 0;
    for (let i = 1; i < k; i++) if (len[i] / (per[i] + 1) > len[best] / (per[best] + 1) + 1e-9) best = i;
    per[best]++;
  }
  const out = [];
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % k];
    out.push([p[0], p[1]]);
    for (let s = 1; s <= per[i]; s++) {
      const f = s / (per[i] + 1);
      if (curve) out.push(alongCubic(curve[i], f).map(r1));
      else out.push([r1(p[0] + (q[0] - p[0]) * f), r1(p[1] + (q[1] - p[1]) * f)]);
    }
  });
  return out;
}

/** The point a fraction `f` of the way along the cubic curve [a, c1, c2, b], measured along the curve. */
export function alongCubic([a, c1, c2, b], f) {
  const at = (t) => {
    const u = 1 - t;
    return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * b[k]);
  };
  const N = 200;
  const pts = Array.from({ length: N + 1 }, (_, i) => at(i / N));
  const len = [0];
  for (let i = 1; i <= N; i++) len.push(len[i - 1] + dist(pts[i - 1], pts[i]));
  const want = len[N] * f;
  let i = 1;
  while (i < N && len[i] < want) i++;
  const g = (want - len[i - 1]) / (len[i] - len[i - 1] || 1);
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * g, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * g];
}

/** A name's size as a circle (page units) for a name of `len` characters at font size `f`. */
export const labelR = (len, f) => f * (0.38 + 0.3 * (len - 1)) + 1;

/**
 * Where each dot's name sits: first straight out from the drawing (along the corner's bisector), else turned a bit
 * further round, else a little further away, so it never covers a line, a dot or another name and stays on the page.
 * Returns [{ x, y, r }] per dot, and `ok`: false when some name found no free spot (tests: never for a picture).
 */
export function placeLabels(dots, labels, size = 'small') {
  const dotR = DOT_R[size];
  const f = FONT[size];
  const n = dots.length;
  const placed = [];
  let ok = true;
  const segs = dots.map((p, i) => [p, dots[(i + 1) % n]]);
  for (let i = 0; i < n; i++) {
    const p = dots[i];
    const r = labelR(labels[i].length, f);
    const out = outward(dots, i);
    const base = Math.atan2(out[1], out[0]);
    let best = null;
    let bestScore = -Infinity;
    for (const d of [dotR + r + 1.5, dotR + r + 4, dotR + r + 7]) {
      for (const turn of [0, 25, -25, 50, -50, 75, -75, 100, -100, 130, -130, 160, -160, 180]) {
        const a = base + (turn * Math.PI) / 180;
        const c = [p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d];
        const score = room(c, r, i);
        if (score >= 0) {
          best = c;
          bestScore = score;
          break;
        }
        if (score > bestScore) {
          bestScore = score;
          best = c;
        }
      }
      if (bestScore >= 0) break;
    }
    if (bestScore < 0) ok = false;
    placed.push({ x: r1(best[0]), y: r1(best[1]), r });
  }
  return { spots: placed, ok };

  /** How much room a name at `c` has (>= 0: free; the most negative overlap otherwise). */
  function room(c, r, i) {
    let worst = Infinity;
    worst = Math.min(worst, c[0] - r, c[1] - r, SIZE - c[0] - r, SIZE - c[1] - r);
    for (let j = 0; j < n; j++) worst = Math.min(worst, dist(c, dots[j]) - r - dotR - (j === i ? 0.5 : 1));
    for (const q of placed) worst = Math.min(worst, dist(c, [q.x, q.y]) - r - q.r - 0.5);
    for (const [a, b] of segs) worst = Math.min(worst, segDist(c, a, b) - r * 0.85);
    return worst;
  }
}

/** The direction away from the drawing at dot `i`: the bisector of its corner, pointing out of the outline. */
export function outward(dots, i) {
  const n = dots.length;
  const p = dots[i];
  const a = dots[(i - 1 + n) % n];
  const b = dots[(i + 1) % n];
  const u = unit([p[0] - a[0], p[1] - a[1]]);
  const v = unit([p[0] - b[0], p[1] - b[1]]);
  let d = [u[0] + v[0], u[1] + v[1]];
  if (Math.hypot(d[0], d[1]) < 1e-6) d = [-(b[1] - a[1]), b[0] - a[0]]; // on a straight side: square to it
  d = unit(d);
  const probe = [p[0] + d[0] * 2, p[1] + d[1] * 2];
  return inside(probe, dots) ? [-d[0], -d[1]] : d;
}

/** Is point `p` inside the polygon `poly` (even-odd)? */
export function inside(p, poly) {
  let inn = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inn = !inn;
  }
  return inn;
}

/** Everything a picture needs on the board: { pic, shape, dots, labels, spots, size }. `smooth` ('puntjes-glad'): a
 *  round picture's dots on its smooth line (ROUND), the line its finished drawing follows. */
export function boardFor(id, { smooth = false } = {}) {
  const pic = pictureFor(id);
  if (!pic) return null;
  const shape = SHAPES[pic.shape];
  const curve = smooth && ROUND[pic.shape] ? smoothSegs(shape.outline, ROUND[pic.shape]) : null;
  const dots = dotsFor(shape.outline, pic.count, curve);
  const labels = dots.map((_, i) => labelOf(pic.kind, i, pic.step));
  const size = sizeOf(pic);
  const { spots, ok } = placeLabels(dots, labels, size);
  return { pic, shape, dots, labels, spots, size, ok };
}

/** The colouring page of a picture, for Kleurplaten's pageSvg: the background (no outline) and the parts. */
export function pageOf(shapeId, { smooth = false } = {}) {
  const s = SHAPES[shapeId];
  const fix = (smooth && SMOOTH[shapeId]) || {}; // 'puntjes-glad': the round parts drawn smooth, the same ids
  return {
    id: `puntjes-${shapeId}`,
    viewBox: `0 0 ${SIZE} ${SIZE}`,
    stroke: 3,
    regions: [{ id: 'bg', d: `M0 0H${SIZE}V${SIZE}H0Z`, line: false }, ...s.parts.map(([id, d]) => ({ id, d: fix[id] || d }))],
    deco: s.deco || '',
  };
}

/** A part's name key: its id without its number ('window2' -> 'window'). */
export const partKey = (id) => id.replace(/\d+$/, '');
export const partNum = (id) => (/\d+$/.exec(id) || [''])[0];

// ---------- play ----------

/** A new round: nothing joined yet; dot 0 is the first to tap. */
export function newPlay(count) {
  return { count, next: 0, misses: 0, help: 0, ring: -1, done: false };
}

/**
 * A tap on dot `i`. Returns { play, kind }: 'join' (the next dot, joined), 'done' (the last one: the drawing closes),
 * 'hint' (another dot: the next one gets the orange ring, a miss is counted once per dot it waited for), 'none'.
 */
export function tapDot(play, i) {
  if (play.done || !Number.isInteger(i) || i < 0 || i >= play.count) return { play, kind: 'none' };
  if (i === play.next) {
    const next = play.next + 1;
    const done = next >= play.count;
    return { play: { ...play, next: done ? play.count : next, ring: -1, done }, kind: done ? 'done' : 'join' };
  }
  if (i < play.next) return { play, kind: 'none' }; // a dot already joined: nothing (no hint, no miss)
  const first = play.ring !== play.next; // only the first miss on the way to this dot counts
  return { play: { ...play, ring: play.next, misses: play.misses + (first ? 1 : 0) }, kind: 'hint' };
}

/** The light bulb: the next dot gets the ring (counted as help once per dot). */
export function askHelp(play) {
  if (play.done || play.ring === play.next) return play;
  return { ...play, ring: play.next, help: play.help + 1 };
}

/** Stars: 3 with at most one miss and no help, 2 with up to three, else 1. Never time. */
export function starsFor(misses, help) {
  const n = misses + help;
  return n <= 1 && help === 0 ? 3 : n <= 3 ? 2 : 1;
}

/** The dot nearest to (x, y) in page units, within `max`; -1 when none. */
export function nearestDot(dots, x, y, max = TAP_R) {
  let best = -1;
  let bd = max;
  dots.forEach((p, i) => {
    const d = Math.hypot(p[0] - x, p[1] - y);
    if (d <= bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

/** The next picture after `id` in the menu's order, or null after the last. */
export function nextId(id, setIds, perSet) {
  const [set, n] = String(id).split('-');
  if (Number(n) < perSet) return `${set}-${Number(n) + 1}`;
  const k = setIds.indexOf(set);
  return k >= 0 && k + 1 < setIds.length ? `${setIds[k + 1]}-1` : null;
}

export { SETS };

// ---------- geometry ----------

function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
function unit(v) {
  const l = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / l, v[1] / l];
}
function segDist(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}
function r1(v) {
  return Math.round(v * 10) / 10;
}
export { dist, segDist };
