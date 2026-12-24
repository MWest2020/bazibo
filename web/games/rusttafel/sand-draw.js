// The Zandtafel's look: the falling sand and the tray from above, drawn into a Uint32 pixel array at the grid's own
// size (one cell, one pixel; CSS scales the canvas up, the GPU does the enlarging). Pure: no DOM; tested.
//
// Flat, in Bazibo's cut-paper style (Mark, 24 Dec 2026: "Zandkasteel is niet scherp. en valt buiten de bazibo stijl";
// "Zand strooien ook niet helemaal in de stijl"): the side view has a flat paper background, two grain shades and a
// darker surface line on every settled heap (the pixel grid's nearest thing to an ink outline); the tray from above is
// four flat height bands (ridge, flat, furrow, deep) with a one-cell cut-paper edge on the lower right of every step,
// and opaque water in three flat tones, drawn at several pixels per cell with the bands taken after interpolating the
// height, so the edges are smooth and crisp. The castle is a picture over the tray (rusttafel.js). Zachter licht (the
// carer's switch) dims the whole screen by a layer.
import { WALL, PATTERNS, MIX_PATTERN, patternAt, patternOf } from './sand.js';
import { BASE, DEEP, SHALLOW, DEEP_WATER, BAND_STEP } from './tray.js';

const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const abgr = (r, g, b) => (0xff000000 | (Math.max(0, Math.min(255, b | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, r | 0))) >>> 0;
/** A cell's own grain, 0-3, fixed to its place. */
export function grainOf(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) & 3;
}
const GRAIN = [0.94, 1, 1, 1]; // one grain in four a touch darker: enough to read as sand
const INK_RGB = [46, 42, 90];
export const SURFACE_MIX = 0.3; // a settled heap's top grain: its colour this far towards ink

/** Sand colours soften a little towards warm sand, so a pot's paint reads as coloured sand. */
export function sandTone(hex) {
  const [r, g, b] = hexRgb(hex);
  return [r * 0.82 + 240 * 0.18, g * 0.82 + 214 * 0.18, b * 0.82 + 160 * 0.18];
}

/**
 * The colours of the side view, per palette entry: 4 grains x mark (pattern) x top (a settled grain with nothing above:
 * the surface line, towards ink). Grown as the palette grows. `table[v * 16 + grain * 4 + mark * 2 + top]`.
 */
export function sandTable(s, table = new Uint32Array(256 * 16), done = { n: 0 }) {
  for (let v = Math.max(1, done.n); v < s.palette.length; v++) {
    const base = sandTone(s.palette[v].hex);
    const lum = (base[0] * 0.3 + base[1] * 0.59 + base[2] * 0.11) / 255;
    for (let g = 0; g < 4; g++) {
      for (let m = 0; m < 2; m++) {
        for (let l = 0; l < 2; l++) {
          let k = GRAIN[g];
          // the pattern's mark: darker on a light colour, lighter on a dark one
          if (m) k *= lum > 0.45 ? 0.72 : 1.45;
          let c = [base[0] * k, base[1] * k, base[2] * k];
          if (l) c = c.map((x, j) => x + (INK_RGB[j] - x) * SURFACE_MIX);
          table[v * 16 + g * 4 + m * 2 + l] = abgr(c[0], c[1], c[2]);
        }
      }
    }
  }
  done.n = s.palette.length;
  return table;
}

const BG = hexRgb('#f6eedd');
const GLASS = hexRgb('#cfe6ea');
const GLASS_LIT = hexRgb('#e8f4f6');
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
  bg.fill(abgr(BG[0], BG[1], BG[2]));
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
  const to = Math.min(rows - 1, hi + 1); // the row under a change: its surface line may have changed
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
        // the surface line: nothing above and resting (the floor or a grain under it), so a falling stream stays light
        const top = y > 0 && !grid[i - cols] && (y === rows - 1 || grid[i + cols] !== 0) ? 1 : 0;
        pix[i] = table[v * 16 + p[i] + top];
      }
    }
  }
}

