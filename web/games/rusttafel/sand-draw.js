// The Zandtafel's look: the falling sand and the tray from above, drawn into a Uint32 pixel array at the grid's own
// size (one cell, one pixel; CSS scales the canvas up, the GPU does the enlarging). Pure: no DOM; tested.
//
// Lit and grainy (the design's question 6, default yes: "the sand must feel like sand"): every cell has a fixed grain
// shade of its own (a hash of its place), the side view lights the top of every heap, the tray from above is lit from
// the top left (a furrow gets a dark and a light edge, the castle a lit side and a shadow), and a static layer of fine
// grain lies over both (rusttafel.js grainLayer). Zachter licht (the carer's switch) dims the whole screen by a layer.
import { WALL, PATTERNS, MIX_PATTERN, patternAt, patternOf } from './sand.js';
import { BASE, DEEP } from './tray.js';

const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const abgr = (r, g, b) => (0xff000000 | (Math.max(0, Math.min(255, b | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, r | 0))) >>> 0;
/** A cell's own grain, 0-3, fixed to its place. */
export function grainOf(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) & 3;
}
const GRAIN = [0.9, 0.96, 1, 1.05];
const TRAY_GRAIN = [0.975, 0.99, 1, 1.015]; // the tray is drawn smooth: its grain is mostly the still layer over it

/** Sand colours soften a little towards warm sand, so a pot's paint reads as coloured sand. */
export function sandTone(hex) {
  const [r, g, b] = hexRgb(hex);
  return [r * 0.82 + 240 * 0.18, g * 0.82 + 214 * 0.18, b * 0.82 + 160 * 0.18];
}

/**
 * The colours of the side view, per palette entry: 4 grains x mark (pattern) x lit (an empty cell above). Grown as the
 * palette grows. `table[v * 16 + grain * 4 + mark * 2 + lit]`.
 */
export function sandTable(s, table = new Uint32Array(256 * 16), done = { n: 0 }) {
  for (let v = Math.max(1, done.n); v < s.palette.length; v++) {
    const base = sandTone(s.palette[v].hex);
    const lum = (base[0] * 0.3 + base[1] * 0.59 + base[2] * 0.11) / 255;
    for (let g = 0; g < 4; g++) {
      for (let m = 0; m < 2; m++) {
        for (let l = 0; l < 2; l++) {
          let k = GRAIN[g] * (l ? 1.12 : 1);
          // the pattern's mark: darker on a light colour, lighter on a dark one
          if (m) k *= lum > 0.45 ? 0.72 : 1.45;
          table[v * 16 + g * 4 + m * 2 + l] = abgr(base[0] * k, base[1] * k, base[2] * k);
        }
      }
    }
  }
  done.n = s.palette.length;
  return table;
}

const BG_TOP = hexRgb('#f6eedd');
const BG_BOTTOM = hexRgb('#eadbbd');
const GLASS = hexRgb('#bcdbe4');
const GLASS_LIT = hexRgb('#e6f4f8');
const OUTSIDE = hexRgb('#efe5d3');

/**
 * What does not change between frames, worked out once per tray (and again when a bottle goes in): each cell's grain
 * and mark per pattern (`vars[pattern][i]` = grain * 4 + mark * 2), the glass and the table round a bottle, the empty
 * tray's colour per row. Drawing a frame is then a table lookup per cell.
 */
export function sandLook(s) {
  const { cols, rows, grid } = s;
  const n = cols * rows;
  const vars = {};
  for (const p of [...PATTERNS, MIX_PATTERN]) {
    const a = new Uint8Array(n);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) a[y * cols + x] = grainOf(x, y) * 4 + patternAt(p, x, y) * 2;
    vars[p] = a;
  }
  const bg = new Uint32Array(rows);
  for (let y = 0; y < rows; y++) {
    const f = y / Math.max(1, rows - 1);
    bg[y] = abgr(BG_TOP[0] + (BG_BOTTOM[0] - BG_TOP[0]) * f, BG_TOP[1] + (BG_BOTTOM[1] - BG_TOP[1]) * f, BG_TOP[2] + (BG_BOTTOM[2] - BG_TOP[2]) * f);
  }
  const wall = new Uint32Array(n);
  // glass only round the inside of a bottle (from its mouth down), never along the shelf beside the mouth
  const top = s.bottle ? s.bottle.top : 0;
  const free = (i) => i >= top * cols && i < n && grid[i] !== WALL;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (grid[i] !== WALL) continue;
      // the glass: wall cells next to the inside are glass (lit on the left), the rest is the table round the bottle
      const inner = (x > 0 && free(i - 1)) || (x < cols - 1 && free(i + 1)) || (y < rows - 1 && free(i + cols)) || (y > 0 && free(i - cols));
      const near = inner || (x > 1 && free(i - 2)) || (x < cols - 2 && free(i + 2)) || (y < rows - 2 && free(i + 2 * cols));
      const c = inner ? (x < cols / 2 ? GLASS_LIT : GLASS) : near ? GLASS : OUTSIDE;
      wall[i] = abgr(c[0], c[1], c[2]);
    }
  }
  return { vars, bg, wall, pat: new Array(256) };
}

