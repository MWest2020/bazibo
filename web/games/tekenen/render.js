// Drawing the items of drawing.js on a canvas: the big page, the thumbnails in "my drawings" and
// the home tile all use drawItems. Strokes are smoothed with a small curve at every bend (a stroke
// drawn with "Gladde lijnen" off, r: 1, goes straight from point to point); every item is drawn
// once per copy of its mirror group (symmetry.js). Stamps are vectors in code, in a box of -50..50
// around their middle, filled with the chosen colour and outlined in ink. An item is drawn in
// colOf(it): its colour from "Meer kleuren" (h) if it has one, else its palette colour.
// A fill (the paint bucket) is a raster: prepareFills works out, once per fill, which pixels of
// the FILL_PX page it covers (fill.js), from the page as it was drawn up to that fill, and keeps
// that; drawItem then paints those pixels, scaled to the canvas. Every canvas that shows a drawing
// calls prepareFills with the whole list first (drawItems and drawMore do it themselves).
import { PALETTE } from '../kleuren/art.js';
import { INK } from '../kleuren/pictures.js';
import { GRID, SIZES, STAMP_SIZES, STAMPS, visible, colOf } from './drawing.js';
import { transforms, copies } from './symmetry.js';
import { FILL_PX, CORE, fillArea, rgbOf } from './fill.js';
import { uiScale } from '../../js/groot.js';

const HALF = GRID / 2;
const CORNER = 100; // grid units (about 9 px on a 360 px page)

// ---------- stamps ----------

/** Mix a colour #rrggbb with another (t = 0: the first, 1: the second). */
export function mix(a, b, t) {
  const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
}

const starPath = (() => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 21 : 48;
    const t = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t) + 3).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
})();
// the circle and the square (Mark, 7 Dec 2026): as big as the star, plain shapes to build with
const SQUARE = 'M-40-40H40V40H-40Z';
const HEART = 'M0 42C-26 24-48 6-46-16C-44-38-14-44 0-22C14-44 44-38 46-16C48 6 26 24 0 42Z';
// floppy ears that hang down beside the face (a puppy, never a cat: no pointed ears)
const EAR_L = 'M-20-26C-38-34-52-20-50 2C-48 20-40 30-31 26C-24 22-24 8-22-6Z';
const EAR_R = 'M20-26C38-34 52-20 50 2C48 20 40 30 31 26C24 22 24 8 22-6Z';

let paths = null;
function P(d) {
  return new Path2D(d);
}
function stampPaths() {
  if (paths) return paths;
  const circle = (x, y, r) => {
    const p = new Path2D();
    p.arc(x, y, r, 0, Math.PI * 2);
    return p;
  };
  const petals = new Path2D();
  for (let i = 0; i < 5; i++) {
    const t = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    petals.addPath(circle(27 * Math.cos(t), 27 * Math.sin(t), 19));
  }
  paths = { star: P(starPath), heart: P(HEART), square: P(SQUARE), earL: P(EAR_L), earR: P(EAR_R), circle, petals };
  return paths;
}

function eyes(ctx, y, gap, r) {
  for (const x of [-gap, gap]) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x + r * 0.35, y - r * 0.38, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }
}

function smile(ctx, y, w) {
  ctx.beginPath();
  ctx.moveTo(-w, y);
  ctx.quadraticCurveTo(0, y + w * 0.9, w, y);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.stroke();
}

/** Whether a colour is a yellow, as the palette's and the sheet's are (then a flower gets an orange heart). */
export function yellowish(col) {
  const [r, g, b] = rgbOf(col);
  return r >= 200 && g >= 170 && b <= 140 && r - b >= 110;
}

