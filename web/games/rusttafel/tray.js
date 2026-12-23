// Rusttafel › Zandtafel › Graven en bouwen: the tray seen from above (Mark's idea of 22 Dec 2026: "Zandtafel ook een top
// down variant? En kasteel met water of zo."; docs/plans/designs-2026-12.md). Pure: no DOM, no clock; tested in
// tests/rusttafel.test.js.
//
// A height field on a coarse grid (about 16,000 cells). A finger digs a furrow: the sand under it is lowered and heaped
// on the furrow's edges. The rake digs four small furrows at once. The castle mould presses a tower of wet sand (wet
// sand holds a steeper slope, so a castle stands; dry sand slides flatter). The bucket pours water: a second, thin
// layer that runs downhill over the field and fills the low places, so a dug moat fills and a furrow becomes a stream;
// water soaks slowly into the sand it touches, darkening it. Weer rustig is a slow wave that smooths everything flat.
// Nothing to win, nothing to finish.
export const BASE = 1; // the height of flat sand
export const FLOOR = 0; // the bottom of the tray: digging stops here (the second colour shows from DEEP down)
export const DEEP = 0.55;
export const DRY_SLOPE = 0.22; // the steepest step between two cells dry sand holds
export const WET_SLOPE = 1.5; // wet sand holds much more: a castle stands
export const DIG_R = 2.6; // cells
export const RAKE_TINES = 4;
export const TOOLS = Object.freeze(['graven', 'harken', 'kasteel', 'water']);
export const CASTLE_R = 9;

export function gridFor(w, h, cells = 16000) {
  const size = Math.sqrt(Math.max(1, w * h) / cells);
  return { cols: Math.max(24, Math.round(w / size)), rows: Math.max(24, Math.round(h / size)) };
}

export function createTray(cols, rows) {
  const n = cols * rows;
  const t = {
    cols,
    rows,
    h: new Float32Array(n).fill(BASE),
    w: new Float32Array(n), // water depth
    wet: new Float32Array(n), // 0 dry - 1 soaked
    active: 1, // something still moving (sand sliding, water running): the loop keeps going
    smoothing: 0, // Weer rustig: steps left of the slow wave
    box: null, // [x0, y0, x1, y1]: where the next step looks (null: nothing moves)
    wetBox: false, // water somewhere in it
    draw: [0, 0, cols - 1, rows - 1], // where to draw again
    dirty: true,
  };
  return t;
}

const idx = (t, x, y) => y * t.cols + x;

/**
 * Dig at (x, y) in cells: lower the field under a round brush and heap what was taken on a ring round it. Moving in
 * direction (dx, dy), the sand goes to the sides of the furrow (its banks), not ahead of the finger.
 */
export function dig(t, x, y, r = DIG_R, depth = 0.12, rim = 2, dx = 0, dy = 0) {
  const { cols, rows, h } = t;
  const R = r + rim;
  let taken = 0;
  const ring = [];
  for (let gy = Math.max(0, Math.floor(y - R)); gy <= Math.min(rows - 1, Math.ceil(y + R)); gy++) {
    for (let gx = Math.max(0, Math.floor(x - R)); gx <= Math.min(cols - 1, Math.ceil(x + R)); gx++) {
      const d = Math.hypot(gx - x, gy - y);
      const i = idx(t, gx, gy);
      if (d <= r) {
        const want = depth * (1 - (d / r) ** 2);
        const take = Math.min(want, Math.max(0, h[i] - FLOOR));
        h[i] -= take;
        taken += take;
      } else if (d <= R) ring.push(i);
    }
  }
  touchBox(t, x - R, y - R, x + R, y + R);
  if (ring.length && taken) {
    const len = Math.hypot(dx, dy);
    const weight = ring.map((i) => {
      if (!len) return 1;
      const ox = (i % cols) - x;
      const oy = Math.floor(i / cols) - y;
      const side = Math.abs(ox * dy - oy * dx) / (len * (Math.hypot(ox, oy) || 1));
      return side * side + 0.02;
    });
    const sum = weight.reduce((a, b) => a + b, 0);
    ring.forEach((i, k) => (h[i] += (taken * weight[k]) / sum));
  }
  t.active = 1;
  t.dirty = true;
  return taken;
}

