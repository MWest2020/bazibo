// Verbind de puntjes: a finished, coloured-in picture as a drawing for Tekenen's album (Mark, 19 Dec 2026: "Tekening
// opslaan in connect the dots moet zichtbaar worden in tekeningen. Ik zie die nu niet."). Pure, tested in
// tests/puntjes.test.js: no page, no canvas. The picture becomes the items of Tekenen's own drawing format
// (tekenen/drawing.js), so it shows in Mijn tekeningen with its thumbnail like any other drawing, opens in Tekenen to
// draw on, travels with Voortgang overzetten and goes in the bin as any drawing does.
//
// How the page (pageOf: parts layered, later on top, each with an ink outline; deco on top) becomes items:
//   1. the outlines: every part's outline where no later part covers it, as unsmoothed ink strokes (r: 1);
//   2. the colours: the page is laid out on a raster (later parts on top); every piece of a coloured part that shows
//      gets one paint-bucket fill (k: 'f') in its own colour at the point deepest inside it, so Tekenen's flood fill
//      stops at the outlines of step 1, just as the colour stops at them on the colouring page;
//   3. the deco on top (eyes, lines, wheels): its lines as strokes, its dots as dots.
import { GRID, SIZES, MAX_FILLS, simplify } from '../tekenen/drawing.js';
import { PALETTE, WHITE } from '../kleuren/art.js';
import { INK } from '../kleuren/pictures.js';
import { pageOf, SIZE } from './rules.js';

const K = GRID / SIZE; // grid units per page unit
const RASTER = 400; // the raster for step 2: two pixels a page unit
const OUTLINE_Z = 1; // the page's outline (3 units) is Tekenen's middle brush (66 grid units)
const SAMPLE = 0.5; // the outlines are walked in steps of this many page units
const COVER_IN = 1; // an outline point is covered by a later part only this far (page units) inside it
const SIMPLIFY = 3; // grid units: no point of a line moves more than this

// ---------- colours ----------

