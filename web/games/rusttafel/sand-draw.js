// The Zandtafel's look: the falling sand seen from the side and the tray from above, drawn into Uint32 pixel arrays (a
// few pixels per cell; the GPU does the rest of the enlarging). Pure: no DOM; tested.
//
// In Bazibo's cut-paper style (Mark, 24 Dec 2026: "de stijl is nog niet bazibo"; Fable's direction v3):
// - Strooien: no pixel grains. Each cell is drawn as SC x SC pixels; a pixel takes the settled sand of its four cells
//   (bilinear) and is sand where that is half or more, so a heap's 45-degree steps become a straight slope with rounded
//   tips, and its colour is the one with the most weight there (the borders between colours are smooth lines too). Flat
//   colours; the pattern of each colour (colour is never the only cue) at a period of about 12 CSS px, fixed to the
//   canvas. An ink line of about 2.5 CSS px round the heap's outside (the settled sand grown by one cell, taken at a
//   threshold that sets the line's width), never between two colours. A grain that moved in the last LOOSE frames is
//   loose (falling, sliding): a small round grain, outside the heap. A bottle's glass is clear with a light tint (its ink line is drawn over it as a path).
//   Only the cells round a change are drawn again.
// - The tray from above: four flat height bands with contour lines, water in three flat tones (drawTray).
import { WALL, PATTERNS, MIX_PATTERN, patternOf } from './sand.js';
import { BASE, DEEP, SHALLOW, DEEP_WATER, BAND_STEP } from './tray.js';

