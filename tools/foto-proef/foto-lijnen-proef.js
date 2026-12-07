// EXPERIMENT, not shipped (never imported from web/): the second attempt at Van een foto of 7 Dec 2026
// (Mark: "De foto's zijn op elk niveau veel te abstract ... nog 1 x proberen"). It is kept so the
// before/after in docs/games/kleuren.md#second-attempt-7-december-2026 can be made again
// (tools/foto-proef/contact-sheet.py). The verdict there: objects get more recognisable, but faces
// are not kept safe without a model, so web/games/kleuren/foto-lijnen.js stays as it was.
//
// The pipeline, per detail level:
//   1. average the photo down to a grid of 160/200/240 cells on the long side, in Lab colour, with a
//      skin-colour mark per cell (YCbCr box);
//   2. faces without a model: skin cells closed and their holes filled make blobs; a compact blob
//      (not a wall, not a floor: size, sides touched, fill of its box, aspect) is a face zone, grown by
//      a margin, with a head zone around it; a skin blob that is not face-like is a "loose" zone;
//   3. texture away, edges kept: two Kuwahara rounds, two bilateral rounds;
//   4. edges: Sobel, non-maximum suppression, hysteresis; none in a face or head zone (only the face
//      zone's own outline); small closed shapes (eyes, a mouth) dropped in loose zones (or everywhere
//      with `guard`); short pieces dropped, longer towards the picture's edges (the subject first);
//   5. parts: the edges, one cell thicker, cut the picture; small pieces and the edges go to the
//      nearest part, at most `maxRegions`; the edges that are no border become open lines (`lines`);
//   6. trace, simplify and round off as in the shipped module.

/** The photo is drawn at most this big (long side, px) before it is averaged down (foto.js). */
export const MAX_SIDE = 800;
/** The page: 1000 units on its long side, lines of 8 units (about 1.7 mm on A4). */
export const PAGE_LONG = 1000;
export const STROKE = 8;
/** The lines inside the parts are a little thinner than the parts' own borders. */
export const LINE_STROKE = 6;
const PAD = STROKE; // room for the frame's line inside the viewBox

/**
 * The detail levels, simplest first. grid: cells on the long side; seg: the segmentation's scale
 * (bigger: fewer, larger parts); minArea: the smallest part in the middle of the picture, as a share
 * of it; edgeMul: how many times bigger the smallest part is in the picture's corners; maxRegions:
 * at most this many parts. The face rules (FACE) are the same at every level.
 */
export const DETAIL = Object.freeze([
  Object.freeze({ grid: 160, edgeHi: 14, minLine: 0.2, minArea: 0.01, edgeMul: 3, maxRegions: 14 }),
  Object.freeze({ grid: 200, edgeHi: 11, minLine: 0.12, minArea: 0.005, edgeMul: 3, maxRegions: 24 }),
  Object.freeze({ grid: 240, edgeHi: 9, minLine: 0.08, minArea: 0.0025, edgeMul: 3, maxRegions: 36 }),
]);
export const MAX_DETAIL = DETAIL.length - 1;

/**
 * Faces. minBlob: the smallest skin blob that counts as a face (share of the picture); margin: the
 * face zone grows by this share of the blob's size; head: the head zone is the blob's box grown by
 * this much of its size on every side (more upwards, for the hair); headMin: in a head zone the
 * smallest part is this share of the face zone (at least the level's own minimum).
 */
export const FACE = Object.freeze({ minBlob: 0.002, maxBlob: 0.4, solid: 0.35, margin: 0.12, head: 0.25, headUp: 0.35, looseMax: 0.12 });

// ---------- pixels to a small grid ----------