/** One stamp in its -50..50 box, in colour `col`. */
export function drawStamp(ctx, kind, col) {
  const p = stampPaths();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const fillOut = (path, fill) => {
    ctx.fillStyle = fill;
    ctx.fill(path);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke(path);
  };
  if (kind === 'star') fillOut(p.star, col);
  else if (kind === 'heart') fillOut(p.heart, col);
  else if (kind === 'circle') fillOut(p.circle(0, 0, 44), col);
  else if (kind === 'square') fillOut(p.square, col);
  else if (kind === 'sun') {
    for (let i = 0; i < 8; i++) {
      const t = (i * Math.PI) / 4;
      const ray = new Path2D();
      ray.moveTo(31 * Math.cos(t), 31 * Math.sin(t));
      ray.lineTo(46 * Math.cos(t), 46 * Math.sin(t));
      ctx.lineWidth = 10;
      ctx.strokeStyle = INK;
      ctx.stroke(ray);
      ctx.lineWidth = 5;
      ctx.strokeStyle = col;
      ctx.stroke(ray);
    }
    fillOut(p.circle(0, 0, 26), col);
    eyes(ctx, -5, 9, 3.6);
    smile(ctx, 7, 9);
  } else if (kind === 'flower') {
    fillOut(p.petals, col);
    fillOut(p.circle(0, 0, 15), yellowish(col) ? PALETTE[1] : PALETTE[2]); // a heart that is not the petals' colour
  } else if (kind === 'puppy') {
    const ear = mix(col, INK, 0.35);
    fillOut(p.circle(0, 4, 31), col);
    fillOut(p.earL, ear);
    fillOut(p.earR, ear);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    eyes(ctx, 0, 11, 4.6);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, 13, 6.5, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 17);
    ctx.lineTo(0, 22);
    ctx.moveTo(-6, 24);
    ctx.quadraticCurveTo(0, 28, 6, 24);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
}

// ---------- strokes ----------

function strokeLine(ctx, pts, width, col, raw = false) {
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (pts.length === 1) {
    ctx.arc(pts[0][0], pts[0][1], width / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.moveTo(pts[0][0], pts[0][1]);
  if (raw) {
    // "Gladde lijnen" off: exactly the points the finger made, joined by straight lines
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
    return;
  }
  // straight between the points, a small curve at each bend: at most CORNER from the point and
  // at most half of either line, so straight lines stay straight and dense curves stay smooth
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1];
    const [x, y] = pts[i];
    const [nx, ny] = pts[i + 1];
    const a = Math.hypot(x - px, y - py) || 1;
    const b = Math.hypot(nx - x, ny - y) || 1;
    const r = Math.min(CORNER, a / 2, b / 2);
    ctx.lineTo(x - ((x - px) / a) * r, y - ((y - py) / a) * r);
    ctx.quadraticCurveTo(x, y, x + ((nx - x) / b) * r, y + ((ny - y) / b) * r);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last[0], last[1]);
  ctx.stroke();
}

// ---------- fills ----------

const fills = new WeakMap(); // fill item -> { area, noop } (fill.js fillArea), worked out once
// the page at FILL_PX up to its first n items (n - 1 is `key`), and its pixels while they are
// known without reading the canvas back (only fills, painted here too, since the last read)
let raster = null; // { canvas, ctx, key, n, data }
let scratch = null; // one canvas to paint a fill's pixels on before it is scaled
let onScratch = null; // the fill whose pixels the scratch canvas holds now
let onScratchCore = false; // and whether only its core
const LITTLE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1; // the byte order of a pixel as one number

function canvasOf(w, h, read = false) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', read ? { willReadFrequently: true } : undefined);
  return g ? { canvas: c, ctx: g } : null;
}

/**
 * A fill's pixels, in its colour, on the scratch canvas (top left); the box it fills or null.
 * `core`: only the area itself, without the ring it grew under the lines (for the raster).
 */
function paintArea(it, core = false) {
  const area = fills.get(it)?.area;
  if (!area) return null;
  if (onScratch === it && onScratchCore === core) return area;
  if (!scratch) scratch = canvasOf(FILL_PX, FILL_PX);
  if (!scratch) return null;
  const img = scratch.ctx.createImageData(area.w, area.h);
  const px = new Uint32Array(img.data.buffer);
  const one = pixelOf(it);
  const bits = area.bits;
  const min = core ? CORE : 1;
  for (let i = 0, n = bits.length; i < n; i++) if (bits[i] >= min) px[i] = one;
  // a pixel round the box stays clear, so scaling never smears an earlier fill in at the edge
  scratch.ctx.clearRect(0, 0, Math.min(FILL_PX, area.w + 2), Math.min(FILL_PX, area.h + 2));
  scratch.ctx.putImageData(img, 0, 0);
  onScratch = it;
  onScratchCore = core;
  return area;
}