const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const abgr = (r, g, b) => (0xff000000 | (Math.max(0, Math.min(255, b | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, r | 0))) >>> 0;
const INK_RGB = hexRgb('#28245c');
const INK = abgr(...INK_RGB);
const PAPER = 0; // open air: clear, the back wall shows (scenes.js drawSandBackdrop)
const GLASS = ((0x99 << 24) | (0xf8 << 16) | (0xf3 << 8) | 0xe4) >>> 0; // the air inside a bottle: #e4f3f8 over the wall
export const LOOSE = 3; // frames after a cell changed that its grain is loose (falling, sliding)

/** Sand colours soften a little towards warm sand, so a pot's paint reads as coloured sand. */
export function sandTone(hex) {
  const [r, g, b] = hexRgb(hex);
  return [r * 0.82 + 240 * 0.18, g * 0.82 + 214 * 0.18, b * 0.82 + 160 * 0.18];
}

/**
 * A pattern's mark at pixel (x, y) for a period of `p` pixels (even): dots, stripes across and down, diagonal, checks,
 * rings, crosses, and the speckle of a mix. Fixed to the canvas, so a heap's pattern never crawls as grains settle.
 */
export function markAt(pattern, x, y, p) {
  const h = p / 2;
  const w = Math.max(2, Math.round(p * 0.2));
  const m = (v, q) => ((v % q) + q) % q;
  switch (pattern) {
    case 'dots': {
      const dx = m(x + (Math.floor(y / p) % 2) * h, p) - h + 0.5;
      const dy = m(y, p) - h + 0.5;
      return dx * dx + dy * dy <= (p * 0.17) ** 2 + 0.6 ? 1 : 0;
    }
    case 'hstripes':
      return m(y, p) < w ? 1 : 0;
    case 'vstripes':
      return m(x, p) < w ? 1 : 0;
    case 'diag':
      return m(x + y, p) < w + 1 ? 1 : 0;
    case 'checks': {
      const q = h;
      return (Math.floor(x / q) + Math.floor(y / q)) % 2 === 0 && m(x, q) < q * 0.8 && m(y, q) < q * 0.8 ? 1 : 0;
    }
    case 'rings': {
      const q = p * 1.5;
      const dx = m(x, q) - q / 2 + 0.5;
      const dy = m(y, q) - q / 2 + 0.5;
      const d = Math.sqrt(dx * dx + dy * dy);
      return Math.abs(d - p * 0.36) <= w * 0.6 ? 1 : 0;
    }
    case 'cross': {
      const q = p * 1.5;
      const dx = Math.abs(m(x, q) - q / 2 + 0.5);
      const dy = Math.abs(m(y, q) - q / 2 + 0.5);
      return (dx <= w / 2 && dy <= p * 0.36) || (dy <= w / 2 && dx <= p * 0.36) ? 1 : 0;
    }
    case 'speckle': {
      const cx = Math.floor(x / h);
      const cy = Math.floor(y / h);
      let k = (Math.imul(cx, 374761393) + Math.imul(cy, 668265263)) | 0;
      k = Math.imul(k ^ (k >>> 13), 1274126177);
      k = (k ^ (k >>> 16)) >>> 0;
      if (k % 3) return 0;
      const ox = (k >>> 4) % Math.max(1, h - w);
      const oy = (k >>> 9) % Math.max(1, h - w);
      const lx = m(x, h) - ox;
      const ly = m(y, h) - oy;
      return lx >= 0 && lx < w && ly >= 0 && ly < w ? 1 : 0;
    }
    default:
      return 0;
  }
}

/**
 * What stays the same between frames of a tray (worked out again for a new size or when a bottle goes in): the pixels
 * per cell `sc`, the pattern period `period` (pixels, even) and the outline's threshold `lam` (0.5: a line one cell wide,
 * up to 0.95: about 0.55 cell), the room of every cell (0 glass or the space round a bottle, 1 open air, 2 inside a
 * bottle), the pattern bitmaps and the colours per palette entry.
 */
export function smoothLook(s, sc = 3, period = 16, lam = 0.5) {
  const { cols, rows, grid } = s;
  const n = cols * rows;
  const room = new Uint8Array(n);
  const top = s.bottle ? s.bottle.top : rows;
  for (let i = 0; i < n; i++) room[i] = grid[i] === WALL ? 0 : s.bottle && i >= top * cols ? 2 : 1;
  const p = Math.max(6, period & ~1);
  const L = p * 3; // every pattern's own period divides it
  const pats = {};
  for (const name of [...PATTERNS, MIX_PATTERN]) {
    const a = new Uint8Array(L * L);
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) a[y * L + x] = markAt(name, x, y, p);
    pats[name] = a;
  }
  // the subpixels of a cell: the two cells each one lies between, and the share of the second
  const subA = new Int8Array(sc);
  const subT = new Float32Array(sc);
  for (let j = 0; j < sc; j++) {
    const f = (j + 0.5) / sc - 0.5;
    subA[j] = f < 0 ? -1 : 0;
    subT[j] = f < 0 ? 1 + f : f;
  }
  const corner = (jx, jy) => (jx === 0 || jx === sc - 1) && (jy === 0 || jy === sc - 1);
  const loose = new Uint8Array(sc * sc); // a loose grain: its cell without the corner pixels, a small round grain
  for (let jy = 0; jy < sc; jy++) for (let jx = 0; jx < sc; jx++) loose[jy * sc + jx] = corner(jx, jy) ? 0 : 1;
  return {
    sc, L, lam, room, pats, subA, subT, loose,
    W: cols * sc,
    settled: new Uint8Array(n), // settled sand
    grown: new Uint8Array(n), // the settled sand grown by one cell (the outline)
    seen: new Uint16Array(n).fill(0xffff), // what each cell held at the last drawing
    age: new Int32Array(n).fill(-1000), // the frame it last changed
    stamp: new Int32Array(n).fill(-1),
    frame: 0,
    ranges: [],
    col: [], // per palette entry: [flat, mark] and its pattern bitmap
  };
}

function colours(s, look, v) {
  const e = s.palette[v];
  const base = sandTone(e.hex);
  const lum = (base[0] * 0.3 + base[1] * 0.59 + base[2] * 0.11) / 255;
  // the mark: the colour 28% towards ink on a light colour, 45% towards white on a dark one
  const mk = lum > 0.42 ? base.map((x, j) => x + (INK_RGB[j] - x) * 0.28) : base.map((x) => x + (255 - x) * 0.45);
  const c = [abgr(...base), abgr(...mk), look.pats[patternOf(s, v)]];
  look.col[v] = c;
  return c;
}

/**
 * Draw the side view into `pix` (Uint32, cols*sc wide): the cells round what changed since the last drawing (all of it
 * with `all`). `dirty` is the model's changed rows (sand.js takeDirty) or null. Returns the box drawn
 * [x0, y0, x1, y1] in pixels, or null.
 */