const srgb = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  srgb[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

/** The size of the grid for a w x h photo: `long` cells on the long side, at least 8 on the other. */
export function gridSize(w, h, long) {
  if (w >= h) return { gw: long, gh: Math.max(8, Math.round((long * h) / w)) };
  return { gw: Math.max(8, Math.round((long * w) / h)), gh: long };
}

/**
 * Average RGBA pixels (w x h) into a gw x gh grid: Lab colours (3 floats a cell) and a skin mark per
 * cell. Only this small grid goes on; the caller wipes the pixels.
 */
export function toGrid(rgba, w, h, gw, gh) {
  const sum = new Float64Array(gw * gh * 3);
  const raw = new Float64Array(gw * gh * 3);
  const n = new Float64Array(gw * gh);
  for (let y = 0; y < h; y++) {
    const gy = Math.min(gh - 1, Math.floor((y * gh) / h));
    for (let x = 0; x < w; x++) {
      const gx = Math.min(gw - 1, Math.floor((x * gw) / w));
      const i = (y * w + x) * 4;
      const c = gy * gw + gx;
      sum[c * 3] += srgb[rgba[i]];
      sum[c * 3 + 1] += srgb[rgba[i + 1]];
      sum[c * 3 + 2] += srgb[rgba[i + 2]];
      raw[c * 3] += rgba[i];
      raw[c * 3 + 1] += rgba[i + 1];
      raw[c * 3 + 2] += rgba[i + 2];
      n[c] += 1;
    }
  }
  const lab = new Float32Array(gw * gh * 3);
  const skin = new Uint8Array(gw * gh);
  for (let c = 0; c < gw * gh; c++) {
    const k = n[c] || 1;
    const r = sum[c * 3] / k;
    const g = sum[c * 3 + 1] / k;
    const b = sum[c * 3 + 2] / k;
    const X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
    const Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
    lab[c * 3] = 116 * Y - 16;
    lab[c * 3 + 1] = 500 * (X - Y);
    lab[c * 3 + 2] = 200 * (Y - Z);
    skin[c] = isSkin(raw[c * 3] / k, raw[c * 3 + 1] / k, raw[c * 3 + 2] / k) ? 1 : 0;
  }
  sum.fill(0);
  raw.fill(0);
  return { lab, skin };
}

/**
 * Skin colour, wide on purpose (light to dark skin, warm and cool light): YCbCr in the usual skin
 * box, red the largest channel, not too dark or too grey. It also finds wood, brick, a ginger cat or
 * a brown teddy; those lose only the detail inside them, never their outline.
 */
export function isSkin(r, g, b) {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return y > 30 && cb >= 77 && cb <= 124 && cr >= 137 && cr <= 178 && r > g && g >= b * 0.9 && (r - g) / r <= 0.45 && (r - b) / r >= 0.12;
}

// ---------- faces ----------

/** Grow (or shrink) a mask by r cells, a square at a time, in place. */
function morph(mask, gw, gh, r, grow) {
  const src = Uint8Array.from(mask);
  const tmp = new Uint8Array(mask.length);
  // rows, then columns (a square window)
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      let v = grow ? 0 : 1;
      for (let d = -r; d <= r; d++) {
        const xx = x + d;
        const s = xx < 0 || xx >= gw ? (grow ? 0 : 1) : src[y * gw + xx];
        if (grow ? s : !s) {
          v = grow ? 1 : 0;
          break;
        }
      }
      tmp[y * gw + x] = v;
    }
  }
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      let v = grow ? 0 : 1;
      for (let d = -r; d <= r; d++) {
        const yy = y + d;
        const s = yy < 0 || yy >= gh ? (grow ? 0 : 1) : tmp[yy * gw + x];
        if (grow ? s : !s) {
          v = grow ? 1 : 0;
          break;
        }
      }
      mask[y * gw + x] = v;
    }
  }
  src.fill(0);
  tmp.fill(0);
}

/** Fill the holes of a mask (whatever the outside cannot reach without crossing it), in place. */
function fillHoles(mask, gw, gh) {
  const out = new Uint8Array(mask.length);
  const queue = new Int32Array(mask.length);
  let tail = 0;
  for (let x = 0; x < gw; x++) {
    for (const y of [0, gh - 1]) if (!mask[y * gw + x] && !out[y * gw + x]) (out[y * gw + x] = 1), (queue[tail++] = y * gw + x);
  }
  for (let y = 0; y < gh; y++) {
    for (const x of [0, gw - 1]) if (!mask[y * gw + x] && !out[y * gw + x]) (out[y * gw + x] = 1), (queue[tail++] = y * gw + x);
  }
  for (let head = 0; head < tail; head++) {
    const i = queue[head];
    const x = i % gw;
    const y = (i - x) / gw;
    for (const j of [x > 0 ? i - 1 : -1, x < gw - 1 ? i + 1 : -1, y > 0 ? i - gw : -1, y < gh - 1 ? i + gw : -1]) {
      if (j >= 0 && !mask[j] && !out[j]) {
        out[j] = 1;
        queue[tail++] = j;
      }
    }
  }
  for (let i = 0; i < mask.length; i++) mask[i] = out[i] ? 0 : 1;
  out.fill(0);
  queue.fill(0);
}

/** 4-connected parts of equal value: part id per cell, and the number of parts. */
function components(label, gw, gh) {
  const comp = new Int32Array(gw * gh).fill(-1);
  const stack = new Int32Array(gw * gh);
  let n = 0;
  for (let s = 0; s < gw * gh; s++) {
    if (comp[s] >= 0) continue;
    let top = 0;
    stack[top++] = s;
    comp[s] = n;
    while (top) {
      const i = stack[--top];
      const x = i % gw;
      const y = (i - x) / gw;
      for (const j of [x > 0 ? i - 1 : -1, x < gw - 1 ? i + 1 : -1, y > 0 ? i - gw : -1, y < gh - 1 ? i + gw : -1]) {
        if (j >= 0 && comp[j] < 0 && label[j] === label[i]) {
          comp[j] = n;
          stack[top++] = j;
        }
      }
    }
    n++;
  }
  stack.fill(0);
  return { comp, n };
}

/**
 * The face zones from the skin marks: closed (small gaps such as a glasses' frame bridged), holes
 * filled, one blob each; every blob of at least FACE.minBlob of the picture is a face zone, grown by
 * a margin. Returns `face` (zone number + 1 per cell, 0 outside), `head` (1 in a head zone) and the
 * zones (cells, box).
 */
