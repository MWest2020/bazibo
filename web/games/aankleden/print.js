// A drawing from Tekenen as a print on the child's own top or dress (Mark, 5 Dec 2026: "tof zou het
// zijn als we het ook kunnen overbrengen, na opslaan in vrij tekenen"). The drawing stays where it
// is (Tekenen's album, storage.js saveDrawing); Aankleden keeps only which drawing is on which own
// piece (`prints`, two short ids). The print is drawn here on a canvas, clipped to the garment's
// own outline, and goes into the friend's SVG as an <image> with a data: URL (the CSP allows
// data: images; no id, url(#) or clipPath in any drawing).
//
// Placing it (pure, tested in tests/aankleden.test.js): only the part of the page the child drew
// on counts (`contentBox`, mirror copies too), scaled to fill the print box but never more than
// GROW times the size where all of it fits (`placement`), so a print is big and clipped at the
// garment's edge, and still shows what was drawn. The page's white stays clear: the garment's own
// colour shows round the lines, and the eraser takes paint away. A fill from Tekenen's paint bucket
// is the same pixels as on the page (render.js prepareFills); a white fill, like the eraser, takes
// paint away.
import { GRID, SIZES, STAMP_SIZES, ERASER, decode, visible } from '../tekenen/drawing.js';
import { transforms } from '../tekenen/symmetry.js';
import { drawItem, prepareFills } from '../tekenen/render.js';
import { pathBox } from './fit.js';

/** How much bigger than "all of it fits" a print may grow (cut off by the garment's edge). */
export const GROW = 1.35;
/** The smallest part of the page a print takes (grid units): a dot is not blown up to a blob. */
export const MIN_CONTENT = 900;
/** The longest side of a print's canvas in pixels (sharp on a phone, small in memory). */
export const PRINT_PX = 480;
const CACHE_MAX = 24;
const HALF = GRID / 2;

/** The part of the page the child drew on (grid units), mirror copies included; null when empty. */
export function contentBox(items) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  const add = (x, y, r) => {
    x0 = Math.min(x0, x - r);
    y0 = Math.min(y0, y - r);
    x1 = Math.max(x1, x + r);
    y1 = Math.max(y1, y + r);
  };
  for (const it of visible(items || [])) {
    if ((it.k === 's' || it.k === 'f') && it.c === ERASER) continue; // the eraser adds nothing to see
    const pts = it.k === 'p' || it.k === 'f' ? [[it.x, it.y]] : it.k === 's' ? it.pts : [];
    // a fill counts where it was tapped (its area is round the lines that are counted already)
    const r = it.k === 'p' ? STAMP_SIZES[it.z] / 2 : it.k === 'f' ? 0 : SIZES[it.z] / 2;
    for (const m of transforms(it.a || 0)) {
      for (const [x, y] of pts) {
        const dx = x - HALF;
        const dy = y - HALF;
        add(HALF + m.a * dx + m.c * dy, HALF + m.b * dx + m.d * dy, r);
      }
    }
  }
  if (!(x0 <= x1)) return null;
  // never smaller than MIN_CONTENT, grown round its middle, and inside the page
  const grow = (a, b) => {
    const need = Math.max(0, MIN_CONTENT - (b - a)) / 2;
    return [Math.max(0, a - need), Math.min(GRID, b + need)];
  };
  [x0, x1] = grow(x0, x1);
  [y0, y1] = grow(y0, y1);
  return { x0, y0, x1, y1 };
}

/**
 * Where the drawn part goes in a print box (both { x0, y0, x1, y1 }): its middle on the box's
 * middle, scaled to fill the box (cover) but at most GROW times "all of it fits" (contain).
 * Returns { s, x, y }: a page point (gx, gy) lands on (x + gx * s, y + gy * s).
 */
export function placement(content, box, grow = GROW) {
  const cw = Math.max(1, content.x1 - content.x0);
  const ch = Math.max(1, content.y1 - content.y0);
  const bw = box.x1 - box.x0;
  const bh = box.y1 - box.y0;
  const contain = Math.min(bw / cw, bh / ch);
  const cover = Math.max(bw / cw, bh / ch);
  const s = Math.min(cover, contain * grow);
  const cx = (content.x0 + content.x1) / 2;
  const cy = (content.y0 + content.y1) / 2;
  return { s, x: (box.x0 + box.x1) / 2 - cx * s, y: (box.y0 + box.y1) / 2 - cy * s };
}

const cache = new Map();

/**
 * The print as SVG: an <image> over `box` (the friend's or the flat page's units) showing the drawing
 * `text` clipped to the garment path `d`. '' when there is nothing to show or no canvas (tests).
 */
export function printImage(d, box, text) {
  const key = `${d}|${box.x0},${box.y0},${box.x1},${box.y1}|${text}`;
  if (cache.has(key)) {
    const hit = cache.get(key);
    cache.delete(key);
    cache.set(key, hit); // most recently used last
    return hit;
  }
  const svg = makeImage(d, box, text);
  cache.set(key, svg);
  while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  return svg;
}

function makeImage(d, box, text) {
  if (typeof document === 'undefined' || typeof Path2D === 'undefined') return '';
  const items = decode(text);
  const content = contentBox(items);
  if (!content) return '';
  if (!(box.x1 > box.x0 && box.y1 > box.y0)) return '';
  // placed in the print box, drawn over the whole garment (and the box), so a big print reaches
  // the garment's own edge and is cut off there, never along the box
  const g = pathBox(d);
  const area = { x0: Math.min(g.x0, box.x0), y0: Math.min(g.y0, box.y0), x1: Math.max(g.x1, box.x1), y1: Math.max(g.y1, box.y1) };
  const bw = area.x1 - area.x0;
  const bh = area.y1 - area.y0;
  const k = PRINT_PX / Math.max(bw, bh); // pixels per unit
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bw * k));
  canvas.height = Math.max(1, Math.round(bh * k));
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.setTransform(k, 0, 0, k, -area.x0 * k, -area.y0 * k);
  ctx.clip(new Path2D(d));
  const p = placement(content, box);
  ctx.setTransform(k * p.s, 0, 0, k * p.s, (p.x - area.x0) * k, (p.y - area.y0) * k);
  const base = ctx.getTransform();
  prepareFills(items);
  for (const it of visible(items)) {
    ctx.setTransform(base);
    ctx.globalCompositeOperation = (it.k === 's' || it.k === 'f') && it.c === ERASER ? 'destination-out' : 'source-over';
    drawItem(ctx, it);
  }
  let url = '';
  try {
    url = canvas.toDataURL('image/png');
  } catch {
    return '';
  }
  const f = (n) => Math.round(n * 100) / 100;
  return `<image href="${url}" x="${f(area.x0)}" y="${f(area.y0)}" width="${f(bw)}" height="${f(bh)}" preserveAspectRatio="none"/>`;
}
