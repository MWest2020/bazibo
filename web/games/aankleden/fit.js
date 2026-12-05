// Aankleden's tailor (pure, no DOM; tested in tests/aankleden.test.js): the clothes are cut to the
// three friends of Disco (Blokje the cube, Bol the ball, Punt the triangle), from the same numbers
// Disco draws them with (`BUILD` in disco/art.js), so every piece lines up with every friend.
//
// A friend stands in the viewBox 0 0 100 140 (the dancer's own); the dressing room shows a wider
// window (`VIEWBOX`) so wings, hats and tails have room. Body-fitted clothes (shirts, trousers,
// skirts, dresses) are closed paths made here from the body's outline: `halfWidth(id, y)` is the
// body's half width at height y (all three are symmetric round x = 50). Accessories are drawn in
// their own small frame (items-art.js) and placed at the friend's `ANCHORS`.
import { BUILD } from '../disco/art.js';

export const FRIENDS = Object.freeze(['blokje', 'bol', 'punt']);
export const VIEWBOX = Object.freeze({ x: -26, y: -4, w: 152, h: 150 });
export const viewBoxText = (v = VIEWBOX) => `${v.x} ${v.y} ${v.w} ${v.h}`;

const r1 = (n) => Math.round(n * 10) / 10;

/** The body's half width at height y (0 above or below it). */
export function halfWidth(id, y) {
  if (id === 'bol') {
    const d = y - 62;
    return Math.abs(d) >= 34 ? 0 : Math.sqrt(34 * 34 - d * d);
  }
  if (id === 'punt') return y < 20 || y > 96 ? 0 : (36 * (y - 20)) / 76;
  // blokje: a square of 66 with corners of radius 12
  if (y < 28 || y > 94) return 0;
  if (y < 40) return 21 + Math.sqrt(144 - (40 - y) ** 2);
  if (y > 82) return 21 + Math.sqrt(Math.max(0, 144 - (y - 82) ** 2));
  return 33;
}

/**
 * Where a shirt starts on each friend: `top` (the line of the arms), and the neckline, a U under
 * the face so the cheeks and the smile stay free (`nw` its half width, down to `neck` under the
 * smile, straight down to `mid` first). Punt's face fills its whole width, so its shirt starts
 * under the smile in a straight line (`nw` null).
 */
export const SHIRT = Object.freeze({
  blokje: Object.freeze({ top: 48, nw: 26, mid: 66, neck: 76 }),
  bol: Object.freeze({ top: 50, nw: 26, mid: 68, neck: 78 }),
  punt: Object.freeze({ top: 84, nw: null, mid: 84, neck: 84 }),
});

/**
 * Where an accessory goes on each friend, in the friend's own units, with its scale:
 * neck (tie, bow tie, scarf: under the smile), head (on top), clips (two, left and right, with
 * their turn), flower (top right), eyes (glasses: the middle between the eyes and the face's
 * scale), back (wings: the body's middle), tail (inside the lower right side, so it grows out of
 * the body), cape (x, y and its scale across and down, so its top fits inside the body).
 */
export const ANCHORS = Object.freeze({
  blokje: Object.freeze({
    neck: [50, 75, 1],
    tie: [50, 74, 0.8],
    head: [50, 30, 1.35],
    clips: [[27, 35, -35], [73, 35, 35], 1.3],
    flower: [72, 35, 1.3],
    eyes: [50, 58, 1],
    back: [50, 61, 1],
    tail: [76, 89, 1],
    cape: [50, 61, 1, 1],
  }),
  bol: Object.freeze({
    neck: [50, 77, 0.95],
    tie: [50, 76, 0.75],
    head: [50, 30, 1.35],
    clips: [[31, 37, -40], [69, 37, 40], 1.3],
    flower: [68, 37, 1.3],
    eyes: [50, 60, 1],
    back: [50, 62, 1],
    tail: [66, 88, 1],
    cape: [50, 68, 0.8, 1],
  }),
  punt: Object.freeze({
    neck: [50, 85, 0.8],
    tie: [50, 84, 0.5],
    head: [50, 20, 0.95],
    clips: [[41, 41, -62], [59, 41, 62], 1],
    flower: [58, 38, 1],
    eyes: [50, 70, 0.85],
    back: [50, 72, 0.95],
    tail: [81, 94, 0.95],
    cape: [50, 87, 0.65, 0.75],
  }),
});

