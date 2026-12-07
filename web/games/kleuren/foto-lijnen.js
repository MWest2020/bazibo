// Foto → kleurplaat, the pure part: pixels in, a colouring page out (no DOM, so it runs in node for
// the tests too). foto.js owns the camera and wipes the photo; this module never keeps anything.
//
// The pipeline (README "Foto → kleurplaat"), every step on purpose coarse, so nothing of a face
// survives (Mark, 4 Dec 2026: "zo cartoony dat een persoon niet te herkennen is"):
//   1. average the photo down to a tiny grid (48-80 cells on the long side): this is the strong blur;
//      a face of a fifth of the picture becomes ~12 cells wide, so an eye is one or two cells;
//   2. one more soft blur, then k-means in Lab colour to 3-5 colours;
//   3. a 5x5 majority filter (twice): lines thinner than 3 cells (eyebrows, lips, hair strands) go;
//   4. dissolve every part away from the picture's edge under `hole` into the parts around it, cell by
//      cell to the nearest (eyes, a mouth, glasses: whatever surrounds them, no bump left); then merge
//      every part under a minimum size, every bigger part that lies (almost) inside one other part
//      and is small next to it, and the smallest until at most `maxRegions` are left;
//   5. trace the borders between parts once (shared, so neighbours always meet and every part is
//      closed: a tap or a bucket can never leak), simplify them (Douglas-Peucker) and round them
//      off (Chaikin), and scale to a page of 1000 units on its long side with thick lines.
// The photo's colours are never used for the page: every part is white until the child colours it.
// The detail levels are a fixed table and the highest is still abstract: no setting brings a face back.

/** The photo is drawn at most this big (long side, px) before it is averaged down (foto.js). */
export const MAX_SIDE = 800;
/** The page: 1000 units on its long side, lines of 10 units (about 2 mm on A4). */
export const PAGE_LONG = 1000;
export const STROKE = 10;
const PAD = STROKE; // room for the frame's line inside the viewBox

/**
 * The detail levels, simplest first. grid: cells on the long side; k: colours; minArea: the
 * smallest part as a share of the picture; maxRegions: at most this many parts; hole: every part
 * away from the picture's edge smaller than this share is dissolved into the parts around it;
 * holeRel: a bigger part that lies (almost) inside one other part is merged into it when it is
 * smaller than this share of that part. MAX_DETAIL is the highest a child can choose.
 */
export const DETAIL = Object.freeze([
  Object.freeze({ grid: 48, k: 3, minArea: 0.06, maxRegions: 7, hole: 0.1, holeRel: 0.35 }),
  Object.freeze({ grid: 64, k: 4, minArea: 0.04, maxRegions: 10, hole: 0.07, holeRel: 0.3 }),
  Object.freeze({ grid: 80, k: 5, minArea: 0.025, maxRegions: 14, hole: 0.05, holeRel: 0.25 }),
]);
export const MAX_DETAIL = DETAIL.length - 1;
/** A bigger part counts as "inside" one neighbour when that neighbour has this share of its border. */
const INSIDE = 0.75;

// ---------- pixels to a small Lab grid ----------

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
 * Average RGBA pixels (w x h) into a gw x gh grid of Lab colours (3 floats a cell). Only this
 * small, blurred grid goes on; the caller wipes the pixels.
 */
export function toLabGrid(rgba, w, h, gw, gh) {
  const sum = new Float64Array(gw * gh * 3);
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
      n[c] += 1;
    }
  }
  const lab = new Float32Array(gw * gh * 3);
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
  }
  sum.fill(0);
  return lab;
}

/** A soft 3x3 blur (1 2 1) on the Lab grid, in place. */
function blur(lab, gw, gh) {
  const src = Float32Array.from(lab);
  const wt = [1, 2, 1];
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      let a = 0;
      let b = 0;
      let c = 0;
      let s = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = Math.min(gh - 1, Math.max(0, y + dy));
        for (let dx = -1; dx <= 1; dx++) {
          const xx = Math.min(gw - 1, Math.max(0, x + dx));
          const k = wt[dy + 1] * wt[dx + 1];
          const i = (yy * gw + xx) * 3;
          a += src[i] * k;
          b += src[i + 1] * k;
          c += src[i + 2] * k;
          s += k;
        }
      }
      const o = (y * gw + x) * 3;
      lab[o] = a / s;
      lab[o + 1] = b / s;
      lab[o + 2] = c / s;
    }
  }
  src.fill(0);
}