export function faceZones(skin, gw, gh) {
  const total = gw * gh;
  const mask = Uint8Array.from(skin);
  const r = Math.max(1, Math.round(Math.max(gw, gh) / 120));
  morph(mask, gw, gh, r, true);
  morph(mask, gw, gh, r, false);
  fillHoles(mask, gw, gh);
  const { comp, n } = components(mask, gw, gh);
  const info = Array.from({ length: n }, () => ({ cells: 0, x0: gw, y0: gh, x1: -1, y1: -1, on: 0 }));
  for (let i = 0; i < total; i++) {
    const z = info[comp[i]];
    z.on = mask[i];
    if (!mask[i]) continue;
    const x = i % gw;
    const y = (i - x) / gw;
    z.cells++;
    if (x < z.x0) z.x0 = x;
    if (x > z.x1) z.x1 = x;
    if (y < z.y0) z.y0 = y;
    if (y > z.y1) z.y1 = y;
  }
  const zones = [];
  const id = new Int32Array(n).fill(-1);
  const loose = new Uint8Array(total);
  info.forEach((z, c) => {
    if (!z.on || z.cells < FACE.minBlob * total) return;
    const w = z.x1 - z.x0 + 1;
    const h = z.y1 - z.y0 + 1;
    const sides = (z.x0 === 0) + (z.y0 === 0) + (z.x1 === gw - 1) + (z.y1 === gh - 1);
    // a face (with its neck, perhaps a chest) is one compact blob, not a warm wall or a wooden floor
    // (a head is not cut off at the top of a child's photo, and is not as wide as the picture)
    const faceLike = z.cells <= FACE.maxBlob * total && sides <= 2 && z.y0 > 0 && !(z.x0 === 0 && z.x1 === gw - 1) && z.cells / (w * h) >= FACE.solid && h / w >= 0.5 && h / w <= 3.5;
    if (faceLike) {
      id[c] = zones.length;
      zones.push(z);
    } else id[c] = -2;
  });
  for (let i = 0; i < total; i++) if (id[comp[i]] === -2) loose[i] = 1;
  const face = new Uint8Array(total);
  const head = new Uint8Array(total);
  if (zones.length) {
    for (let i = 0; i < total; i++) if (id[comp[i]] >= 0) face[i] = id[comp[i]] + 1;
    // grow each zone by its margin (one zone does not grow into another)
    for (let zi = 0; zi < zones.length; zi++) {
      const z = zones[zi];
      const size = Math.max(z.x1 - z.x0, z.y1 - z.y0) + 1;
      const m = Math.max(1, Math.round(size * FACE.margin));
      const one = new Uint8Array(total);
      for (let i = 0; i < total; i++) one[i] = face[i] === zi + 1 ? 1 : 0;
      morph(one, gw, gh, m, true);
      for (let i = 0; i < total; i++) if (one[i] && !face[i]) face[i] = zi + 1;
      // the head zone: the face zone grown further (ears, a beard, glasses' arms), and upwards (hair)
      const hm = Math.max(1, Math.round(size * FACE.head));
      morph(one, gw, gh, hm, true);
      const up = Math.round((z.y1 - z.y0 + 1) * FACE.headUp);
      for (let y = 0; y < gh; y++) {
        for (let x = 0; x < gw; x++) {
          if (!one[y * gw + x]) continue;
          head[y * gw + x] = 1;
          for (let k = 1; k <= up && y - k >= 0; k++) head[(y - k) * gw + x] = 1;
        }
      }
      one.fill(0);
    }
  }
  mask.fill(0);
  comp.fill(0);
  return { face, head, loose, zones };
}

// ---------- the edge-preserving blur and the segmentation ----------

/**
 * A Kuwahara filter (radius r), in place: each cell takes the mean colour of the calmest of the four
 * (r+1) x (r+1) squares it is a corner of. Texture (fur, wood grain, brick, hair) flattens; an edge
 * stays where it is, because the calm square lies on one side of it.
 */
function kuwahara(lab, gw, gh, r) {
  const W = gw + 1;
  const S = new Float64Array(W * (gh + 1) * 4); // integral images of L, a, b and L*L
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const i = (y * gw + x) * 3;
      const o = ((y + 1) * W + x + 1) * 4;
      const u = (y * W + x + 1) * 4;
      const l = ((y + 1) * W + x) * 4;
      const ul = (y * W + x) * 4;
      const v = [lab[i], lab[i + 1], lab[i + 2], lab[i] * lab[i]];
      for (let c = 0; c < 4; c++) S[o + c] = v[c] + S[u + c] + S[l + c] - S[ul + c];
    }
  }
  const box = (x0, y0, x1, y1, c) => S[((y1 + 1) * W + x1 + 1) * 4 + c] - S[(y0 * W + x1 + 1) * 4 + c] - S[((y1 + 1) * W + x0) * 4 + c] + S[(y0 * W + x0) * 4 + c];
  const out = new Float32Array(lab.length);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      let best = Infinity;
      let bx0 = 0;
      let by0 = 0;
      let bx1 = 0;
      let by1 = 0;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const x0 = Math.max(0, Math.min(x, x + sx * r));
        const x1 = Math.min(gw - 1, Math.max(x, x + sx * r));
        const y0 = Math.max(0, Math.min(y, y + sy * r));
        const y1 = Math.min(gh - 1, Math.max(y, y + sy * r));
        const n = (x1 - x0 + 1) * (y1 - y0 + 1);
        const m = box(x0, y0, x1, y1, 0) / n;
        const v = box(x0, y0, x1, y1, 3) / n - m * m;
        if (v < best) {
          best = v;
          [bx0, by0, bx1, by1] = [x0, y0, x1, y1];
        }
      }
      const n = (bx1 - bx0 + 1) * (by1 - by0 + 1);
      const o = (y * gw + x) * 3;
      for (let c = 0; c < 3; c++) out[o + c] = box(bx0, by0, bx1, by1, c) / n;
    }
  }
  lab.set(out);
  out.fill(0);
  S.fill(0);
}