// the tray's flat tones (Fable's direction of 24 Dec 2026): [dry, wet] per band, the cut-paper edge, three waters
const BANDS = [
  ['#c08a4e', '#a87840'], // deep: the second, darker sand
  ['#dcae6c', '#c4975a'], // furrow
  ['#f2cf8f', '#dfb876'], // flat
  ['#fbe8c0', '#eed3a0'], // ridge: a bank, a heap, the castle's mound
].map((p) => p.map((h) => abgr(...hexRgb(h))));
const EDGE = ['#ad7c44', '#8f6838'].map((h) => abgr(...hexRgb(h)));
const WATERS = ['#9fdcd4', '#4cc0b4', '#2a8f88'].map((h) => abgr(...hexRgb(h)));
const bandOf = (v) => (v < DEEP ? 0 : v < BASE - BAND_STEP ? 1 : v > BASE + BAND_STEP ? 3 : 2);

/**
 * Draw the tray seen from above into `pix` (Uint32, cols*sc x rows*sc), only `box` ([x0, y0, x1, y1] in cells). Each
 * pixel takes the height, water and wetness between its four cells (bilinear) and then its flat band, so a band's edge
 * is a smooth line at the pixel's size, not a cell's step; a pixel whose up-left neighbour lies in a higher band is the
 * cut-paper edge.
 */