/** The rake: RAKE_TINES small furrows across the direction of the stroke (dx, dy). */
export function rake(t, x, y, dx, dy) {
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  let taken = 0;
  for (let k = 0; k < RAKE_TINES; k++) {
    const o = (k - (RAKE_TINES - 1) / 2) * 4.2;
    taken += dig(t, x + nx * o, y + ny * o, 1.1, 0.05, 1.1, dx, dy); // a narrow ring: the ridges between the tines stay
  }
  return taken;
}

/** The castle mould: a round tower with battlements, of wet sand, pressed at (x, y). */
export function castle(t, x, y, r = CASTLE_R) {
  const { cols, rows, h, wet } = t;
  for (let gy = Math.max(0, Math.floor(y - r - 1)); gy <= Math.min(rows - 1, Math.ceil(y + r + 1)); gy++) {
    for (let gx = Math.max(0, Math.floor(x - r - 1)); gx <= Math.min(cols - 1, Math.ceil(x + r + 1)); gx++) {
      const d = Math.hypot(gx - x, gy - y);
      if (d > r + 0.5) continue;
      const i = idx(t, gx, gy);
      let top = BASE + 1.4;
      // battlements: on the rim, every other eighth a notch
      if (d > r - 1.6) {
        const a = Math.atan2(gy - y, gx - x);
        const notch = Math.floor(((a + Math.PI) / (2 * Math.PI)) * 12) % 2 === 0;
        top = notch ? BASE + 1.0 : BASE + 1.8;
      } else if (d < r * 0.35) top = BASE + 1.55; // a little top in the middle
      if (h[i] < top) h[i] = top;
      wet[i] = 1;
    }
  }
  touchBox(t, x - r - 1, y - r - 1, x + r + 1, y + r + 1);
}

/** The bucket: water poured at (x, y). */
export function pourWater(t, x, y, amount = 0.08, r = 2.2) {
  const { cols, rows, w } = t;
  for (let gy = Math.max(0, Math.floor(y - r)); gy <= Math.min(rows - 1, Math.ceil(y + r)); gy++) {
    for (let gx = Math.max(0, Math.floor(x - r)); gx <= Math.min(cols - 1, Math.ceil(x + r)); gx++) {
      const d = Math.hypot(gx - x, gy - y);
      if (d > r) continue;
      w[idx(t, gx, gy)] += amount * (1 - d / (r + 0.5));
    }
  }
  t.wetBox = true;
  touchBox(t, x - r, y - r, x + r, y + r);
}

/** Weer rustig: a slow wave that smooths everything flat (and takes the water with it). */
export function calm(t, steps = 90) {
  t.smoothing = steps;
  t.active = 1;
  markDraw(t, 0, 0, t.cols - 1, t.rows - 1);
}

/**
 * One step: steep slopes slide flatter (wet sand holds more), water runs downhill and soaks in, the smoothing wave.
 * Returns how much changed (0: the tray is still, the loop may sleep).
 */