export function drawSand(s, look, pix, dirty, all = false) {
  const { cols, rows, grid } = s;
  const { settled, grown, seen, age, stamp, room, sc } = look;
  const frame = ++look.frame;
  // the rows to look at: changed now, or within the last LOOSE frames (a loose grain settles without a move)
  if (dirty) look.ranges.push([dirty[0], dirty[1], frame]);
  look.ranges = look.ranges.filter((r) => frame - r[2] <= LOOSE + 1);
  let lo = rows;
  let hi = -1;
  if (all) {
    lo = 0;
    hi = rows - 1;
  } else {
    for (const r of look.ranges) {
      if (r[0] < lo) lo = r[0];
      if (r[1] > hi) hi = r[1];
    }
  }
  if (hi < lo) return null;
  lo = Math.max(0, lo - 1);
  hi = Math.min(rows - 1, hi + 1);
  // wide: cells whose settled sand changed (the outline round them and the pixels two cells round may change); own: a
  // loose grain came or went with no settled sand changing (only that cell's own pixels change: a falling stream)
  const wide = [];
  const own = [];
  for (let y = lo; y <= hi; y++) {
    for (let x = 0, i = y * cols; x < cols; x++, i++) {
      const v = grid[i];
      let changed = false;
      if (v !== seen[i]) {
        seen[i] = v;
        age[i] = frame;
        changed = true;
      }
      const st = v && v !== WALL && frame - age[i] >= LOOSE ? 1 : 0;
      if (st !== settled[i]) {
        settled[i] = st;
        wide.push(i);
      } else if (changed) own.push(i);
    }
  }
  if (all) {
    wide.length = 0;
    own.length = 0;
    for (let i = 0; i < cols * rows; i++) wide.push(i);
  }
  if (!wide.length && !own.length) return null;
  // the outline's field: the settled sand grown by a cell, round every cell whose settled sand changed (each once)
  const gstamp = look.gstamp || (look.gstamp = new Int32Array(cols * rows).fill(-1));
  const regrown = []; // cells whose outline field changed
  for (const i of wide) {
    const x = i % cols;
    const y = (i - x) / cols;
    for (let yy = Math.max(0, y - 1); yy <= Math.min(rows - 1, y + 1); yy++) {
      for (let xx = Math.max(0, x - 1); xx <= Math.min(cols - 1, x + 1); xx++) {
        const j = yy * cols + xx;
        if (gstamp[j] === frame) continue;
        gstamp[j] = frame;
        let g = 0;
        for (let a = Math.max(0, yy - 1); a <= Math.min(rows - 1, yy + 1) && !g; a++) {
          const r = a * cols;
          for (let b = Math.max(0, xx - 1); b <= Math.min(cols - 1, xx + 1); b++) {
            if (settled[r + b]) {
              g = 1;
              break;
            }
          }
        }
        if (grown[j] !== g) {
          grown[j] = g;
          regrown.push(j);
        }
      }
    }
  }
  // the cells to draw again: a pixel looks at the settled sand and the outline field of its own and the next cells, so
  // one round a settled change and one round an outline change; the cell itself for a loose grain
  let x0 = cols;
  let x1 = -1;
  let y0 = rows;
  let y1 = -1;
  const redraw = (i, k) => {
    const x = i % cols;
    const y = (i - x) / cols;
    const ya = Math.max(0, y - k);
    const yb = Math.min(rows - 1, y + k);
    const xa = Math.max(0, x - k);
    const xb = Math.min(cols - 1, x + k);
    if (xa < x0) x0 = xa;
    if (xb > x1) x1 = xb;
    if (ya < y0) y0 = ya;
    if (yb > y1) y1 = yb;
    for (let yy = ya; yy <= yb; yy++) {
      for (let xx = xa; xx <= xb; xx++) {
        const j = yy * cols + xx;
        if (stamp[j] === frame) continue;
        stamp[j] = frame;
        drawCell(s, look, pix, xx, yy);
      }
    }
  };
  for (const i of wide) redraw(i, 1);
  for (const i of regrown) redraw(i, 1);
  for (const i of own) redraw(i, 0);
  return [x0 * sc, y0 * sc, (x1 + 1) * sc - 1, (y1 + 1) * sc - 1];
}