export function drawTray(t, pix, box = [0, 0, t.cols - 1, t.rows - 1], sc = 1, out = null) {
  const { cols, rows, wet } = t;
  // the height and the water softened a little (a 3 x 3 tent per cell, round the box) before the bands are taken, so a
  // band's edge follows the shape of a furrow and not the noise of single cells
  const n = cols * rows;
  if (!t.hs || t.hs.length !== n) {
    t.hs = new Float32Array(n);
    t.ws = new Float32Array(n);
    t.bs = new Uint8Array(n); // a cell's band and wetness: band * 2 + wet, and 8 for water
  }
  const h = t.hs;
  const w = t.ws;
  const bs = t.bs;
  {
    const H = t.h;
    const Wt = t.w;
    const x0 = Math.max(0, box[0] - 2);
    const x1 = Math.min(cols - 1, box[2] + 2);
    const y0 = Math.max(0, box[1] - 2);
    const y1 = Math.min(rows - 1, box[3] + 2);
    for (let y = y0; y <= y1; y++) {
      const u = y > 0 ? -cols : 0;
      const d = y < rows - 1 ? cols : 0;
      for (let x = x0; x <= x1; x++) {
        const i = y * cols + x;
        const l = x > 0 ? -1 : 0;
        const r = x < cols - 1 ? 1 : 0;
        h[i] = (4 * H[i] + 2 * (H[i + l] + H[i + r] + H[i + u] + H[i + d]) + H[i + u + l] + H[i + u + r] + H[i + d + l] + H[i + d + r]) / 16;
        w[i] = (4 * Wt[i] + 2 * (Wt[i + l] + Wt[i + r] + Wt[i + u] + Wt[i + d]) + Wt[i + u + l] + Wt[i + u + r] + Wt[i + d + l] + Wt[i + d + r]) / 16;
        bs[i] = w[i] > 0.004 ? 8 : bandOf(h[i]) * 2 + (wet[i] > 0.5 ? 1 : 0);
      }
    }
  }
  const W = cols * sc;
  const inv = 1 / sc;
  const lift = 0.7; // cells up-left for the edge
  const ox0 = box[0] * sc;
  const ox1 = (box[2] + 1) * sc - 1;
  const oy0 = box[1] * sc;
  const oy1 = (box[3] + 1) * sc - 1;
  // per column of pixels: its cell and the share of the next one (the same for every row), here and up-left
  const nx = ox1 - ox0 + 1;
  if (!t.cxBuf || t.cxBuf.length < nx * 2) {
    t.cxBuf = new Int32Array(nx * 2);
    t.axBuf = new Float32Array(nx * 2);
  }
  const cx = t.cxBuf;
  const ax = t.axBuf;
  const at = (f, n) => (f < 0 ? 0 : f > n - 1 ? n - 1 : f);
  for (let k = 0; k < nx; k++) {
    for (let j = 0; j < 2; j++) {
      const f = at((ox0 + k + 0.5) * inv - 0.5 - j * lift, cols);
      const i = Math.min(cols - 2, f | 0);
      cx[k * 2 + j] = i;
      ax[k * 2 + j] = f - i;
    }
  }
  // a cell whose 3 x 3 neighbourhood is one band, dry of water and all wet or all dry: every pixel interpolated from it is
  // that band's flat colour (most of the tray), so it is looked up once and not worked out per pixel
  if (!t.uni || t.uni.length !== cols * rows) t.uni = new Uint32Array(cols * rows);
  const uni = t.uni;
  for (let y = Math.max(0, box[1] - 1); y <= Math.min(rows - 2, box[3] + 1); y++) {
    for (let x = Math.max(0, box[0] - 1); x <= Math.min(cols - 2, box[2] + 1); x++) {
      const i = y * cols + x;
      let colour = 0;
      const c = bs[i];
      if (x > 0 && y > 0 && c < 8) {
        const a = i - cols;
        const b = i + cols;
        if (bs[a - 1] === c && bs[a] === c && bs[a + 1] === c && bs[i - 1] === c && bs[i + 1] === c && bs[b - 1] === c && bs[b] === c && bs[b + 1] === c) colour = BANDS[c >> 1][c & 1];
      }
      uni[i] = colour;
    }
  }
  for (let oy = oy0; oy <= oy1; oy++) {
    const fy = at((oy + 0.5) * inv - 0.5, rows);
    const iy = Math.min(rows - 2, fy | 0);
    const ay = fy - iy;
    const fu = at(fy - lift, rows);
    const iu = Math.min(rows - 2, fu | 0);
    const au = fu - iu;
    const r0 = iy * cols;
    const ru = iu * cols;
    let o = out ? (oy - out.y) * out.stride + (ox0 - out.x) : oy * W + ox0;
    for (let k = 0; k < nx; k++, o++) {
      const ix = cx[k * 2];
      const i = r0 + ix;
      const flat = uni[i];
      if (flat) {
        pix[o] = flat;
        continue;
      }
      const fx = ax[k * 2];
      const j = i + cols;
      const g00 = (1 - fx) * (1 - ay);
      const g10 = fx * (1 - ay);
      const g01 = (1 - fx) * ay;
      const g11 = fx * ay;
      const water = w[i] * g00 + w[i + 1] * g10 + w[j] * g01 + w[j + 1] * g11;
      if (water > 0.004) {
        pix[o] = WATERS[water < SHALLOW ? 0 : water < DEEP_WATER ? 1 : 2];
        continue;
      }
      const hv = h[i] * g00 + h[i + 1] * g10 + h[j] * g01 + h[j + 1] * g11;
      const wv = wet[i] * g00 + wet[i + 1] * g10 + wet[j] * g01 + wet[j + 1] * g11;
      const band = bandOf(hv);
      // the cut-paper edge: the point up-left of this one lies in a higher band
      const ux = cx[k * 2 + 1];
      const uf = ax[k * 2 + 1];
      const u = ru + ux;
      const v = u + cols;
      const hu = (h[u] * (1 - uf) + h[u + 1] * uf) * (1 - au) + (h[v] * (1 - uf) + h[v + 1] * uf) * au;
      const wt = wv > 0.5 ? 1 : 0;
      pix[o] = bandOf(hu) > band ? EDGE[wt] : BANDS[band][wt];
    }
  }
}