/** A fill's colour as one opaque pixel (a Uint32Array value over RGBA bytes). */
function pixelOf(it) {
  const [r, g, b] = rgbOf(colOf(it));
  return LITTLE ? ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0 : ((r << 24) | (g << 16) | (b << 8) | 255) >>> 0;
}

/** The fill's core on the raster's own pixels too (exactly what drawFill puts on the raster). */
function paintData(data, it) {
  const area = fills.get(it)?.area;
  if (!area) return;
  const px = new Uint32Array(data.buffer, data.byteOffset, FILL_PX * FILL_PX);
  const one = pixelOf(it);
  const { x0, y0, w, h, bits } = area;
  for (let y = 0; y < h; y++) {
    const row = (y0 + y) * FILL_PX + x0;
    const src = y * w;
    for (let x = 0; x < w; x++) if (bits[src + x] === CORE) px[row + x] = one;
  }
}

/**
 * Paint a fill on a canvas that is scaled to grid units, or (`k` = 1, `core`) only its core on the
 * FILL_PX raster.
 */
function drawFill(ctx, it, k = GRID / FILL_PX, core = false) {
  const area = paintArea(it, core);
  if (!area) return;
  ctx.drawImage(scratch.canvas, 0, 0, area.w, area.h, area.x0 * k, area.y0 * k, area.w * k, area.h * k);
}

/**
 * Work out every fill in `items` that is not known yet, in draw order: the page is drawn at
 * FILL_PX (white, then each item, earlier fills included) and each new fill floods it under its
 * point. The page drawn so far is kept, so the next fill on the same drawing only draws what came
 * after. Without a canvas (the tests) nothing happens and fills draw nothing.
 */
export function prepareFills(items) {
  const vis = visible(items);
  let last = -1;
  for (let i = vis.length - 1; i >= 0; i--) {
    if (vis[i].k === 'f' && !fills.has(vis[i])) {
      last = i;
      break;
    }
  }
  if (last >= 0) advance(vis, last);
}

/**
 * Draw the whole drawing on the fill raster ahead of time (when the bucket is picked), so the first
 * tap fills at once instead of drawing every stroke first. Changes nothing that is drawn.
 */
export function warmFills(items) {
  const vis = visible(items);
  prepareFills(vis);
  if (vis.length && !(raster && raster.n === vis.length && raster.key === vis[vis.length - 1])) advance(vis, vis.length - 1);
  // read it back now: a canvas draws only when asked for its pixels
  if (raster && raster.n && !raster.data) raster.data = raster.ctx.getImageData(0, 0, FILL_PX, FILL_PX).data;
}