/** A bilateral filter on the Lab grid (radius 2), in place: flat stays flat, edges stay sharp. */
function bilateral(lab, gw, gh, sigmaR) {
  const src = Float32Array.from(lab);
  const sw = [];
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) sw.push([dx, dy, Math.exp(-(dx * dx + dy * dy) / (2 * 1.5 * 1.5))]);
  const inv = 1 / (2 * sigmaR * sigmaR);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const o = (y * gw + x) * 3;
      const L0 = src[o];
      const a0 = src[o + 1];
      const b0 = src[o + 2];
      let L = 0;
      let a = 0;
      let b = 0;
      let s = 0;
      for (const [dx, dy, ws] of sw) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= gw || yy >= gh) continue;
        const i = (yy * gw + xx) * 3;
        const dl = src[i] - L0;
        const da = src[i + 1] - a0;
        const db = src[i + 2] - b0;
        const wt = ws * Math.exp(-(dl * dl + da * da + db * db) * inv);
        L += src[i] * wt;
        a += src[i + 1] * wt;
        b += src[i + 2] * wt;
        s += wt;
      }
      lab[o] = L / s;
      lab[o + 1] = a / s;
      lab[o + 2] = b / s;
    }
  }
  src.fill(0);
}

/**
 * Felzenszwalb-Huttenlocher graph segmentation on the 8-connected grid: edges by colour difference,
 * smallest first; two parts join when the edge is no bigger than either part's inner difference plus
 * `k / size`. Then parts under `minCells` join their cheapest neighbour. Returns a part id per cell.
 */
// ---------- edges ----------

/**
 * The strong edges of the blurred picture, one cell thin: a Sobel on the colours, non-maximum
 * suppression across the edge, then hysteresis (cells over `hi`, and cells over hi/2 joined to them).
 * Returns 1 per edge cell.
 */
export function edgeMask(lab, gw, gh, hi) {
  const total = gw * gh;
  const mag = new Float32Array(total);
  const dir = new Uint8Array(total); // 0: across x, 1: diagonal, 2: across y, 3: the other diagonal
  const at = (x, y, c) => lab[(Math.min(gh - 1, Math.max(0, y)) * gw + Math.min(gw - 1, Math.max(0, x))) * 3 + c];
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      let best = -1;
      let bx = 0;
      let by = 0;
      let sum = 0;
      for (let c = 0; c < 3; c++) {
        const gx = at(x + 1, y - 1, c) + 2 * at(x + 1, y, c) + at(x + 1, y + 1, c) - at(x - 1, y - 1, c) - 2 * at(x - 1, y, c) - at(x - 1, y + 1, c);
        const gy = at(x - 1, y + 1, c) + 2 * at(x, y + 1, c) + at(x + 1, y + 1, c) - at(x - 1, y - 1, c) - 2 * at(x, y - 1, c) - at(x + 1, y - 1, c);
        const m = gx * gx + gy * gy;
        sum += m;
        if (m > best) {
          best = m;
          bx = gx;
          by = gy;
        }
      }
      const i = y * gw + x;
      mag[i] = Math.sqrt(sum) / 8;
      const a = ((Math.atan2(by, bx) * 180) / Math.PI + 180) % 180;
      dir[i] = a < 22.5 || a >= 157.5 ? 0 : a < 67.5 ? 1 : a < 112.5 ? 2 : 3;
    }
  }
  const OFF = [[1, 0], [1, 1], [0, 1], [-1, 1]];
  const thin = new Float32Array(total);
  for (let y = 1; y < gh - 1; y++) {
    for (let x = 1; x < gw - 1; x++) {
      const i = y * gw + x;
      const [dx, dy] = OFF[dir[i]];
      if (mag[i] >= mag[i + dy * gw + dx] && mag[i] > mag[i - dy * gw - dx]) thin[i] = mag[i];
    }
  }
  const keep = new Uint8Array(total);
  const queue = new Int32Array(total);
  let tail = 0;
  for (let i = 0; i < total; i++) if (thin[i] >= hi) (keep[i] = 1), (queue[tail++] = i);
  for (let h = 0; h < tail; h++) {
    const i = queue[h];
    const x = i % gw;
    const y = (i - x) / gw;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= gw || yy >= gh) continue;
        const j = yy * gw + xx;
        if (!keep[j] && thin[j] >= hi * 0.5) (keep[j] = 1), (queue[tail++] = j);
      }
    }
  }
  mag.fill(0);
  thin.fill(0);
  queue.fill(0);
  return keep;
}

/** How far a point is from the middle: 0 in the middle, 1 in the corners. */
const away = (x, y, gw, gh) => {
  const cx = (x + 0.5) / gw - 0.5;
  const cy = (y + 0.5) / gh - 0.5;
  return Math.min(1, (cx * cx + cy * cy) * 2);
};

/**
 * Drop the short bits of edge (8-connected pieces under `minLen` cells, longer towards the picture's
 * edges: the subject is usually in the middle, so the background gets simpler), in place.
 */