/** Draw rows lo..hi of the side view into `pix` (Uint32, cols x rows), with the tray's `look` (sandLook). */
export function drawSandRows(s, pix, table, lo, hi, look = sandLook(s)) {
  const { cols, rows, grid } = s;
  const from = Math.max(0, lo);
  const to = Math.min(rows - 1, hi + 1); // the row under a change: its lit top may have changed
  const { vars, bg, wall, pat } = look;
  for (let y = from; y <= to; y++) {
    const row = y * cols;
    const empty = bg[y];
    for (let x = 0; x < cols; x++) {
      const i = row + x;
      const v = grid[i];
      if (!v) pix[i] = empty;
      else if (v === WALL) pix[i] = wall[i];
      else {
        const p = pat[v] || (pat[v] = vars[patternOf(s, v)]);
        pix[i] = table[v * 16 + p[i] + (y > 0 && !grid[i - cols] ? 1 : 0)];
      }
    }
  }
}

const SAND = hexRgb('#f2cf8f');
const DEEP_SAND = hexRgb('#c98f52');
const WATER = hexRgb('#3fb4b6');
const WATER_DEEP = hexRgb('#1f8b95');

/** Draw the tray seen from above into `pix` (Uint32, cols x rows), lit from the top left; only `box` ([x0, y0, x1, y1]). */
export function drawTray(t, pix, box = [0, 0, t.cols - 1, t.rows - 1]) {
  const { cols, rows, h, w, wet } = t;
  for (let y = box[1]; y <= box[3]; y++) {
    for (let x = box[0]; x <= box[2]; x++) {
      const i = y * cols + x;
      const hl = h[x > 0 ? i - 1 : i];
      const hr = h[x < cols - 1 ? i + 1 : i];
      const hu = h[y > 0 ? i - cols : i];
      const hd = h[y < rows - 1 ? i + cols : i];
      // light from the top left: a slope rising to the right or down faces it
      let k = 1 + (hr - hl + (hd - hu)) * 1.5 + (h[i] - BASE) * 0.1;
      // a soft shadow towards the bottom right of anything higher (the castle, a heap)
      const sx = x >= 2 ? x - 2 : 0;
      const sy = y >= 2 ? y - 2 : 0;
      const over = h[sy * cols + sx] - h[i] - 0.25;
      if (over > 0) k -= Math.min(0.3, over * 0.35);
      k = Math.max(0.5, Math.min(1.4, k)) * TRAY_GRAIN[grainOf(x, y)];
      // the second colour of sand shows where it is dug deep
      const d = h[i] < DEEP ? Math.min(1, (DEEP - h[i]) / DEEP) : 0;
      let r = SAND[0] + (DEEP_SAND[0] - SAND[0]) * d;
      let g = SAND[1] + (DEEP_SAND[1] - SAND[1]) * d;
      let b = SAND[2] + (DEEP_SAND[2] - SAND[2]) * d;
      // wet sand is darker
      const dark = 1 - 0.2 * wet[i];
      r *= k * dark;
      g *= k * dark;
      b *= k * dark;
      const water = w[i];
      if (water > 0.004) {
        const a = Math.min(0.88, 0.3 + water * 3);
        const deep = Math.min(1, water * 2);
        const wr = WATER[0] + (WATER_DEEP[0] - WATER[0]) * deep;
        const wg = WATER[1] + (WATER_DEEP[1] - WATER[1]) * deep;
        const wb = WATER[2] + (WATER_DEEP[2] - WATER[2]) * deep;
        // the water's surface catches the light a little where it is shallow
        const shine = water < 0.05 ? 1.12 : 1;
        r = r * (1 - a) + wr * a * shine;
        g = g * (1 - a) + wg * a * shine;
        b = b * (1 - a) + wb * a * shine;
      }
      pix[i] = abgr(r, g, b);
    }
  }
}