function drawCell(s, look, pix, cx, cy) {
  const { cols, rows, grid } = s;
  const { settled, grown, room, sc, subA, subT, L, lam, W, loose } = look;
  const i = cy * cols + cx;
  const v = grid[i];
  const ox = cx * sc;
  const oy = cy * sc;
  const xl = cx > 0 ? -1 : 0;
  const xr = cx < cols - 1 ? 1 : 0;
  const yu = cy > 0 ? -cols : 0;
  const yd = cy < rows - 1 ? cols : 0;
  // all settled sand of one colour round it: its flat colour and its pattern
  if (settled[i] && settled[i + xl] && settled[i + xr] && settled[i + yu] && settled[i + yd] && settled[i + yu + xl] && settled[i + yu + xr] && settled[i + yd + xl] && settled[i + yd + xr]) {
    if (grid[i + xl] === v && grid[i + xr] === v && grid[i + yu] === v && grid[i + yd] === v && grid[i + yu + xl] === v && grid[i + yu + xr] === v && grid[i + yd + xl] === v && grid[i + yd + xr] === v) {
      const c = look.col[v] || colours(s, look, v);
      const pat = c[2];
      for (let jy = 0; jy < sc; jy++) {
        const py = oy + jy;
        const pr = (py % L) * L;
        let o = py * W + ox;
        for (let jx = 0; jx < sc; jx++, o++) pix[o] = pat[pr + ((ox + jx) % L)] ? c[1] : c[0];
      }
      return;
    }
  }
  // open air round it (no sand, no line, no glass near): one colour, and a loose grain if it holds one
  const r = room[i];
  if (!grown[i] && !grown[i + xl] && !grown[i + xr] && !grown[i + yu] && !grown[i + yd] && !grown[i + yu + xl] && !grown[i + yu + xr] && !grown[i + yd + xl] && !grown[i + yd + xr]
    && room[i + xl] === r && room[i + xr] === r && room[i + yu] === r && room[i + yd] === r && room[i + yu + xl] === r && room[i + yu + xr] === r && room[i + yd + xl] === r && room[i + yd + xr] === r) {
    const air = r === 2 ? GLASS : PAPER;
    const grain = v && v !== WALL ? (look.col[v] || colours(s, look, v))[0] : 0;
    for (let jy = 0; jy < sc; jy++) {
      let o = (oy + jy) * W + ox;
      for (let jx = 0; jx < sc; jx++, o++) pix[o] = grain && loose[jy * sc + jx] ? grain : air;
    }
    return;
  }
  // the edge of something: pixel by pixel
  for (let jy = 0; jy < sc; jy++) {
    const py = oy + jy;
    const ya = Math.min(rows - 1, Math.max(0, cy + subA[jy]));
    const yb = Math.min(rows - 1, ya + 1);
    const ty = cy + subA[jy] < 0 ? 0 : subT[jy];
    const ra = ya * cols;
    const rb = yb * cols;
    let o = py * W + ox;
    for (let jx = 0; jx < sc; jx++, o++) {
      const xa = Math.min(cols - 1, Math.max(0, cx + subA[jx]));
      const xb = Math.min(cols - 1, xa + 1);
      const tx = cx + subA[jx] < 0 ? 0 : subT[jx];
      const i00 = ra + xa;
      const i10 = ra + xb;
      const i01 = rb + xa;
      const i11 = rb + xb;
      const g00 = (1 - tx) * (1 - ty);
      const g10 = tx * (1 - ty);
      const g01 = (1 - tx) * ty;
      const g11 = tx * ty;
      const sv = settled[i00] * g00 + settled[i10] * g10 + settled[i01] * g01 + settled[i11] * g11;
      if (sv >= 0.5) {
        // the colour with the most weight among the settled cells round this pixel
        const a0 = settled[i00] ? g00 : 0;
        const a1 = settled[i10] ? g10 : 0;
        const a2 = settled[i01] ? g01 : 0;
        const a3 = settled[i11] ? g11 : 0;
        const v0 = grid[i00];
        const v1 = grid[i10];
        const v2 = grid[i01];
        const v3 = grid[i11];
        let best = v0;
        let bestW = a0 + (v1 === v0 ? a1 : 0) + (v2 === v0 ? a2 : 0) + (v3 === v0 ? a3 : 0);
        const w1 = a1 + (v2 === v1 ? a2 : 0) + (v3 === v1 ? a3 : 0);
        if (a1 && w1 > bestW) {
          best = v1;
          bestW = w1;
        }
        const w2 = a2 + (v3 === v2 ? a3 : 0);
        if (a2 && w2 > bestW) {
          best = v2;
          bestW = w2;
        }
        if (a3 > bestW) best = v3;
        const c = look.col[best] || colours(s, look, best);
        pix[o] = c[2][(py % L) * L + ((ox + jx) % L)] ? c[1] : c[0];
        continue;
      }
      // a grain outside the heap's shape (falling, or a lone one resting on the peak): a small round grain of its colour,
      // never an ink blot
      if (v && v !== WALL && loose[jy * sc + jx]) {
        pix[o] = (look.col[v] || colours(s, look, v))[0];
        continue;
      }
      const wv = (room[i00] === 0 ? g00 : 0) + (room[i10] === 0 ? g10 : 0) + (room[i01] === 0 ? g01 : 0) + (room[i11] === 0 ? g11 : 0);
      // the heap's outline, never in the glass (the bottle's own line is there)
      const gv = grown[i00] * g00 + grown[i10] * g10 + grown[i01] * g01 + grown[i11] * g11;
      if (gv >= lam && wv < 0.5) {
        pix[o] = INK;
        continue;
      }
      // glass and the space round a bottle are clear (the glass's line is drawn over it, rusttafel.js drawGlass)
      pix[o] = wv < 0.5 && room[i] === 2 ? GLASS : PAPER;
    }
  }
}

