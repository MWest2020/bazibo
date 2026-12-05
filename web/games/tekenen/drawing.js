// A drawing as data: a list of strokes and stamps on a square page of GRID × GRID units, and the
// short text it is saved as (storage.js saveDrawing). Pure, tested in tests/tekenen.test.js.
//
//   stroke: { k: 's', c: colour, z: size, a: mirror lines, pts: [[x, y], ...], r?: 1 }
//   stamp:  { k: 'p', s: stamp, c: colour, z: size, a: mirror lines, x, y }
//   fill:   { k: 'f', c: colour, a: mirror lines, x, y }   (the paint bucket, fill.js)
//   clear:  { k: 'c' }   (only while drawing, so undo can bring the page back; never saved)
//
// A stroke with r: 1 (saved as its 's' item and an 'R') was drawn with "Gladde lijnen" off: it keeps the points as the finger moved
// (thinned by RAW_TOLERANCE only) and render.js draws it straight from point to point; a stroke
// without it is smoothed, as every stroke was before the toggle, so old drawings look the same.
//
// Saved as text: items joined by '.', every number in the URL-safe base64 alphabet, a coordinate
// in two characters (0-4095):
//   's' colour size lines (x y)*      'p' stamp colour size lines x y
//   'f' colour lines x y              'R' right after an 's': that stroke is unsmoothed (r: 1)
// That is about 4 characters per point and 7 per fill. An older app skips the 'f' and 'R' items it
// does not know (decode skips what it cannot read) and keeps the rest: an unsmoothed stroke is an
// ordinary stroke there (drawn smoothed), so it never goes missing; only fills do. At most
// MAX_FILLS fills of a text are read, so a text that came in can never take long to draw. The
// text is checked against DRAWING_RE and capped at DRAWING_MAX characters; a drawing that would
// not fit even with coarser strokes is "full".
import { PALETTE, WHITE } from '../kleuren/art.js';
import { AXES } from './symmetry.js';

/** The longest drawing text; storage.js and the transfer check refuse anything longer. */
export const DRAWING_MAX = 24000;
/** A drawing text: only the URL-safe base64 alphabet and dots. */
export const DRAWING_RE = /^[A-Za-z0-9_.-]*$/;

export const GRID = 4096;
/** Brush widths in grid units: thin, medium, thick (about 3, 6 and 12 px on a 360 px page). */
export const SIZES = Object.freeze([30, 66, 140]);
/** Stamp sizes (the width of a stamp) for the same three choices. */
export const STAMP_SIZES = Object.freeze([340, 540, 820]);
export const STAMPS = Object.freeze(['star', 'heart', 'sun', 'flower', 'puppy']);
export const ERASER = WHITE; // the eraser paints the white of the page
/** The free version keeps this many drawings; the full version up to MAX_DRAWINGS. */
export const FREE_DRAWINGS = 3;
export const MAX_DRAWINGS = 100;
/** How much a finished stroke is smoothed (grid units); invisible, but far fewer points. */
export const STROKE_TOLERANCE = 4;
/**
 * The thinning of a stroke drawn with "Gladde lijnen" off: only points that lie within 1 grid unit
 * (a third of a pixel on the biggest page) of the line through their neighbours go, so the stroke
 * stays exactly as the finger moved and is still stored small.
 */
export const RAW_TOLERANCE = 1;
/** The most fills on one page (each is a flood fill when the drawing is drawn): then it is full. */
export const MAX_FILLS = 200;
/** Coarser and coarser, until a drawing fits DRAWING_MAX (see pack). */
export const TOLERANCES = Object.freeze([0, 8, 16, 32]);

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VAL = Object.fromEntries([...B64].map((ch, i) => [ch, i]));
const LINES = new Set([0, ...AXES]);

/** A grid coordinate: a whole number from 0 to GRID - 1. */
export const clampCoord = (v) => Math.min(GRID - 1, Math.max(0, Math.round(Number(v) || 0)));

const num = (v) => {
  const n = clampCoord(v);
  return B64[n >> 6] + B64[n & 63];
};
const read2 = (s, i) => {
  const hi = VAL[s[i]];
  const lo = VAL[s[i + 1]];
  return hi === undefined || lo === undefined ? null : hi * 64 + lo;
};

const okColour = (c) => Number.isInteger(c) && c >= 0 && c < PALETTE.length;
const okSize = (z) => Number.isInteger(z) && z >= 0 && z < SIZES.length;

/** The items after the last "clear": what is on the page. */
export function visible(items) {
  let from = 0;
  items.forEach((it, i) => {
    if (it.k === 'c') from = i + 1;
  });
  return items.slice(from);
}

function encodeItem(it) {
  if (it.k === 'p') return `p${B64[it.s]}${B64[it.c]}${B64[it.z]}${B64[it.a]}${num(it.x)}${num(it.y)}`;
  if (it.k === 'f') return `f${B64[it.c]}${B64[it.a]}${num(it.x)}${num(it.y)}`;
  return `s${B64[it.c]}${B64[it.z]}${B64[it.a]}${it.pts.map(([x, y]) => num(x) + num(y)).join('')}${it.r ? '.R' : ''}`;
}