// ---------- colours, then parts ----------

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** k-means (k-means++ start, fixed seed: the same photo always gives the same page). */
function kmeans(lab, n, k) {
  const rand = rng(7);
  const cent = new Float32Array(k * 3);
  const d2 = new Float32Array(n).fill(Infinity);
  let pick = Math.floor(rand() * n);
  for (let c = 0; c < k; c++) {
    cent.set(lab.subarray(pick * 3, pick * 3 + 3), c * 3);
    let total = 0;
    for (let i = 0; i < n; i++) {
      const dl = lab[i * 3] - cent[c * 3];
      const da = lab[i * 3 + 1] - cent[c * 3 + 1];
      const db = lab[i * 3 + 2] - cent[c * 3 + 2];
      d2[i] = Math.min(d2[i], dl * dl + da * da + db * db);
      total += d2[i];
    }
    let r = rand() * total;
    pick = n - 1;
    for (let i = 0; i < n; i++) {
      r -= d2[i];
      if (r <= 0) {
        pick = i;
        break;
      }
    }
  }
  const label = new Int32Array(n);
  const acc = new Float64Array(k * 4);
  for (let it = 0; it < 12; it++) {
    acc.fill(0);
    let moved = 0;
    for (let i = 0; i < n; i++) {
      let best = 0;
      let bd = Infinity;
      for (let c = 0; c < k; c++) {
        const dl = lab[i * 3] - cent[c * 3];
        const da = lab[i * 3 + 1] - cent[c * 3 + 1];
        const db = lab[i * 3 + 2] - cent[c * 3 + 2];
        const d = dl * dl + da * da + db * db;
        if (d < bd) {
          bd = d;
          best = c;
        }
      }
      if (label[i] !== best) moved++;
      label[i] = best;
      acc[best * 4] += lab[i * 3];
      acc[best * 4 + 1] += lab[i * 3 + 1];
      acc[best * 4 + 2] += lab[i * 3 + 2];
      acc[best * 4 + 3] += 1;
    }
    for (let c = 0; c < k; c++) if (acc[c * 4 + 3]) for (let j = 0; j < 3; j++) cent[c * 3 + j] = acc[c * 4 + j] / acc[c * 4 + 3];
    if (!moved && it) break;
  }
  cent.fill(0);
  acc.fill(0);
  d2.fill(0);
  return label;
}

/** Majority filter with radius r (a (2r+1)^2 window), in place: thin lines and specks go. */
function majority(label, gw, gh, k, r) {
  const src = Int32Array.from(label);
  const count = new Int32Array(k);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      count.fill(0);
      for (let dy = -r; dy <= r; dy++) {
        const yy = Math.min(gh - 1, Math.max(0, y + dy));
        for (let dx = -r; dx <= r; dx++) count[src[yy * gw + Math.min(gw - 1, Math.max(0, x + dx))]]++;
      }
      let best = src[y * gw + x];
      for (let c = 0; c < k; c++) if (count[c] > count[best]) best = c;
      label[y * gw + x] = best;
    }
  }
  src.fill(0);
}