// the tray's flat tones (Fable's direction v3, 24 Dec 2026): [dry, wet] per band; a contour line where a furrow meets
// flat sand (a "sand ink", no ink on the ground) and a lighter one round a ridge; water in Mijn tuintje's pond blues
const BANDS = [
  ['#cf9d5a', '#b9874a'], // deep: the second, darker sand
  ['#e3b874', '#cda262'], // furrow
  ['#f2cf8f', '#dfb876'], // flat
  ['#f8e0ae', '#ebcd98'], // ridge: a bank, a heap, a sand tower's heap
].map((p) => p.map((h) => abgr(...hexRgb(h))));
const LINE_LOW = ['#a87840', '#94683a'].map((h) => abgr(...hexRgb(h))); // furrow against flat sand
const LINE_HIGH = ['#e0b46e', '#cfa262'].map((h) => abgr(...hexRgb(h))); // flat sand against a ridge
const WATERS = ['#9ed8f5', '#56b6e8', '#3f9ad6'].map((h) => abgr(...hexRgb(h)));
const bandOf = (v) => (v < DEEP ? 0 : v < BASE - BAND_STEP ? 1 : v > BASE + BAND_STEP ? 3 : 2);
// The spade's holes and heaps (tray.js `dug`) are drawn as moulded sand, as the sand shapes (Mark, 25 Dec 2026: "een
// schepje moet echt een schepje zijn"): no bands and no contour line, but one colour along the height (the deep sand,
// a furrow, flat sand, a ridge: the bands' own colours, so the edge of a hole meets the flat sand without a seam), lit
// from the upper left by the slope (the hole's upper left wall in shade, a heap's upper left side in the light) and a
// fine grain where it is not flat.
const RAMP_H = [[0.3, '#c08f50'], [DEEP, '#cf9d5a'], [0.8, '#e3b874'], [BASE, '#f2cf8f'], [1.3, '#f2d498'], [1.8, '#f4d9a4']].map(([v, h]) => [v, hexRgb(h)]);
const DUG_LIGHT = 0.6; // how strongly a slope (height per cell) lights or shades
// the height's colour, looked up (LUT_N steps from RAMP_H's lowest to its highest height), and a fixed grain table
const LUT_N = 256;
const LUT_LO = RAMP_H[0][0];
const LUT_HI = RAMP_H[RAMP_H.length - 1][0];
const LUT = (() => {
  const out = new Float32Array(LUT_N * 3);
  for (let n = 0; n < LUT_N; n++) {
    const hv = LUT_LO + ((LUT_HI - LUT_LO) * n) / (LUT_N - 1);
    let k = 1;
    while (k < RAMP_H.length - 1 && hv > RAMP_H[k][0]) k++;
    const [v0, c0] = RAMP_H[k - 1];
    const [v1, c1] = RAMP_H[k];
    const f = Math.min(1, Math.max(0, (hv - v0) / (v1 - v0)));
    for (let j = 0; j < 3; j++) out[n * 3 + j] = c0[j] + (c1[j] - c0[j]) * f;
  }
  return out;
})();
const NOISE = (() => {
  const g = new Float32Array(64 * 64);
  let v = 0x1234abcd;
  for (let i = 0; i < g.length; i++) {
    v = (Math.imul(v, 1664525) + 1013904223) >>> 0;
    g[i] = (v / 4294967296 - 0.5) * 0.09;
  }
  return g;
})();
// the colour per height step and light step, packed: one look-up per pixel
const LIT_N = 32;
const LIT_LO = 0.72;
const LIT_HI = 1.18;
const DUG = (() => {
  const out = new Uint32Array(LUT_N * LIT_N);
  for (let n = 0; n < LUT_N; n++) {
    for (let q = 0; q < LIT_N; q++) {
      const lit = LIT_LO + ((LIT_HI - LIT_LO) * q) / (LIT_N - 1);
      out[n * LIT_N + q] = abgr(LUT[n * 3] * lit, LUT[n * 3 + 1] * lit, LUT[n * 3 + 2] * lit);
    }
  }
  return out;
})();
const H_SCALE = (LUT_N - 1) / (LUT_HI - LUT_LO);
const L_SCALE = (LIT_N - 1) / (LIT_HI - LIT_LO);