function dropShort(edge, gw, gh, minLen, edgeMul) {
  const total = gw * gh;
  const seen = new Uint8Array(total);
  const stack = new Int32Array(total);
  const piece = [];
  for (let s = 0; s < total; s++) {
    if (!edge[s] || seen[s]) continue;
    piece.length = 0;
    let top = 0;
    stack[top++] = s;
    seen[s] = 1;
    let mx = 0;
    let my = 0;
    while (top) {
      const i = stack[--top];
      piece.push(i);
      const x = i % gw;
      const y = (i - x) / gw;
      mx += x;
      my += y;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= gw || yy >= gh) continue;
          const j = yy * gw + xx;
          if (edge[j] && !seen[j]) (seen[j] = 1), (stack[top++] = j);
        }
      }
    }
    const r2 = away(mx / piece.length, my / piece.length, gw, gh);
    if (piece.length < minLen * (1 + (edgeMul - 1) * r2)) for (const i of piece) edge[i] = 0;
  }
  seen.fill(0);
  stack.fill(0);
}

/**
 * The second guard, for a face the blob test missed (a face in front of a warm wall is one blob with
 * it): in every skin-coloured area, a piece of edge that fits in a box under `maxSide` cells (an eye,
 * a mouth, a nostril, a brow: small, closed shapes) goes, in place. Long lines (an outline) stay.
 */
function dropSmallIn(edge, zone, gw, gh, maxSide) {
  const total = gw * gh;
  const seen = new Uint8Array(total);
  const stack = new Int32Array(total);
  const piece = [];
  for (let s = 0; s < total; s++) {
    if (!edge[s] || seen[s]) continue;
    piece.length = 0;
    let top = 0;
    stack[top++] = s;
    seen[s] = 1;
    let x0 = gw;
    let y0 = gh;
    let x1 = -1;
    let y1 = -1;
    let inZone = 0;
    while (top) {
      const i = stack[--top];
      piece.push(i);
      const x = i % gw;
      const y = (i - x) / gw;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (zone[i]) inZone++;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= gw || yy >= gh) continue;
          const j = yy * gw + xx;
          if (edge[j] && !seen[j]) (seen[j] = 1), (stack[top++] = j);
        }
      }
    }
    if (inZone * 2 >= piece.length && Math.max(x1 - x0, y1 - y0) + 1 < maxSide) for (const i of piece) edge[i] = 0;
  }
  seen.fill(0);
  stack.fill(0);
}

// ---------- parts from the edges ----------

/**
 * The parts: the edges, thickened by one cell so small gaps close, cut the picture into pieces
 * (4-connected); pieces under the level's minimum (bigger towards the edges) are given up, and
 * every cell that is not in a kept piece (the edges themselves, the small pieces) goes to the
 * nearest kept piece, so the border between two parts runs along the middle of their edge. Then,
 * while there are more than `maxRegions`, the smallest part goes into the neighbour it shares the
 * longest border with; a face zone is never merged away. Returns a region id per cell and the count.
 */
export function regionsFromEdges(edge, face, gw, gh, opt) {
  const total = gw * gh;
  const wall = Uint8Array.from(edge);
  morph(wall, gw, gh, 1, true);
  const { comp, n } = components(wall, gw, gh);
  const area = new Float64Array(n);
  const sx = new Float64Array(n);
  const sy = new Float64Array(n);
  const isFace = new Uint8Array(n);
  for (let i = 0; i < total; i++) {
    if (wall[i]) continue;
    const c = comp[i];
    area[c]++;
    sx[c] += i % gw;
    sy[c] += Math.floor(i / gw);
    if (face[i]) isFace[c] = 1;
  }
  const label = new Int32Array(total).fill(-1);
  const queue = new Int32Array(total);
  let tail = 0;
  for (let i = 0; i < total; i++) {
    if (wall[i]) continue;
    const c = comp[i];
    const need = opt.minArea * total * (1 + (opt.edgeMul - 1) * away(sx[c] / area[c], sy[c] / area[c], gw, gh));
    if (isFace[c] || area[c] >= need) {
      label[i] = c;
      queue[tail++] = i;
    }
  }
  if (!tail) {
    label.fill(0);
    tail = 0;
  }
  for (let h = 0; h < tail; h++) {
    const i = queue[h];
    const x = i % gw;
    const y = (i - x) / gw;
    for (const j of [x > 0 ? i - 1 : -1, x < gw - 1 ? i + 1 : -1, y > 0 ? i - gw : -1, y < gh - 1 ? i + gw : -1]) {
      if (j >= 0 && label[j] < 0) {
        label[j] = label[i];
        queue[tail++] = j;
      }
    }
  }
  // the growth can cut a part in two (around a corner of an edge): make the parts connected again
  const again = components(label, gw, gh);
  const merged = capRegions(again.comp, again.n, face, gw, gh, opt.maxRegions, opt.minArea * 0.25 * total);
  wall.fill(0);
  comp.fill(0);
  label.fill(0);
  queue.fill(0);
  again.comp.fill(0);
  return merged;
}

/**
 * Merge parts: every part under `minCells`, then the smallest while there are more than `max`,
 * each into the neighbour it shares the longest border with (a face zone only takes a part that has
 * no other neighbour, and is never merged into another). Returns compact ids and the count.
 */