/** The two ankles of a friend (where its legs end; shoes stand there): [[x, y], [x, y]], left first. */
export function ankles(id) {
  const b = BUILD[id] || BUILD.blokje;
  return [[50 - (b.hipX + 2), 128], [50 + (b.hipX + 2), 128]];
}

const pt = ([x, y]) => `${r1(x)} ${r1(y)}`;
const poly = (pts) => `M${pts.map(pt).join('L')}Z`;

/** The body's left and right edges from y0 down to y1, as points (left side top to bottom, then right bottom to top). */
function sides(id, y0, y1, inset = 0) {
  const left = [];
  const right = [];
  const n = Math.max(2, Math.ceil(Math.abs(y1 - y0) / 1.5));
  for (let k = 0; k <= n; k++) {
    const y = y0 + ((y1 - y0) * k) / n;
    const w = Math.max(0, halfWidth(id, y) - inset);
    left.push([50 - w, y]);
    right.unshift([50 + w, y]);
  }
  return { left, right };
}

/** The shirt's body: the friend's body from the arm line down, with the neckline cut out. */
export function shirtPath(id) {
  const b = BUILD[id] || BUILD.blokje;
  const s = SHIRT[id] || SHIRT.blokje;
  const { left, right } = sides(id, s.top, b.bottom);
  let d = `M${left.map(pt).join('L')}L${right.map(pt).join('L')}`;
  if (s.nw) {
    const nw = s.nw;
    d += `L${pt([50 + nw, s.top])}L${pt([50 + nw, s.mid])}Q${pt([50 + nw, s.neck])} ${pt([50, s.neck])}Q${pt([50 - nw, s.neck])} ${pt([50 - nw, s.mid])}L${pt([50 - nw, s.top])}`;
  }
  return `${d}Z`;
}

/** A band along the bottom of the body, `h` high (the shirt's hem, a dress's waist). */
export function hemPath(id, h = 7) {
  const b = BUILD[id] || BUILD.blokje;
  const { left, right } = sides(id, b.bottom - h, b.bottom);
  return poly([...left, ...right]);
}

/** Where the body's middle is, below the face, for a pocket or a picture on a shirt. */
export function chestSpot(id) {
  const b = BUILD[id] || BUILD.blokje;
  const s = SHIRT[id] || SHIRT.blokje;
  const y = (s.neck + b.bottom) / 2;
  return [50 + Math.min(halfWidth(id, y) * 0.45, 14), y];
}

/**
 * Where a sleeve starts: the body's edge at the arm line, or, where the shirt starts below the arms
 * (Punt, whose face fills its width), the shirt's top corner, so the sleeve always joins the shirt.
 */
function sleeveRoot(id, side) {
  const b = BUILD[id] || BUILD.blokje;
  const s = SHIRT[id] || SHIRT.blokje;
  const y = Math.max(b.shoulderY, s.top + 3);
  return [50 + side * (halfWidth(id, y) - 3), y];
}

/**
 * A sleeve as a closed path: from the body's edge at the arm line along the arm, `reach` of the
 * way to the hand (0.45 short, 0.85 long), `w` half wide. side -1 is the friend's left (our left).
 */