/** 4-connected parts of equal colour: part id per cell, and the number of parts. */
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
      const nb = [x > 0 ? i - 1 : -1, x < gw - 1 ? i + 1 : -1, y > 0 ? i - gw : -1, y < gh - 1 ? i + gw : -1];
      for (const j of nb) {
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
 * Dissolve every part away from the picture's edge that is smaller than `maxShare` of the picture
 * (eyes, a mouth, glasses, a highlight): its cells take the colour of the parts around them, each
 * cell the nearest (a flood from all sides at once), so a feature between a lit and a shaded half of
 * a face leaves no bump, and two parts of one colour that it kept apart become one. `label`: the
 * colour per cell (changed in place); `comp`: the parts. Returns how many parts were dissolved.
 */
export function dissolveInterior(label, comp, n, gw, gh, maxShare) {
  const total = gw * gh;
  const area = new Int32Array(n);
  const edge = new Uint8Array(n);
  for (let i = 0; i < total; i++) {
    area[comp[i]]++;
    const x = i % gw;
    const y = (i - x) / gw;
    if (x === 0 || y === 0 || x === gw - 1 || y === gh - 1) edge[comp[i]] = 1;
  }
  let gone = 0;
  for (let c = 0; c < n; c++) if (!edge[c] && area[c] < maxShare * total) gone++;
  if (!gone) return 0;
  const open = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  for (let i = 0; i < total; i++) {
    if (!edge[comp[i]] && area[comp[i]] < maxShare * total) open[i] = 1;
    else queue[tail++] = i;
  }
  while (head < tail) {
    const i = queue[head++];
    const x = i % gw;
    const y = (i - x) / gw;
    for (const j of [x > 0 ? i - 1 : -1, x < gw - 1 ? i + 1 : -1, y > 0 ? i - gw : -1, y < gh - 1 ? i + gw : -1]) {
      if (j >= 0 && open[j]) {
        open[j] = 0;
        label[j] = label[i];
        queue[tail++] = j;
      }
    }
  }
  queue.fill(0);
  area.fill(0);
  edge.fill(0);
  return gone;
}

/**
 * Merge parts (step 4) until every one is big enough, none lies small inside another, and at most
 * maxRegions are left. Returns a compact region id per cell (0..count-1) and the count.
 */
export function mergeParts(comp, n, gw, gh, opt) {
  const total = gw * gh;
  const parent = Int32Array.from({ length: n }, (_, i) => i);
  const find = (a) => {
    while (parent[a] !== a) a = parent[a] = parent[parent[a]];
    return a;
  };
  const area = new Float64Array(n);
  const edge = new Float64Array(n); // border length on the picture's edge
  const borders = Array.from({ length: n }, () => new Map()); // neighbour -> shared border length
  for (let i = 0; i < total; i++) {
    const a = comp[i];
    area[a] += 1;
    const x = i % gw;
    const y = (i - x) / gw;
    if (x === 0 || x === gw - 1) edge[a] += 1;
    if (y === 0 || y === gh - 1) edge[a] += 1;
    for (const j of [x < gw - 1 ? i + 1 : -1, y < gh - 1 ? i + gw : -1]) {
      if (j < 0) continue;
      const b = comp[j];
      if (a === b) continue;
      borders[a].set(b, (borders[a].get(b) || 0) + 1);
      borders[b].set(a, (borders[b].get(a) || 0) + 1);
    }
  }
  const alive = new Set(Array.from({ length: n }, (_, i) => i));
  const merge = (a, into) => {
    parent[a] = into;
    area[into] += area[a];
    edge[into] += edge[a];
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
  /** The neighbour with the longest shared border, and that share of the part's whole border. */
  const main = (a) => {
    let best = -1;
    let bl = -1;
    let all = edge[a];
    for (const [b, len] of borders[a]) {
      all += len;
      if (len > bl || (len === bl && b < best)) {
        bl = len;
        best = b;
      }
    }
    return { best, share: all ? bl / all : 0 };
  };
  for (;;) {
    if (alive.size <= 1) break;
    let pick = -1;
    for (const a of alive) {
      const small = area[a] < opt.minArea * total;
      let inside = false;
      if (!small && edge[a] === 0) {
        // a part away from the picture's edge (an eye, a mouth, glasses) goes when it is under `hole`,
        // whatever lies around it (one face, or a lit and a shaded half, or skin and hair); a bigger
        // one only when it lies (almost) inside one part and is small next to it
        const { best, share } = main(a);
        inside = best >= 0 && (area[a] < opt.hole * total || (share >= INSIDE && area[a] < opt.holeRel * area[best]));
      }
      if ((small || inside) && (pick < 0 || area[a] < area[pick])) pick = a;
    }
    if (pick < 0 && alive.size > opt.maxRegions) for (const a of alive) if (pick < 0 || area[a] < area[pick]) pick = a;
    if (pick < 0) break;
    const { best } = main(pick);
    if (best < 0) break;
    merge(pick, best);
  }
  const ids = new Map();
  for (const a of alive) ids.set(a, ids.size);
  const region = new Int32Array(total);
  for (let i = 0; i < total; i++) region[i] = ids.get(find(comp[i]));
  return { region, count: ids.size };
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
export function photoToPage(rgba, w, h, level = MAX_DETAIL) {
  const opt = DETAIL[Math.max(0, Math.min(MAX_DETAIL, level | 0))];
  const { gw, gh } = gridSize(w, h, opt.grid);
  const lab = toLabGrid(rgba, w, h, gw, gh);
  blur(lab, gw, gh);
  const label = kmeans(lab, gw * gh, opt.k);
  lab.fill(0); // the small blurred grid is a picture too: gone before the drawing is made
  majority(label, gw, gh, opt.k, 2);
  majority(label, gw, gh, opt.k, 2);
  const first = components(label, gw, gh);
  dissolveInterior(label, first.comp, first.n, gw, gh, opt.hole);
  first.comp.fill(0);
  const { comp, n } = components(label, gw, gh);
  label.fill(0);
  const { region, count } = mergeParts(comp, n, gw, gh, opt);
  comp.fill(0);
  return pageFromRegions(region, gw, gh, count, level);
}

/** From a region grid to the page (step 5). Exported for the tests. */
export function pageFromRegions(region, gw, gh, count, level = MAX_DETAIL) {
  const chains = traceChains(region, gw, gh);
  for (const ch of chains) ch.smooth = smoothChain(ch);
  const s = PAGE_LONG / Math.max(gw, gh);
  const W = gw * s;
  const H = gh * s;
  const regions = regionPaths(chains, count, s);
  const area = new Float64Array(count);
  for (let i = 0; i < region.length; i++) area[region[i]] += 1;
  region.fill(0);
  return {
    kind: 'photo',
    level,
    regions,
    deco: '',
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