function capRegions(comp, n, face, gw, gh, max, minCells) {
  const total = gw * gh;
  const parent = Int32Array.from({ length: n }, (_, i) => i);
  const find = (a) => {
    while (parent[a] !== a) a = parent[a] = parent[parent[a]];
    return a;
  };
  const area = new Float64Array(n);
  const faceCells = new Float64Array(n);
  const isFace = new Uint8Array(n);
  const borders = Array.from({ length: n }, () => new Map());
  for (let i = 0; i < total; i++) {
    const a = comp[i];
    area[a]++;
    if (face[i]) faceCells[a]++;
    const x = i % gw;
    const y = (i - x) / gw;
    for (const j of [x < gw - 1 ? i + 1 : -1, y < gh - 1 ? i + gw : -1]) {
      if (j < 0 || comp[j] === a) continue;
      const b = comp[j];
      borders[a].set(b, (borders[a].get(b) || 0) + 1);
      borders[b].set(a, (borders[b].get(a) || 0) + 1);
    }
  }
  // a face zone is a part that is mostly face (a neighbour that took a few of its outline cells is not)
  for (let a = 0; a < n; a++) if (faceCells[a] * 2 > area[a]) isFace[a] = 1;
  const alive = new Set();
  for (let a = 0; a < n; a++) if (area[a]) alive.add(a);
  const merge = (a, into) => {
    parent[a] = into;
    area[into] += area[a];
    for (const [b, len] of borders[a]) {
      borders[b].delete(a);
      if (b === into) continue;
      borders[into].set(b, (borders[into].get(b) || 0) + len);
      borders[b].set(into, (borders[b].get(into) || 0) + len);
    }
    borders[into].delete(a);
    borders[a].clear();
    alive.delete(a);
  };
  const target = (a) => {
    let best = -1;
    let bl = -1;
    for (const [b, len] of borders[a]) {
      const l = isFace[b] ? len * 1e-6 : len;
      if (l > bl || (l === bl && b < best)) {
        bl = l;
        best = b;
      }
    }
    return best;
  };
  for (;;) {
    let pick = -1;
    for (const a of alive) {
      if (isFace[a] && area[a] >= minCells) continue;
      if ((area[a] < minCells || alive.size > max) && (pick < 0 || area[a] < area[pick])) pick = a;
    }
    if (pick < 0) break;
    const b = target(pick);
    if (b < 0) break;
    merge(pick, b);
  }
  const ids = new Map();
  for (const a of alive) ids.set(a, ids.size);
  const region = new Int32Array(total);
  for (let i = 0; i < total; i++) region[i] = ids.get(find(comp[i]));
  return { region, count: ids.size };
}

// ---------- lines inside the parts ----------

/**
 * The edges that are not a border between two parts (an edge with a gap, the fold of a blanket, a
 * line on a car's door) as open lines: every edge cell more than two cells from a part's border,
 * walked into chains; chains under `minLen` go. Returns polylines in grid units.
 */
export function linesFromEdges(edge, region, gw, gh, minLen) {
  const total = gw * gh;
  const keep = new Uint8Array(total);
  const near = new Uint8Array(total);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const i = y * gw + x;
      if ((x < gw - 1 && region[i] !== region[i + 1]) || (y < gh - 1 && region[i] !== region[i + gw])) {
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const xx = x + dx;
            const yy = y + dy;
            if (xx >= 0 && yy >= 0 && xx < gw && yy < gh) near[yy * gw + xx] = 1;
          }
        }
      }
    }
  }
  for (let i = 0; i < total; i++) keep[i] = edge[i] && !near[i] ? 1 : 0;
  const nb = (i) => {
    const x = i % gw;
    const y = (i - x) / gw;
    const out = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < gw && yy < gh && keep[yy * gw + xx] === 1) out.push(yy * gw + xx);
      }
    }
    return out;
  };
  const lines = [];
  const walk = (s) => {
    const pts = [s];
    keep[s] = 2;
    let cur = s;
    for (;;) {
      const next = nb(cur);
      if (!next.length) break;
      const j = next.find((q) => Math.abs(q - cur) === 1 || Math.abs(q - cur) === gw) ?? next[0];
      keep[j] = 2;
      pts.push(j);
      cur = j;
    }
    if (pts.length >= minLen) lines.push(pts.map((i) => [(i % gw) + 0.5, Math.floor(i / gw) + 0.5]));
  };
  for (let i = 0; i < total; i++) if (keep[i] === 1 && nb(i).length <= 1) walk(i);
  for (let i = 0; i < total; i++) if (keep[i] === 1) walk(i);
  keep.fill(0);
  near.fill(0);
  return lines;
}

// ---------- tracing the shared borders ----------

/**
 * The borders between regions as chains of grid corners, each traced once: a chain runs from one
 * junction (three or more regions, or a corner of the picture) to the next, or is a closed loop.
 * Each chain knows the region on its left and on its right (-1: outside the picture).
 */