const rgb = (hex) => {
  let h = String(hex).trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(h)) h = `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}`;
  return /^#[0-9a-f]{6}$/.test(h) ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : null;
};
const hexOf = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** A colour as an item's { c, h? }: a palette colour by its number, any other by the nearest (never white) and h. */
export function colourOf(hex) {
  const c = rgb(hex) || rgb(INK);
  const exact = PALETTE.findIndex((p) => rgb(p).every((v, i) => v === c[i]));
  if (exact >= 0) return { c: exact };
  let best = 0;
  let bestD = Infinity;
  PALETTE.forEach((p, i) => {
    if (i === WHITE) return;
    const q = rgb(p);
    const d = (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2;
    if (d < bestD) [best, bestD] = [i, d];
  });
  return { c: best, h: hexOf(c) };
}

/** Tekenen's brush nearest to a line this wide (page units). */
const zFor = (w) => {
  const g = w * K;
  let z = 0;
  SIZES.forEach((s, i) => Math.abs(s - g) < Math.abs(SIZES[z] - g) && (z = i));
  return z;
};

// ---------- paths ----------

/** A path's `d` as its subpaths, each a list of points (page units) close enough together to look like the curve. */
export function flatten(d) {
  const tokens = String(d).match(/[MLHVQTCSAZmlhvqtcsaz]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || [];
  const subs = [];
  let cur = null;
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let lastQ = null; // the control point of the last Q or T (for T)
  let lastC = null; // the second control point of the last C or S (for S)
  let cmd = '';
  let i = 0;
  const num = () => Number(tokens[i++]);
  const add = (px, py) => cur.push([px, py]);
  const steps = (len) => Math.max(2, Math.min(64, Math.ceil(len / 2)));
  const quad = (x1, y1, x2, y2) => {
    const n = steps(Math.hypot(x1 - x, y1 - y) + Math.hypot(x2 - x1, y2 - y1));
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const u = 1 - t;
      add(u * u * x + 2 * u * t * x1 + t * t * x2, u * u * y + 2 * u * t * y1 + t * t * y2);
    }
  };
  const cubic = (x1, y1, x2, y2, x3, y3) => {
    const n = steps(Math.hypot(x1 - x, y1 - y) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2));
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const u = 1 - t;
      add(u ** 3 * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, u ** 3 * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3);
    }
  };
  const arc = (rx, ry, rot, large, sweep, x2, y2) => {
    // the SVG way: from the end points to the centre (SVG 1.1, appendix F.6); no arc to the point it starts at
    if (x === x2 && y === y2) return undefined;
    if (!rx || !ry) return add(x2, y2);
    rx = Math.abs(rx);
    ry = Math.abs(ry);
    const phi = (rot * Math.PI) / 180;
    const cos = Math.cos(phi);
    const sin = Math.sin(phi);
    const dx = (x - x2) / 2;
    const dy = (y - y2) / 2;
    const x1p = cos * dx + sin * dy;
    const y1p = -sin * dx + cos * dy;
    const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
    if (lam > 1) {
      rx *= Math.sqrt(lam);
      ry *= Math.sqrt(lam);
    }
    const num2 = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
    const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
    const co = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num2 / den));
    const cxp = (co * rx * y1p) / ry;
    const cyp = (-co * ry * x1p) / rx;
    const cx = cos * cxp - sin * cyp + (x + x2) / 2;
    const cy = sin * cxp + cos * cyp + (y + y2) / 2;
    const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
    let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
    if (!sweep && dt > 0) dt -= 2 * Math.PI;
    if (sweep && dt < 0) dt += 2 * Math.PI;
    const n = steps(Math.abs(dt) * Math.max(rx, ry));
    for (let k = 1; k <= n; k++) {
      const a = t1 + (dt * k) / n;
      add(cx + rx * Math.cos(a) * cos - ry * Math.sin(a) * sin, cy + rx * Math.cos(a) * sin + ry * Math.sin(a) * cos);
    }
  };
  while (i < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[i])) cmd = tokens[i++];
    else if (!cmd) throw new Error(`path starts without a command: ${d}`);
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    if (C === 'Z') {
      if (cur && cur.length) {
        const [fx, fy] = cur[0];
        if (Math.hypot(cur[cur.length - 1][0] - fx, cur[cur.length - 1][1] - fy) > 1e-9) add(fx, fy);
        cur.closed = true;
      }
      [x, y] = [sx, sy];
      cur = null;
      lastQ = lastC = null;
      continue;
    }
    if (C === 'M') {
      x = num() + ox;
      y = num() + oy;
      [sx, sy] = [x, y];
      cur = [[x, y]];
      subs.push(cur);
      cmd = rel ? 'l' : 'L'; // more pairs after a moveto are lines
      lastQ = lastC = null;
      continue;
    }
    if (!cur) {
      cur = [[x, y]];
      subs.push(cur);
    }
    if (C === 'L') {
      x = num() + ox;
      y = num() + oy;
      add(x, y);
      lastQ = lastC = null;
    } else if (C === 'H') {
      x = num() + ox;
      add(x, y);
      lastQ = lastC = null;
    } else if (C === 'V') {
      y = num() + oy;
      add(x, y);
      lastQ = lastC = null;
    } else if (C === 'Q' || C === 'T') {
      const [x1, y1] = C === 'Q' ? [num() + ox, num() + oy] : lastQ ? [2 * x - lastQ[0], 2 * y - lastQ[1]] : [x, y];
      const x2 = num() + ox;
      const y2 = num() + oy;
      quad(x1, y1, x2, y2);
      lastQ = [x1, y1];
      lastC = null;
      [x, y] = [x2, y2];
    } else if (C === 'C' || C === 'S') {
      const [x1, y1] = C === 'C' ? [num() + ox, num() + oy] : lastC ? [2 * x - lastC[0], 2 * y - lastC[1]] : [x, y];
      const x2 = num() + ox;
      const y2 = num() + oy;
      const x3 = num() + ox;
      const y3 = num() + oy;
      cubic(x1, y1, x2, y2, x3, y3);
      lastC = [x2, y2];
      lastQ = null;
      [x, y] = [x3, y3];
    } else if (C === 'A') {
      const rx = num();
      const ry = num();
      const rot = num();
      const large = num();
      const sweep = num();
      const x2 = num() + ox;
      const y2 = num() + oy;
      arc(rx, ry, rot, large ? 1 : 0, sweep ? 1 : 0, x2, y2);
      [x, y] = [x2, y2];
      lastQ = lastC = null;
    } else throw new Error(`a path command this page does not know: ${cmd}`);
  }
  return subs.filter((s) => s.length > 1);
}

/** Even-odd: is (px, py) inside these closed subpaths? */
function inside(subs, px, py) {
  let odd = false;
  for (const s of subs) {
    for (let k = 0, j = s.length - 1; k < s.length; j = k++) {
      const [xi, yi] = s[k];
      const [xj, yj] = s[j];
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) odd = !odd;
    }
  }
  return odd;
}