export function step(t) {
  const { cols, rows, h, w, wet } = t;
  let change = 0;
  let water = 0;
  let left = 0;
  // only where something moves (`t.box`, the cells changed in the last step and round them; a full tray while smoothing)
  const full = t.smoothing > 0;
  const bx = full ? [0, 0, cols - 1, rows - 1] : t.box;
  if (!bx) {
    t.active = 0;
    return 0;
  }
  const [x0, y0, x1, y1] = bx;
  let cx0 = cols;
  let cy0 = rows;
  let cx1 = -1;
  let cy1 = -1;
  const seen = (x, y) => {
    if (x < cx0) cx0 = x;
    if (x > cx1) cx1 = x;
    if (y < cy0) cy0 = y;
    if (y > cy1) cy1 = y;
  };
  // sand: between each cell and its right and lower neighbour, a step steeper than the sand holds slides down
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * cols + x;
      let m = 0;
      if (x + 1 < cols) m += slide(h, wet, i, i + 1);
      if (y + 1 < rows) m += slide(h, wet, i, i + cols);
      if (m > 1e-5) {
        change += m;
        seen(x, y);
        seen(Math.min(cols - 1, x + 1), Math.min(rows - 1, y + 1));
      }
    }
  }
  // water: towards lower water surfaces (sand height + water), a share of the difference per step
  if (t.wetBox) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * cols + x;
        let m = 0;
        if (x + 1 < cols) m += flow(h, w, i, i + 1);
        if (y + 1 < rows) m += flow(h, w, i, i + cols);
        if (m > 1e-5) {
          water += m;
          seen(x, y);
          seen(Math.min(cols - 1, x + 1), Math.min(rows - 1, y + 1));
        }
      }
    }
    // water soaks into the sand under it and slowly goes
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * cols + x;
        if (w[i] > 0) {
          wet[i] = Math.min(1, wet[i] + w[i] * 0.6);
          w[i] = Math.max(0, w[i] - 0.00025);
          if (w[i] < 0.002) w[i] = 0;
          left += w[i];
          seen(x, y);
        }
      }
    }
    if (!left && !water) t.wetBox = false;
  }
  if (full) {
    // Weer rustig: every cell a little towards flat sand, the water a little less, until it is flat
    const k = 1 / Math.max(4, t.smoothing);
    for (let i = 0; i < h.length; i++) {
      const d = BASE - h[i];
      h[i] += d * k;
      w[i] *= 1 - k * 2;
      wet[i] *= 1 - k;
      change += Math.abs(d * k);
    }
    t.smoothing--;
    if (!t.smoothing) {
      h.fill(BASE);
      w.fill(0);
      wet.fill(0);
      t.wetBox = false;
    }
    cx0 = 0;
    cy0 = 0;
    cx1 = cols - 1;
    cy1 = rows - 1;
  }
  change += water;
  // the next step looks where this one changed something, and two cells round it
  t.box = cx1 >= 0 && (change > 1e-4 || left > 0) ? [Math.max(0, cx0 - 2), Math.max(0, cy0 - 2), Math.min(cols - 1, cx1 + 2), Math.min(rows - 1, cy1 + 2)] : null;
  if (cx1 >= 0) markDraw(t, cx0, cy0, cx1, cy1);
  t.active = t.box || t.smoothing > 0 ? 1 : 0;
  return change;
}

/** Make a region (cells) part of the next step's work, and of the next drawing. */
export function touchBox(t, x0, y0, x1, y1) {
  const b = [Math.max(0, Math.floor(x0) - 2), Math.max(0, Math.floor(y0) - 2), Math.min(t.cols - 1, Math.ceil(x1) + 2), Math.min(t.rows - 1, Math.ceil(y1) + 2)];
  t.box = t.box ? [Math.min(t.box[0], b[0]), Math.min(t.box[1], b[1]), Math.max(t.box[2], b[2]), Math.max(t.box[3], b[3])] : b;
  markDraw(t, b[0], b[1], b[2], b[3]);
  t.active = 1;
}

/** The region to draw again (with room for the light and the shadow, which look at neighbours). */
function markDraw(t, x0, y0, x1, y1) {
  const b = [Math.max(0, x0 - 3), Math.max(0, y0 - 3), Math.min(t.cols - 1, x1 + 3), Math.min(t.rows - 1, y1 + 3)];
  t.draw = t.draw ? [Math.min(t.draw[0], b[0]), Math.min(t.draw[1], b[1]), Math.max(t.draw[2], b[2]), Math.max(t.draw[3], b[3])] : b;
  t.dirty = true;
}

function slide(h, wet, a, b) {
  const d = h[a] - h[b];
  const hold = DRY_SLOPE + (WET_SLOPE - DRY_SLOPE) * Math.max(wet[a], wet[b]);
  if (d > hold) {
    const m = (d - hold) * 0.25;
    h[a] -= m;
    h[b] += m;
    return m;
  }
  if (-d > hold) {
    const m = (-d - hold) * 0.25;
    h[b] -= m;
    h[a] += m;
    return m;
  }
  return 0;
}

function flow(h, w, a, b) {
  if (!w[a] && !w[b]) return 0;
  const d = h[a] + w[a] - (h[b] + w[b]);
  if (d > 0) {
    const m = Math.min(w[a], d * 0.24);
    w[a] -= m;
    w[b] += m;
    return m;
  }
  if (d < 0) {
    const m = Math.min(w[b], -d * 0.24);
    w[b] -= m;
    w[a] += m;
    return m;
  }
  return 0;
}

/** The volume of sand above the floor and of the water (the tests: digging moves sand, it never makes or loses any). */
export function totals(t) {
  let sand = 0;
  let water = 0;
  for (let i = 0; i < t.h.length; i++) {
    sand += t.h[i];
    water += t.w[i];
  }
  return { sand, water };
}