export function traceChains(region, gw, gh) {
  const W = gw + 1;
  const at = (x, y) => (x < 0 || y < 0 || x >= gw || y >= gh ? -1 : region[y * gw + x]);
  // edges from corner (x, y): right (to x+1, y) separates cells (x, y-1) and (x, y); down (to x, y+1) separates (x-1, y) and (x, y)
  const hEdge = (x, y) => x < gw && at(x, y - 1) !== at(x, y);
  const vEdge = (x, y) => y < gh && at(x - 1, y) !== at(x, y);
  const usedH = new Uint8Array(W * (gh + 1));
  const usedV = new Uint8Array(W * (gh + 1));
  const steps = (x, y) => {
    const out = [];
    if (hEdge(x, y)) out.push([1, 0]);
    if (x > 0 && hEdge(x - 1, y)) out.push([-1, 0]);
    if (vEdge(x, y)) out.push([0, 1]);
    if (y > 0 && vEdge(x, y - 1)) out.push([0, -1]);
    return out;
  };
  const isJunction = (x, y) => {
    const deg = steps(x, y).length;
    if (deg === 0) return false;
    if ((x === 0 || x === gw) && (y === 0 || y === gh)) return true;
    return deg !== 2;
  };
  const used = (x, y, dx, dy) => (dx ? usedH[y * W + Math.min(x, x + dx)] : usedV[Math.min(y, y + dy) * W + x]);
  const use = (x, y, dx, dy) => {
    if (dx) usedH[y * W + Math.min(x, x + dx)] = 1;
    else usedV[Math.min(y, y + dy) * W + x] = 1;
  };
  // the cell on the left of a step (y grows downwards): centre = corner + step/2 + (dy, -dx)/2
  const sides = (x, y, dx, dy) => {
    const lx = Math.floor(x + dx / 2 + dy / 2);
    const ly = Math.floor(y + dy / 2 - dx / 2);
    const rx = Math.floor(x + dx / 2 - dy / 2);
    const ry = Math.floor(y + dy / 2 + dx / 2);
    return [at(lx, ly), at(rx, ry)];
  };
  const chains = [];
  const walk = (x0, y0, dx0, dy0, stopAtStart) => {
    const pts = [[x0, y0]];
    const [left, right] = sides(x0, y0, dx0, dy0);
    let x = x0;
    let y = y0;
    let dx = dx0;
    let dy = dy0;
    for (;;) {
      use(x, y, dx, dy);
      x += dx;
      y += dy;
      pts.push([x, y]);
      if ((stopAtStart && x === x0 && y === y0) || (!stopAtStart && isJunction(x, y))) break;
      // a corner of degree 2: the one other step
      const next = steps(x, y).find(([sx, sy]) => !(sx === -dx && sy === -dy) && !used(x, y, sx, sy));
      if (!next) break;
      [dx, dy] = next;
    }
    chains.push({ pts, left, right, closed: stopAtStart });
  };
  for (let y = 0; y <= gh; y++) {
    for (let x = 0; x <= gw; x++) {
      if (!isJunction(x, y)) continue;
      for (const [dx, dy] of steps(x, y)) if (!used(x, y, dx, dy)) walk(x, y, dx, dy, false);
    }
  }
  // what is left are closed loops without a junction (a part inside one other part)
  for (let y = 0; y <= gh; y++) {
    for (let x = 0; x <= gw; x++) {
      for (const [dx, dy] of steps(x, y)) if (!used(x, y, dx, dy)) walk(x, y, dx, dy, true);
    }
  }
  return chains;
}