export function sleevePath(id, side, reach = 0.45, w = 6.5) {
  const b = BUILD[id] || BUILD.blokje;
  const sy = b.shoulderY;
  const x0 = side < 0 ? 20 : 80;
  const hand = [x0 + side * 16, sy + 18];
  const edge = sleeveRoot(id, side);
  const end = [x0 + (hand[0] - x0) * reach, sy + (hand[1] - sy) * reach];
  const dx = end[0] - edge[0];
  const dy = end[1] - edge[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const w2 = w + 1; // a little wider at the cuff
  return poly([
    [edge[0] + nx * w, edge[1] + ny * w],
    [end[0] + nx * w2, end[1] + ny * w2],
    [end[0] - nx * w2, end[1] - ny * w2],
    [edge[0] - nx * w, edge[1] - ny * w],
  ]);
}

/** The cuff at a sleeve's end (a band `h` long), for the long sleeves. */
export function cuffPath(id, side, reach = 0.85, w = 7.5, h = 4) {
  const b = BUILD[id] || BUILD.blokje;
  const sy = b.shoulderY;
  const x0 = side < 0 ? 20 : 80;
  const hand = [x0 + side * 16, sy + 18];
  const edge = sleeveRoot(id, side);
  const end = [x0 + (hand[0] - x0) * reach, sy + (hand[1] - sy) * reach];
  const dx = end[0] - edge[0];
  const dy = end[1] - edge[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const start = [end[0] - ux * h, end[1] - uy * h];
  const nx = -uy;
  const ny = ux;
  return poly([
    [start[0] + nx * w, start[1] + ny * w],
    [end[0] + nx * w, end[1] + ny * w],
    [end[0] - nx * w, end[1] - ny * w],
    [start[0] - nx * w, start[1] - ny * w],
  ]);
}

/** A trouser leg (closed path) from the hip down to `y1` (125 long, 109 short), `w` half wide. */
export function legPath(id, side, y1 = 125, w = 7.5) {
  const b = BUILD[id] || BUILD.blokje;
  const top = [50 + side * b.hipX, b.hipY - 2];
  const foot = [50 + side * (b.hipX + 2), 128];
  const t = (y1 - top[1]) / (foot[1] - top[1]);
  const end = [top[0] + (foot[0] - top[0]) * t, y1];
  return poly([
    [top[0] - w, top[1]],
    [top[0] + w, top[1]],
    [end[0] + w + 0.5, end[1]],
    [end[0] - w - 0.5, end[1]],
  ]);
}

/** A band at the bottom of a trouser leg (the hem), `h` high. */
export function legHemPath(id, side, y1 = 125, w = 8, h = 5) {
  const b = BUILD[id] || BUILD.blokje;
  const top = [50 + side * b.hipX, b.hipY - 2];
  const foot = [50 + side * (b.hipX + 2), 128];
  const at = (y) => top[0] + ((foot[0] - top[0]) * (y - top[1])) / (foot[1] - top[1]);
  return poly([
    [at(y1 - h) - w, y1 - h],
    [at(y1 - h) + w, y1 - h],
    [at(y1) + w, y1],
    [at(y1) - w, y1],
  ]);
}

/** The seat of the trousers: under the body, between the legs (the body hides its top). */
export function seatPath(id) {
  const b = BUILD[id] || BUILD.blokje;
  const y0 = b.hipY - 8;
  const y1 = b.hipY + 5;
  return poly([
    [50 - (b.hipX + 3), y0],
    [50 + (b.hipX + 3), y0],
    [50 + (b.hipX + 7.5), y1],
    [50 - (b.hipX + 7.5), y1],
  ]);
}

/**
 * A skirt (or a dress's skirt) under the body: from just inside the body's bottom, flaring out
 * `flare` wider and down `len`, with a gently rounded hem. Returns its path and its hem band.
 */
export function skirtShape(id, len = 20, flare = 11) {
  const b = BUILD[id] || BUILD.blokje;
  const y0 = b.bottom - 8;
  const top = Math.max(b.hipX + 6, halfWidth(id, b.bottom - 4) - 2);
  const bot = top + flare;
  const y1 = b.bottom + len;
  const at = (y) => top + ((bot - top) * (y - y0)) / (y1 - y0);
  const path = `M${pt([50 - top, y0])}L${pt([50 + top, y0])}L${pt([50 + bot, y1])}Q${pt([50, y1 + 6])} ${pt([50 - bot, y1])}Z`;
  const h = 5;
  const hem = `M${pt([50 - at(y1 - h), y1 - h])}Q${pt([50, y1 - h + 6])} ${pt([50 + at(y1 - h), y1 - h])}L${pt([50 + bot, y1])}Q${pt([50, y1 + 6])} ${pt([50 - bot, y1])}Z`;
  return { path, hem, top, bot, y0, y1 };
}

/**
 * Points inside a shirt (or dress top) for a pattern (dots, stars), at least `pad` from every
 * edge, below the neckline: a few, spread out, the same every time.
 */
export function patternSpots(id, pad = 5, step = 11) {
  const b = BUILD[id] || BUILD.blokje;
  const s = SHIRT[id] || SHIRT.blokje;
  const out = [];
  let row = 0;
  for (let y = s.neck + pad; y <= b.bottom - pad; y += step, row++) {
    const w = Math.min(halfWidth(id, y - pad), halfWidth(id, y + pad)) - pad;
    for (let x = 50 - w + (row % 2 ? step / 2 : 0); x <= 50 + w + 0.01; x += step) out.push([r1(x), r1(y)]);
  }
  return out;
}

/**
 * Where a pocket goes on a shirt with a hem band of `hem`: between the neckline and the band, to the
 * right; returns [x, y, h], its middle and the height that fits (at most 8).
 */
export function pocketSpot(id, hem = 5) {
  const b = BUILD[id] || BUILD.blokje;
  const s = SHIRT[id] || SHIRT.blokje;
  const top = s.neck + 1.5;
  const bot = b.bottom - hem - 1.5;
  const h = Math.min(8, bot - top);
  const y = (top + bot) / 2;
  return [50 + Math.min(halfWidth(id, y + h / 2) * 0.45, 14), y, h];
}

/** Buttons down a shirt's front: y positions between the neckline and the bottom, at most 3. */
export function buttonRows(id) {
  const b = BUILD[id] || BUILD.blokje;
  const s = SHIRT[id] || SHIRT.blokje;
  const top = s.neck + 3.5;
  const bot = b.bottom - 3.5;
  const n = Math.max(1, Math.min(3, Math.floor((bot - top) / 6) + 1));
  return Array.from({ length: n }, (_, k) => (n === 1 ? (top + bot) / 2 : top + ((bot - top) * k) / (n - 1)));
}

/** Horizontal stripes across the shirt below the neckline: closed paths, every other band of `h`. */
export function stripePaths(id, h = 5) {
  const b = BUILD[id] || BUILD.blokje;
  const s = SHIRT[id] || SHIRT.blokje;
  const out = [];
  for (let y = s.neck + h; y + h <= b.bottom - 1; y += 2 * h) {
    const { left, right } = sides(id, y, y + h);
    out.push(poly([...left, ...right]));
  }
  return out;
}

/**
 * Where a print (a drawing from Tekenen, Mark 5 Dec 2026) goes on a shirt: the shirt below the
 * neckline, across the body, where the face never covers it: { x0, y0, x1, y1 }.
 */
export function printBox(id) {
  const b = BUILD[id] || BUILD.blokje;
  const s = SHIRT[id] || SHIRT.blokje;
  const w = halfWidth(id, (s.neck + b.bottom) / 2);
  return { x0: r1(50 - w), y0: s.neck, x1: r1(50 + w), y1: b.bottom };
}

/** The box round every coordinate pair of a path of absolute M, L, Q commands: { x0, y0, x1, y1 }. */
export function pathBox(d) {
  const n = (String(d).match(/-?\d*\.?\d+/g) || []).map(Number);
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let k = 0; k + 1 < n.length; k += 2) {
    x0 = Math.min(x0, n[k]);
    x1 = Math.max(x1, n[k]);
    y0 = Math.min(y0, n[k + 1]);
    y1 = Math.max(y1, n[k + 1]);
  }
  return x0 <= x1 ? { x0, y0, x1, y1 } : { x0: 0, y0: 0, x1: 0, y1: 0 };
}

/** The friend's body box (for tests and thumbnails): { x0, x1, y0, y1 }. */
export function bodyBox(id) {
  const b = BUILD[id] || BUILD.blokje;
  let w = 0;
  for (let y = b.top; y <= b.bottom; y++) w = Math.max(w, halfWidth(id, y));
  return { x0: 50 - w, x1: 50 + w, y0: b.top, y1: b.bottom };
}

export { BUILD };