function edgeDist(subs, px, py) {
  let best = Infinity;
  for (const s of subs) {
    for (let k = 1; k < s.length; k++) {
      const [ax, ay] = s[k - 1];
      const [bx, by] = s[k];
      const dx = bx - ax;
      const dy = by - ay;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
      best = Math.min(best, Math.hypot(px - ax - t * dx, py - ay - t * dy));
    }
  }
  return best;
}

/** Points every SAMPLE units along a closed subpath, from its first point round to just before it again. */
function walk(s) {
  const out = [];
  for (let k = 1; k < s.length; k++) {
    const [ax, ay] = s[k - 1];
    const [bx, by] = s[k];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / SAMPLE));
    for (let j = 0; j < n; j++) out.push([ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n]);
  }
  return out;
}

const toGrid = (pts) => pts.map(([x, y]) => [Math.round(Math.min(GRID - 1, Math.max(0, x * K))), Math.round(Math.min(GRID - 1, Math.max(0, y * K)))]);
const stroke = (pts, colour, z) => ({ k: 's', ...colour, z, a: 0, pts: simplify(toGrid(pts), SIMPLIFY), r: 1 });

/** Step 1: the parts' outlines where no later part covers them. */
function outlines(regions) {
  const ink = colourOf(INK);
  const out = [];
  regions.forEach((r, i) => {
    if (r.line === false) return;
    const later = regions.slice(i + 1).filter((q) => q.line !== false);
    for (const s of r.subs) {
      const pts = walk(s);
      const shown = pts.map(([px, py]) => !later.some((q) => inside(q.subs, px, py) && edgeDist(q.subs, px, py) > COVER_IN));
      if (shown.every(Boolean)) {
        out.push(stroke([...pts, pts[0]], ink, OUTLINE_Z));
        continue;
      }
      // the runs that show, walked from a point that is covered so no run is cut in two
      const from = shown.indexOf(false);
      let run = [];
      for (let k = 0; k <= pts.length; k++) {
        const at = (from + k) % pts.length;
        if (k < pts.length && shown[at]) run.push(pts[at]);
        else {
          if (run.length) out.push(stroke(run.length > 1 ? run : [run[0], run[0]], ink, OUTLINE_Z));
          run = [];
        }
      }
    }
  });
  return out;
}

/** Step 2: one fill for every piece of a coloured part that shows, deep inside it. The pieces are what the outlines
 *  of step 1 (`lines`) leave of each part: Tekenen's flood stops at those lines, so two places a line cuts apart are
 *  two pieces, also where a sliver of the part runs on under the line. */
function fills(regions, colours, lines) {
  const N = RASTER;
  const u = SIZE / N;
  const label = new Int16Array(N * N).fill(-1);
  regions.forEach((r, ri) => {
    // even-odd scanlines over the pixel centres; a later part paints over an earlier one
    for (let py = 0; py < N; py++) {
      const y = (py + 0.5) * u;
      const xs = [];
      for (const s of r.subs) {
        for (let k = 0, j = s.length - 1; k < s.length; j = k++) {
          const [xi, yi] = s[k];
          const [xj, yj] = s[j];
          if (yi > y !== yj > y) xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const a = Math.max(0, Math.ceil(xs[k] / u - 0.5));
        const b = Math.min(N - 1, Math.floor(xs[k + 1] / u - 0.5));
        for (let px = a; px <= b; px++) label[py * N + px] = ri;
      }
    }
  });
  // the lines: every pixel under one is no part's (a part's pieces end where a line is)
  for (const it of lines) {
    const w = SIZES[it.z] / K / 2 / u + 0.5; // half the line, in pixels
    const pts = it.pts.map(([gx, gy]) => [gx / K / u - 0.5, gy / K / u - 0.5]);
    for (let k = 0; k < pts.length; k++) {
      const [ax, ay] = pts[k];
      const [bx, by] = pts[Math.min(k + 1, pts.length - 1)];
      const dx = bx - ax;
      const dy = by - ay;
      const l2 = dx * dx + dy * dy;
      for (let py = Math.max(0, Math.floor(Math.min(ay, by) - w)); py <= Math.min(N - 1, Math.ceil(Math.max(ay, by) + w)); py++) {
        for (let px = Math.max(0, Math.floor(Math.min(ax, bx) - w)); px <= Math.min(N - 1, Math.ceil(Math.max(ax, bx) + w)); px++) {
          const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
          if (Math.hypot(px - ax - t * dx, py - ay - t * dy) <= w) label[py * N + px] = -1;
        }
      }
    }
  }
  const minDeep = 2; // a piece not even this deep (pixels) is a crumb beside a line: nothing to see of it
  const seen = new Uint8Array(N * N);
  const dist = new Int32Array(N * N);
  const out = [];
  for (let start = 0; start < N * N; start++) {
    const ri = label[start];
    if (seen[start] || ri < 0) continue;
    const c = colours[regions[ri].id];
    // one piece: every pixel of this part joined to it
    const piece = [start];
    seen[start] = 1;
    for (let q = 0; q < piece.length; q++) {
      const p = piece[q];
      const x = p % N;
      const y = (p - x) / N;
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const n = ny * N + nx;
        if (!seen[n] && label[n] === ri) {
          seen[n] = 1;
          piece.push(n);
        }
      }
    }
    if (!Number.isInteger(c) || !PALETTE[c] || c === WHITE) continue;
    // how deep each pixel lies: steps to the nearest pixel outside the piece (or the page's edge)
    const ring = [];
    for (const p of piece) {
      const x = p % N;
      const y = (p - x) / N;
      const edge = x === 0 || y === 0 || x === N - 1 || y === N - 1 || label[p - 1] !== ri || label[p + 1] !== ri || label[p - N] !== ri || label[p + N] !== ri;
      dist[p] = edge ? 1 : 0;
      if (edge) ring.push(p);
    }
    let deepest = ring[0];
    for (let q = 0; q < ring.length; q++) {
      const p = ring[q];
      const x = p % N;
      for (const n of [x > 0 ? p - 1 : -1, x < N - 1 ? p + 1 : -1, p - N, p + N]) {
        if (n < 0 || n >= N * N || label[n] !== ri || dist[n]) continue;
        dist[n] = dist[p] + 1;
        ring.push(n);
        if (dist[n] > dist[deepest]) deepest = n;
      }
    }
    if (dist[deepest] < minDeep) continue; // a sliver under the outline: nothing to see of it
    const x = deepest % N;
    const y = (deepest - x) / N;
    const [gx, gy] = toGrid([[(x + 0.5) * u, (y + 0.5) * u]])[0];
    out.push({ k: 'f', c, a: 0, x: gx, y: gy });
  }
  return out;
}