/** The text for a list of items (a "clear" and everything before it are left out). */
export function encode(items) {
  return visible(items)
    .filter((it) => it.k === 's' || it.k === 'p' || it.k === 'f')
    .map(encodeItem)
    .join('.');
}

/** Items from a saved text. Never throws; a damaged item is skipped, the rest is kept. */
export function decode(text) {
  const out = [];
  if (typeof text !== 'string' || !text) return out;
  let fills = 0;
  let prev = null; // the stroke read from the part just before, which an 'R' may mark
  for (const part of text.slice(0, DRAWING_MAX).split('.')) {
    const before = prev;
    prev = null;
    if (part === 'R') {
      if (before) before.r = 1;
    } else if (part[0] === 'p' && part.length === 9) {
      const [s, c, z, a] = [VAL[part[1]], VAL[part[2]], VAL[part[3]], VAL[part[4]]];
      const x = read2(part, 5);
      const y = read2(part, 7);
      if (s < STAMPS.length && okColour(c) && okSize(z) && LINES.has(a) && x !== null && y !== null) out.push({ k: 'p', s, c, z, a, x, y });
    } else if (part[0] === 'f' && part.length === 7) {
      const [c, a] = [VAL[part[1]], VAL[part[2]]];
      const x = read2(part, 3);
      const y = read2(part, 5);
      if (okColour(c) && LINES.has(a) && x !== null && y !== null && fills < MAX_FILLS) {
        out.push({ k: 'f', c, a, x, y });
        fills++;
      }
    } else if (part[0] === 's' && part.length >= 8 && (part.length - 4) % 4 === 0) {
      const [c, z, a] = [VAL[part[1]], VAL[part[2]], VAL[part[3]]];
      if (!okColour(c) || !okSize(z) || !LINES.has(a)) continue;
      const pts = [];
      for (let i = 4; i < part.length; i += 4) {
        const x = read2(part, i);
        const y = read2(part, i + 2);
        if (x === null || y === null) {
          pts.length = 0;
          break;
        }
        pts.push([x, y]);
      }
      if (pts.length) {
        prev = { k: 's', c, z, a, pts };
        out.push(prev);
      }
    }
  }
  return out;
}

/** A text that may be stored: the right alphabet, not too long, and at least one stroke, stamp or fill. */
export function isDrawingText(s) {
  return typeof s === 'string' && s.length > 0 && s.length <= DRAWING_MAX && DRAWING_RE.test(s) && decode(s).length > 0;
}

function lineDist([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (!len2) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * Fewer points for the same line (Ramer-Douglas-Peucker): no point moves more than `tol` grid units
 * from the line that is kept. The first and last points always stay; repeated points go.
 */
export function simplify(pts, tol = STROKE_TOLERANCE) {
  const dedup = pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
  if (dedup.length <= 2 || tol <= 0) return dedup;
  const keep = new Uint8Array(dedup.length);
  keep[0] = 1;
  keep[dedup.length - 1] = 1;
  const stack = [[0, dedup.length - 1]];
  while (stack.length) {
    const [i, j] = stack.pop();
    let worst = -1;
    let at = -1;
    for (let k = i + 1; k < j; k++) {
      const d = lineDist(dedup[k], dedup[i], dedup[j]);
      if (d > worst) {
        worst = d;
        at = k;
      }
    }
    if (at > 0 && worst > tol) {
      keep[at] = 1;
      stack.push([i, at], [at, j]);
    }
  }
  return dedup.filter((_, i) => keep[i]);
}

/**
 * A finished stroke's points: smoothed (STROKE_TOLERANCE) with "Gladde lijnen" on, as the finger
 * moved (RAW_TOLERANCE, the item gets r: 1, saved with an 'R') with it off.
 */
export function finishStroke(it, smooth = true) {
  const { r, ...rest } = it; // eslint-disable-line no-unused-vars
  if (smooth) return { ...rest, pts: simplify(it.pts, STROKE_TOLERANCE) };
  return { ...rest, pts: simplify(it.pts, RAW_TOLERANCE), r: 1 };
}

/**
 * The text to save, at most `max` characters: as drawn if it fits, else with coarser strokes
 * (TOLERANCES). null when even the coarsest does not fit: the page is full.
 */
export function pack(items, max = DRAWING_MAX) {
  const vis = visible(items);
  for (const tol of TOLERANCES) {
    const text = encode(tol ? vis.map((it) => (it.k === 's' ? { ...it, pts: simplify(it.pts, tol) } : it)) : vis);
    if (text.length <= max) return text;
  }
  return null;
}

/**
 * May this drawing be kept? A drawing that is already in "my drawings" always; a new one while
 * there is room: FREE_DRAWINGS in the free version, MAX_DRAWINGS in the full version.
 */
export function mayKeep({ owned, count, saved }) {
  if (saved) return true;
  return count < (owned ? MAX_DRAWINGS : FREE_DRAWINGS);
}

/** A new id for a drawing (time first, so ids sort roughly by age). */
export function newId(now = Date.now(), rnd = Math.random()) {
  return `d${Math.floor(now).toString(36)}${Math.floor(rnd * 1296).toString(36).padStart(2, '0')}`;
}