/** Douglas-Peucker on an open polyline (the ends stay). */
export function simplify(pts, eps) {
  if (pts.length < 3) return pts.slice();
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const [bx, by] = pts[b];
    const len = Math.hypot(bx - ax, by - ay);
    let worst = -1;
    let wd = 0;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      const d = len ? Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / len : Math.hypot(px - ax, py - ay);
      if (d > wd) {
        wd = d;
        worst = i;
      }
    }
    if (worst > 0 && wd > eps) {
      keep[worst] = 1;
      stack.push([a, worst], [worst, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Chaikin corner cutting; an open chain keeps its two ends (where it meets other chains). */
export function chaikin(pts, rounds, closed) {
  let p = pts;
  for (let r = 0; r < rounds; r++) {
    const out = [];
    const n = p.length;
    if (closed) {
      for (let i = 0; i < n; i++) {
        const [ax, ay] = p[i];
        const [bx, by] = p[(i + 1) % n];
        out.push([0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by], [0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by]);
      }
    } else {
      out.push(p[0]);
      for (let i = 0; i < n - 1; i++) {
        const [ax, ay] = p[i];
        const [bx, by] = p[i + 1];
        if (i > 0) out.push([0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by]);
        if (i < n - 2) out.push([0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by]);
      }
      out.push(p[n - 1]);
    }
    p = out;
  }
  return p;
}

/** Smooth one chain: simplify, round off; a border along the picture's edge stays straight. */
function smoothChain(ch) {
  const onEdge = ch.left < 0 || ch.right < 0;
  if (ch.closed) {
    const ring = ch.pts.slice(0, -1); // first = last
    // split the ring at its point furthest from the start, simplify both halves
    let far = 0;
    let fd = -1;
    for (let i = 0; i < ring.length; i++) {
      const d = Math.hypot(ring[i][0] - ring[0][0], ring[i][1] - ring[0][1]);
      if (d > fd) {
        fd = d;
        far = i;
      }
    }
    const a = simplify(ring.slice(0, far + 1), 0.9);
    const b = simplify([...ring.slice(far), ring[0]], 0.9);
    const s = [...a, ...b.slice(1, -1)];
    return s.length >= 3 ? chaikin(s, 3, true) : ring;
  }
  const s = simplify(ch.pts, onEdge ? 0.01 : 0.9);
  return onEdge ? s : chaikin(s, 3, false);
}

// ---------- the page ----------

const fmt = (v) => String(Math.round(v * 10) / 10);

/**
 * The regions as closed paths: for each region the chains it borders, turned so the region is on
 * their left, linked end to start into closed loops (holes wind the other way, so the default fill
 * rule leaves them open).
 */
function regionPaths(chains, count, s) {
  const per = Array.from({ length: count }, () => []);
  chains.forEach((ch, i) => {
    if (ch.left >= 0) per[ch.left].push({ i, rev: false });
    if (ch.right >= 0) per[ch.right].push({ i, rev: true });
  });
  const key = (p) => `${p[0]},${p[1]}`;
  return per.map((list, r) => {
    const segs = list.map(({ i, rev }) => {
      const pts = rev ? chains[i].smooth.slice().reverse() : chains[i].smooth;
      return { pts, closed: chains[i].closed };
    });
    const loops = [];
    const open = segs.filter((g) => !g.closed);
    for (const g of segs) if (g.closed) loops.push(g.pts);
    const byStart = new Map();
    for (const g of open) {
      const k = key(g.pts[0]);
      if (!byStart.has(k)) byStart.set(k, []);
      byStart.get(k).push(g);
    }
    const done = new Set();
    for (const g of open) {
      if (done.has(g)) continue;
      const loop = [];
      let cur = g;
      const startKey = key(g.pts[0]);
      for (let guard = 0; cur && !done.has(cur) && guard < open.length + 1; guard++) {
        done.add(cur);
        loop.push(...(loop.length ? cur.pts.slice(1) : cur.pts));
        const endKey = key(cur.pts[cur.pts.length - 1]);
        if (endKey === startKey) break;
        cur = (byStart.get(endKey) || []).find((x) => !done.has(x));
      }
      loops.push(loop);
    }
    const d = loops
      .filter((l) => l.length >= 3)
      .map((l) => `M${l.map(([x, y]) => `${fmt(x * s)} ${fmt(y * s)}`).join('L')}Z`)
      .join('');
    return { id: `r${r}`, d };
  });
}

/**
 * The whole pipeline for one detail level. `rgba`: the photo's pixels (w x h, at most MAX_SIDE on
 * the long side); this function only reads them. Returns the page (regions, viewBox, stroke, and
 * the chains for the tests) and wipes every grid it made on the way.
 */
export function photoToPage(rgba, w, h, level = MAX_DETAIL, { faces = true, guard = 0 } = {}) {
  const opt = DETAIL[Math.max(0, Math.min(MAX_DETAIL, level | 0))];
  const { gw, gh } = gridSize(w, h, opt.grid);
  const total = gw * gh;
  const { lab, skin } = toGrid(rgba, w, h, gw, gh);
  const { face, head, loose } = faces ? faceZones(skin, gw, gh) : { face: new Uint8Array(total), head: new Uint8Array(total), loose: new Uint8Array(total) };
  skin.fill(0);
  kuwahara(lab, gw, gh, 2);
  kuwahara(lab, gw, gh, 2);
  bilateral(lab, gw, gh, 9);
  bilateral(lab, gw, gh, 9);
  const edge = edgeMask(lab, gw, gh, opt.edgeHi);
  lab.fill(0); // the small blurred grid is a picture too: gone before the drawing is made
  // nothing of a face: no edge in a face or head zone, only the face zone's own outline
  for (let i = 0; i < total; i++) {
    if (face[i] || head[i]) edge[i] = 0;
    const x = i % gw;
    if (face[i] && ((x > 0 && face[i - 1] !== face[i]) || (x < gw - 1 && face[i + 1] !== face[i]) || (i >= gw && face[i - gw] !== face[i]) || (i + gw < total && face[i + gw] !== face[i]))) edge[i] = 1;
  }
  if (guard) loose.fill(1); // `guard`: the small-shape rule everywhere, not only on skin colour
  dropSmallIn(edge, loose, gw, gh, (guard || FACE.looseMax) * Math.max(gw, gh));
  dropShort(edge, gw, gh, opt.minLine * Math.max(gw, gh), opt.edgeMul);
  const { region, count } = regionsFromEdges(edge, face, gw, gh, opt);
  const lines = linesFromEdges(edge, region, gw, gh, opt.minLine * Math.max(gw, gh) * 0.5);
  edge.fill(0);
  face.fill(0);
  head.fill(0);
  loose.fill(0);
  return pageFromRegions(region, gw, gh, count, level, lines);
}

/** From a region grid to the page (step 5). Exported for the tests. */
export function pageFromRegions(region, gw, gh, count, level = MAX_DETAIL, lines = []) {
  const chains = traceChains(region, gw, gh);
  for (const ch of chains) ch.smooth = smoothChain(ch);
  const s = PAGE_LONG / Math.max(gw, gh);
  const W = gw * s;
  const H = gh * s;
  const regions = regionPaths(chains, count, s);
  const linePath = lines
    .map((l) => chaikin(simplify(l, 0.8), 2, false))
    .map((l) => `M${l.map(([x, y]) => `${fmt(x * s)} ${fmt(y * s)}`).join('L')}`)
    .join('');
  const area = new Float64Array(count);
  for (let i = 0; i < region.length; i++) area[region[i]] += 1;
  region.fill(0);
  return {
    kind: 'photo',
    level,
    regions,
    deco: '',
    lines: linePath,
    lineStroke: LINE_STROKE,
    viewBox: `${-PAD} ${-PAD} ${fmt(W + 2 * PAD)} ${fmt(H + 2 * PAD)}`,
    width: W,
    height: H,
    stroke: STROKE,
    grid: { gw, gh },
    // for the tests only: the share of the picture each region has, and the chains in page units
    areas: Array.from(area, (a) => a / (gw * gh)),
    chains: chains.map((ch) => ({ left: ch.left, right: ch.right, pts: (ch.closed ? [...ch.smooth, ch.smooth[0]] : ch.smooth).map(([x, y]) => [x * s, y * s]) })),
  };
}