/** The raster up to and with item `last` of `vis`, working out every new fill on the way. */
function advance(vis, last) {
  if (!raster) {
    raster = canvasOf(FILL_PX, FILL_PX, true);
    if (!raster) return;
  }
  const g = raster.ctx;
  let from = 0;
  if (raster.n > 0 && raster.n <= last && vis[raster.n - 1] === raster.key) from = raster.n;
  else {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, FILL_PX, FILL_PX);
    raster.data = new Uint8ClampedArray(FILL_PX * FILL_PX * 4).fill(255);
  }
  const s = FILL_PX / GRID;
  for (let i = from; i <= last; i++) {
    const it = vis[i];
    if (it.k === 'f') {
      if (!fills.has(it)) {
        if (!raster.data) raster.data = g.getImageData(0, 0, FILL_PX, FILL_PX).data;
        fills.set(it, fillArea(raster.data, FILL_PX, FILL_PX, copies(it.x, it.y, it.a || 0, GRID), GRID, rgbOf(colOf(it))));
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      drawFill(g, it, 1, true);
      if (raster.data) paintData(raster.data, it);
    } else {
      g.setTransform(s, 0, 0, s, 0, 0);
      drawItem(g, it);
      raster.data = null; // drawn by the canvas: read it back before the next fill
    }
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  raster.n = last + 1;
  raster.key = vis[last];
}

/**
 * Would this fill change nothing (the area under every seed has its colour already)? `before` is
 * the drawing it would be added to. Works it out (and keeps it), so adding it after is quick.
 */
export function fillChangesNothing(before, it) {
  const vis = visible(before);
  prepareFills([...vis, it]);
  const f = fills.get(it);
  if (f?.noop && raster && raster.key === it && raster.n === vis.length + 1) {
    // it painted nothing on the raster: the raster is still the drawing without it, warm for the next tap
    raster.n = vis.length;
    raster.key = vis.length ? vis[vis.length - 1] : null;
  }
  return !f || f.noop;
}

/** One item with all its mirror copies; the canvas is already scaled to grid units. */
export function drawItem(ctx, it) {
  const col = colOf(it);
  if (it.k === 'f') {
    drawFill(ctx, it); // its mirror copies are in its pixels already
    return;
  }
  for (const m of transforms(it.a)) {
    ctx.save();
    if (it.a) {
      ctx.translate(HALF, HALF);
      ctx.transform(m.a, m.b, m.c, m.d, 0, 0);
      ctx.translate(-HALF, -HALF);
    }
    if (it.k === 'p') {
      const s = STAMP_SIZES[it.z] / 100;
      ctx.translate(it.x, it.y);
      ctx.scale(s, s);
      drawStamp(ctx, STAMPS[it.s], col);
    } else if (it.k === 's') strokeLine(ctx, it.pts, SIZES[it.z], col, !!it.r);
    ctx.restore();
  }
}

/**
 * The stroke under the finger, only its newest part: the straight bits from point `from` on, in
 * every mirror copy (cheap per frame however long the stroke is). The finished stroke is drawn
 * again, smoothed, by drawItem. The canvas is already scaled to grid units.
 */
export function drawStrokeTail(ctx, it, from) {
  const col = colOf(it);
  const w = SIZES[it.z];
  const pts = it.pts;
  if (from >= pts.length) return;
  for (const m of transforms(it.a)) {
    ctx.save();
    if (it.a) {
      ctx.translate(HALF, HALF);
      ctx.transform(m.a, m.b, m.c, m.d, 0, 0);
      ctx.translate(-HALF, -HALF);
    }
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (from === 0) {
      ctx.arc(pts[0][0], pts[0][1], w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
    }
    const start = Math.max(from - 1, 0);
    ctx.moveTo(pts[start][0], pts[start][1]);
    for (let i = start + 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * More items on a canvas that already shows the page before them; a "clear" paints it white.
 * `all` is the whole drawing they belong to (a fill needs the page under it).
 */
export function drawMore(ctx, items, px, all = items) {
  if (items.some((it) => it.k === 'f')) prepareFills(all);
  const s = px / GRID;
  for (const it of items) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (it.k === 'c') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, px, px);
      continue;
    }
    ctx.setTransform(s, 0, 0, s, 0, 0);
    drawItem(ctx, it);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** The whole page on a canvas of `px` × `px` pixels: white, then every visible item. */
export function drawItems(ctx, items, px) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, px, px);
  prepareFills(items);
  const s = px / GRID;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  for (const it of visible(items)) drawItem(ctx, it);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** A thumbnail canvas (for "my drawings", the done card and the home tile). */
export function thumbCanvas(items, cssSize, cls = '') {
  const c = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2) * uiScale(); // its CSS size grows on a classroom display (js/groot.js)
  const px = Math.round(cssSize * dpr);
  c.width = px;
  c.height = px;
  if (cls) c.className = cls;
  c.setAttribute('aria-hidden', 'true');
  drawItems(c.getContext('2d'), items, px);
  return c;
}

/** A stamp on its own small canvas (the stamp button and the row of stamps). */
export function stampIcon(kind, col, cssSize = 40) {
  const c = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2) * uiScale(); // its CSS size grows on a classroom display (js/groot.js)
  const px = Math.round(cssSize * dpr);
  c.width = px;
  c.height = px;
  c.setAttribute('aria-hidden', 'true');
  const ctx = c.getContext('2d');
  const s = px / 108;
  ctx.setTransform(s, 0, 0, s, px / 2, px / 2);
  drawStamp(ctx, kind, col);
  return c;
}