/**
 * Draw the tray seen from above into `pix` (Uint32, cols*sc x rows*sc), only `box` ([x0, y0, x1, y1] in cells). Each
 * pixel takes the height, water and wetness between its four cells (bilinear) and then its flat band, so a band's edge
 * is a smooth line at the pixel's size, not a cell's step. Then the contours: a pixel on the low side of the furrow's
 * edge with a pixel `line` pixels away on the high side is the furrow's line (so a rake's groove and a dug channel read as
 * drawn shapes, cut paper), and the same, lighter, round a ridge. Water has no line.
 */
export function drawTray(t, pix, box = [0, 0, t.cols - 1, t.rows - 1], sc = 1, out = null, line = 2) {
  const { cols, rows, wet, dug } = t;
  // the height and the water softened a little (half the cell itself, an eighth each of its four neighbours) before
  // the bands are taken: the cells' grid no longer shows in a contour, and a rake's grooves keep most of their depth
  if (!t.hs || t.hs.length !== cols * rows) {
    t.hs = new Float32Array(cols * rows);
    t.ws = new Float32Array(cols * rows);
  }
  const h = t.hs;
  const w = t.ws;
  {
    const H = t.h;
    const Wt = t.w;
    for (let y = Math.max(0, box[1] - 3); y <= Math.min(rows - 1, box[3] + 3); y++) {
      const u = y > 0 ? -cols : 0;
      const d = y < rows - 1 ? cols : 0;
      for (let x = Math.max(0, box[0] - 3); x <= Math.min(cols - 1, box[2] + 3); x++) {
        const i = y * cols + x;
        const l = x > 0 ? -1 : 0;
        const r = x < cols - 1 ? 1 : 0;
        h[i] = (4 * H[i] + H[i + l] + H[i + r] + H[i + u] + H[i + d]) / 8;
        w[i] = (4 * Wt[i] + Wt[i + l] + Wt[i + r] + Wt[i + u] + Wt[i + d]) / 8;
      }
    }
  }
  // the light per cell (from the slope: central differences of the softened height, smooth across cells) and its grain,
  // only for the spade's sand; a pixel takes them bilinearly, so the light on a hole or a heap has no cell-sized steps
  if (dug) {
    if (!t.dugLit || t.dugLit.length !== cols * rows) {
      t.dugLit = new Float32Array(cols * rows);
      t.dugGrain = new Float32Array(cols * rows);
    }
    for (let y = Math.max(0, box[1] - 2); y <= Math.min(rows - 1, box[3] + 2); y++) {
      const u = y > 0 ? -cols : 0;
      const d = y < rows - 1 ? cols : 0;
      for (let x = Math.max(0, box[0] - 2); x <= Math.min(cols - 1, box[2] + 2); x++) {
        const i = y * cols + x;
        const l = x > 0 ? -1 : 0;
        const r = x < cols - 1 ? 1 : 0;
        const gx = (h[i + r] - h[i + l]) / Math.max(1, r - l);
        const gy = (h[i + d] - h[i + u]) / Math.max(1, (d - u) / cols);
        // per cell: the light by its slope (and darker wet), and how much grain (none on flat sand); a pixel blends them
        let lit = 1 + DUG_LIGHT * (gx + gy) * 0.7;
        lit = lit < 0.8 ? 0.8 : lit > 1.07 ? 1.07 : lit;
        if (wet[i] > 0.5) lit *= 0.93;
        t.dugLit[i] = lit;
        const dh = h[i] > BASE ? h[i] - BASE : BASE - h[i];
        const away = dh * 8.3 + (gx < 0 ? -gx : gx) * 4 + (gy < 0 ? -gy : gy) * 4;
        t.dugGrain[i] = away > 1 ? 1 : away;
      }
    }
  }
  const dugLit = t.dugLit;
  const dugGrain = t.dugGrain;
  // a cell's band and wetness (band * 2 + wet, 8: water): a cell whose 3 x 3 is all one such look gives every pixel
  // round it that look without interpolating (most of the tray)
  const n = cols * rows;
  if (!t.bs || t.bs.length !== n) t.bs = new Uint8Array(n);
  const bs = t.bs;
  const bx0 = Math.max(0, box[0] - 2);
  const bx1 = Math.min(cols - 1, box[2] + 2);
  const by0 = Math.max(0, box[1] - 2);
  const by1 = Math.min(rows - 1, box[3] + 2);
  for (let y = by0; y <= by1; y++) {
    for (let x = bx0; x <= bx1; x++) {
      const i = y * cols + x;
      // the spade's sand where it is not flat (flat sand there looks as flat sand anywhere: the quick way below)
      bs[i] = w[i] > 0.004 ? 8 : dug && dug[i] && (h[i] > BASE + 0.02 || h[i] < BASE - 0.02) ? 9 : bandOf(h[i]) * 2 + (wet[i] > 0.5 ? 1 : 0);
    }
  }
  const W = cols * sc;
  const inv = 1 / sc;
  const M = Math.max(1, line); // the contour's width in pixels: the margin round the box the contours look at
  const ox0 = box[0] * sc - M;
  const ox1 = (box[2] + 1) * sc - 1 + M;
  const oy0 = box[1] * sc - M;
  const oy1 = (box[3] + 1) * sc - 1 + M;
  const nx = ox1 - ox0 + 1;
  const ny = oy1 - oy0 + 1;
  // per column of pixels: its cell and the share of the next one (the same for every row)
  if (!t.cxBuf || t.cxBuf.length < nx) {
    t.cxBuf = new Int32Array(nx);
    t.axBuf = new Float32Array(nx);
  }
  if (!t.lookBuf || t.lookBuf.length < nx * ny) {
    t.lookBuf = new Uint8Array(nx * ny);
    t.dugBuf = new Uint32Array(nx * ny);
  }
  const dugPix = t.dugBuf; // per pixel: its colour when the spade dug there (0: not)
  const cx = t.cxBuf;
  const ax = t.axBuf;
  const look = t.lookBuf; // per pixel: band * 2 + wet, or 8 + water tone
  const at = (f, m) => (f < 0 ? 0 : f > m - 1 ? m - 1 : f);
  for (let k = 0; k < nx; k++) {
    const f = at((ox0 + k + 0.5) * inv - 0.5, cols);
    const i = Math.min(cols - 2, f | 0);
    cx[k] = i;
    ax[k] = f - i;
  }
  const uniform = (i) => {
    const c = bs[i];
    const a = i - cols;
    const b = i + cols;
    return bs[a - 1] === c && bs[a] === c && bs[a + 1] === c && bs[i - 1] === c && bs[i + 1] === c && bs[b - 1] === c && bs[b] === c && bs[b + 1] === c;
  };
  for (let py = 0; py < ny; py++) {
    const fy = at((oy0 + py + 0.5) * inv - 0.5, rows);
    const iy = Math.min(rows - 2, fy | 0);
    const ay = fy - iy;
    const r0 = iy * cols;
    let lastCell = -1;
    let lastUni = false;
    for (let k = 0; k < nx; k++) {
      const ix = cx[k];
      const i = r0 + ix;
      if (i !== lastCell) {
        lastCell = i;
        lastUni = ix > 0 && iy > 0 && bs[i] < 8 && uniform(i);
      }
      const o = py * nx + k;
      dugPix[o] = 0;
      if (lastUni) {
        look[o] = bs[i];
        continue;
      }
      const fx = ax[k];
      const j = i + cols;
      const g00 = (1 - fx) * (1 - ay);
      const g10 = fx * (1 - ay);
      const g01 = (1 - fx) * ay;
      const g11 = fx * ay;
      const water = w[i] * g00 + w[i + 1] * g10 + w[j] * g01 + w[j + 1] * g11;
      if (water > 0.004) {
        look[o] = 8 + (water < SHALLOW ? 0 : water < DEEP_WATER ? 1 : 2);
        continue;
      }
      const hv = h[i] * g00 + h[i + 1] * g10 + h[j] * g01 + h[j + 1] * g11;
      const wv = wet[i] * g00 + wet[i + 1] * g10 + wet[j] * g01 + wet[j + 1] * g11;
      look[o] = bandOf(hv) * 2 + (wv > 0.5 ? 1 : 0);
      if (dug && (dug[i] | dug[i + 1] | dug[j] | dug[j + 1])) {
        if (bs[i] === 9 || bs[i + 1] === 9 || bs[j] === 9 || bs[j + 1] === 9) {
          // the slope here, across and down (height per cell), from the four cells round the pixel
          // the height's colour (DUG), the cells' light and grain (worked out per cell above) blended
          let n = ((hv - LUT_LO) * H_SCALE) | 0;
          n = n < 0 ? 0 : n > LUT_N - 1 ? LUT_N - 1 : n;
          const lit = (dugLit[i] * g00 + dugLit[i + 1] * g10 + dugLit[j] * g01 + dugLit[j + 1] * g11) * (1 + NOISE[(((oy0 + py) & 63) << 6) | ((ox0 + k) & 63)] * (dugGrain[i] * g00 + dugGrain[i + 1] * g10 + dugGrain[j] * g01 + dugGrain[j + 1] * g11));
          let q = ((lit - LIT_LO) * L_SCALE + 0.5) | 0;
          q = q < 0 ? 0 : q > LIT_N - 1 ? LIT_N - 1 : q;
          dugPix[o] = DUG[n * LIT_N + q];
        } else dugPix[o] = BANDS[look[o] >> 1][look[o] & 1]; // flat sand the spade touched: no contour line round a heap
      }
    }
  }
  // the colours, with the contours (only inside the box, the margin was for looking)
  const bandAt = (o) => (look[o] >= 8 ? -1 : look[o] >> 1);
  for (let py = M; py < ny - M; py++) {
    const oy = oy0 + py;
    let d = out ? (oy - out.y) * out.stride + (ox0 + M - out.x) : oy * W + ox0 + M;
    for (let k = M; k < nx - M; k++, d++) {
      const o = py * nx + k;
      const c = look[o];
      if (c >= 8) {
        pix[d] = WATERS[c - 8];
        continue;
      }
      if (dugPix[o]) {
        pix[d] = dugPix[o];
        continue;
      }
      const band = c >> 1;
      const wt = c & 1;
      let colour = BANDS[band][wt];
      if (band === 1 || band === 2) {
        // the highest band `line` pixels away, across and along
        const D = Math.max(1, Math.round(M * 0.7));
        const up = Math.max(bandAt(o - M), bandAt(o + M), bandAt(o - M * nx), bandAt(o + M * nx), bandAt(o - D * nx - D), bandAt(o - D * nx + D), bandAt(o + D * nx - D), bandAt(o + D * nx + D));
        if (band === 1 && up >= 2) colour = LINE_LOW[wt];
        else if (band === 2 && up === 3) colour = LINE_HIGH[wt];
      }
      pix[d] = colour;
    }
  }
}