/** Step 3: the deco on top: its lines as strokes, its dots as dots, its rings as rings. */
function deco(svg) {
  const out = [];
  const attr = (tag, name) => (new RegExp(`\\s${name}="([^"]*)"`).exec(tag) || [])[1];
  for (const m of String(svg).matchAll(/<(path|circle)\b[^>]*>/g)) {
    const tag = m[0];
    const fill = attr(tag, 'fill');
    const line = attr(tag, 'stroke');
    const w = Number(attr(tag, 'stroke-width')) || 3;
    if (m[1] === 'path') {
      if (!line || line === 'none') continue;
      for (const s of flatten(attr(tag, 'd'))) out.push(stroke(s, colourOf(line), zFor(w)));
      continue;
    }
    const cx = Number(attr(tag, 'cx'));
    const cy = Number(attr(tag, 'cy'));
    const r = Number(attr(tag, 'r'));
    const circle = (rr) => Array.from({ length: 25 }, (_, k) => [cx + rr * Math.cos((k / 24) * Math.PI * 2), cy + rr * Math.sin((k / 24) * Math.PI * 2)]);
    if (fill && fill !== 'none') {
      // a dot: one point of the nearest brush; a bigger one rings of the thick brush from the inside out
      const g = r * K;
      const big = SIZES[SIZES.length - 1];
      if (g <= big / 2 + 8) out.push(stroke([[cx, cy]], colourOf(fill), zFor((2 * g) / K)));
      else for (let rr = g - big / 2; rr > -big / 2; rr -= big * 0.9) out.push(stroke(rr > 0 ? circle(rr / K) : [[cx, cy]], colourOf(fill), SIZES.length - 1));
    }
    if (line && line !== 'none') out.push(stroke(circle(r), colourOf(line), zFor(w)));
  }
  return out;
}

/** A finished picture with its colours (`fills`: part id -> palette number) as the items of a Tekenen drawing;
 *  `smooth`: the page as 'puntjes-glad' draws it. */
export function drawingOf(shapeId, colours = {}, { smooth = false } = {}) {
  const page = pageOf(shapeId, { smooth });
  const regions = page.regions.map((r) => ({ ...r, subs: flatten(r.d) }));
  const lines = outlines(regions);
  const items = [...lines, ...fills(regions, colours, lines), ...deco(page.deco)];
  const nFills = items.filter((it) => it.k === 'f').length;
  if (nFills > MAX_FILLS) throw new Error(`too many fills for ${shapeId}: ${nFills}`);
  return items;
}
