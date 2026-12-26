// Rusttafel › Zandtafel › Graven en bouwen: the tray seen from above (Mark's idea of 22 Dec 2026: "Zandtafel ook een top
// down variant? En kasteel met water of zo."; docs/plans/designs-2026-12.md). Pure: no DOM, no clock; tested in
// tests/rusttafel.test.js.
//
// A height field on a coarse grid (rusttafel.js TRAY_CELLS, about 24,000 cells). A finger digs a furrow: the sand under it is lowered and heaped
// on the furrow's edges. The rake presses four even grooves at once. A tap presses a sand shape: a tower, a sand pie, a shell
// or a starfish, on a heap of wet sand (wet sand holds a steeper slope, so it stands; dry sand slides flatter). The bucket pours water: a second, thin
// layer that runs downhill over the field and fills the low places, so a dug moat fills and a furrow becomes a stream;
// water soaks slowly into the sand it touches, darkening it. Weer rustig is a slow wave that smooths everything flat.
// Nothing to win, nothing to finish.
export const BASE = 1; // the height of flat sand
export const FLOOR = 0; // the bottom of the tray: digging stops here (the second colour shows from DEEP down)
export const DEEP = 0.55;
export const DRY_SLOPE = 0.22; // the steepest step between two cells dry sand holds
export const WET_SLOPE = 1.5; // wet sand holds much more: a tower stands
export const DIG_R = 2.6; // cells
export const SCOOP_R = 3.4; // cells: half the blade's width (rusttafel.js sets it from the screen)
export const SCOOP_DEPTH = 0.5; // one scoop: down past the furrow band into the darker deep sand at its middle
export const SCOOP_DAMP = 0.3; // the sand in a fresh hole and on its heap is a little damp: it holds its shape (not dark)
export const RAKE_TINES = 4;
export const RAKE_GAP = 4.2; // cells between two tines (rusttafel.js sets it from the screen: about 18 CSS px)
export const RAKE_DEPTH = 0.3; // a groove's middle, under flat sand: well past the furrow band (BAND_STEP)
export const RAKE_BITE = 0.35; // the most a tine lowers a cell in one call (a shape's heap is raked down, not cut at once)
export const RAKE_HOLD = 0.18; // raked sand is pressed: it holds a steeper step (as a little wetness does, too little to darken it)
export const TOOLS = Object.freeze(['graven', 'harken', 'water']);
/**
 * The sand shapes a tap presses (Mark, 25 Dec 2026: "enkel een torentje of andere figuurtjes en een schepje"): a tower,
 * a sand pie out of the bucket, a shell and a starfish, each a picture standing on the sand (shapes.js). The tower and
 * the sand pie stand on a heap of wet sand under their foot (`HEAP`: its height and its radius, a share of r); the
 * shell and the starfish just lie on the sand.
 */
export const SHAPES = Object.freeze(['toren', 'taart', 'schelp', 'zeester']);
const HEAP = Object.freeze({ toren: [1.6, 0.45], taart: [1.4, 0.5], schelp: [0, 0], zeester: [0, 0] }); // [height, share of r]
export const SHAPE_R = 9;
export const MAX_SHAPES = 12;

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
    dug: new Uint8Array(n), // 1: the spade's hole or heap: drawn shaded, as moulded sand (sand-draw.js drawTray)
    active: 1, // something still moving (sand sliding, water running): the loop keeps going
    smoothing: 0, // Weer rustig: steps left of the slow wave
    box: null, // [x0, y0, x1, y1]: where the next step looks (null: nothing moves)
    wetBox: false, // water somewhere in it
    dirty: true,
    shapes: [], // { x, y, r } in cells: drawn as crisp pictures over the sand (rusttafel.js), their sand in h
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
  if (t.shapes.length) knock(t, x, y);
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

/**
 * The spade (Mark, 25 Dec 2026: "Zandkasteel een schepje moet echt een schepje zijn. Nu is het meer een vinger."): one
 * scoop at (x, y) in cells, the blade pushed in along (dx, dy) (a tap: straight down the screen). It digs a hole the
 * blade's shape (a rounded oblong, steep walls, a little damp inside so it keeps its shape) and throws all the sand it
 * took a little way to the side, as lumps of a heap and a few crumbs (none made or lost). Scooped again at the same
 * place it goes deeper, down to the floor. `side` (1 or -1) is the side it throws to, across the blade (1: to the right
 * of a blade going up the screen); near the tray's edge it throws to the other side. Returns { taken, side, hx, hy }:
 * how much sand, the side and the middle of the heap (rusttafel.js turns the spade that way).
 */
export function scoop(t, x, y, dx = 0, dy = -1, r = SCOOP_R, side = 1, depth = SCOOP_DEPTH) {
  const { cols, rows, h, wet } = t;
  if (t.shapes.length) knock(t, x, y);
  if (Math.hypot(dx, dy) < 1e-6) {
    dx = 0; // no way known: the blade goes straight up the screen
    dy = -1;
  }
  const len = Math.hypot(dx, dy);
  const ax = dx / len; // along the blade
  const ay = dy / len;
  const a = r; // half its width, across
  const b = r * 0.82; // half its length, along
  let taken = 0;
  const R = r * 1.3 + 1;
  for (let gy = Math.max(0, Math.floor(y - R)); gy <= Math.min(rows - 1, Math.ceil(y + R)); gy++) {
    for (let gx = Math.max(0, Math.floor(x - R)); gx <= Math.min(cols - 1, Math.ceil(x + R)); gx++) {
      const ox = gx - x;
      const oy = gy - y;
      const u = (ox * ay - oy * ax) / a; // across
      const v = (ox * ax + oy * ay) / b; // along
      // a blade's hole: square at the handle's end, narrowing to a rounded point ahead (a shield, not an ellipse)
      const fw = v > 0 ? Math.max(0.3, 1 - 0.42 * v * v) : 1;
      const d = Math.cbrt(Math.abs(u / fw) ** 3 + Math.abs(v) ** 3);
      const i = gy * cols + gx;
      if (d < 1.25) t.dug[i] = 1;
      if (d >= 1) continue;
      const want = depth * (1 - d ** 4); // steep walls, a flat bottom
      const take = Math.min(want, Math.max(0, h[i] - FLOOR));
      h[i] -= take;
      taken += take;
      if (wet[i] < SCOOP_DAMP) wet[i] = SCOOP_DAMP;
    }
  }
  // where the sand goes: across the blade, a blade and a half away; the other side when that is off the tray
  const nx = -ay;
  const ny = ax;
  const reach = r * 1.75; // the heap right against the hole's edge
  const off = (s) => {
    const hx = x + nx * reach * s;
    const hy = y + ny * reach * s;
    return hx < r || hx > cols - 1 - r || hy < r || hy > rows - 1 - r;
  };
  if (off(side) && !off(-side)) side = -side;
  const hx = x + nx * reach * side;
  const hy = y + ny * reach * side;
  if (taken > 0) {
    // the heap: three lumps round its middle and a few crumbs further out, each spot's own small share; the lumps take
    // most. Their places follow the count of scoops (no clock, no random: the same in the tests)
    const n = (t.scoops = (t.scoops || 0) + 1);
    const j = ((n * 7) % 5) / 5 - 0.4; // each heap a little different
    const q = ((n * 3) % 4) / 4 - 0.375;
    const lumps = [[0.1, 0, 0.4], [0.55 + j * 0.3, -0.55 + q * 0.4, 0.22], [-0.2 + q * 0.3, 0.6 + j * 0.3, 0.2], [0.75, 0.2 + j * 0.5, 0.18]];
    let left = taken;
    lumps.forEach(([lx, ly, share], k) => {
      const v = k === lumps.length - 1 ? left : taken * share;
      left -= v;
      // across and along the throw, in units of the blade's half width
      const px = hx + (nx * side * lx + ax * ly) * r * 0.6;
      const py = hy + (ny * side * lx + ay * ly) * r * 0.6;
      mound(t, px, py, r * (k ? 0.5 : 0.7), v);
    });
    // drawn again: the hole and the heap (not the whole square round both)
    touchBox(t, x - R, y - R, x + R, y + R);
    const M = r * 1.8;
    touchBox(t, hx - M, hy - M, hx + M, hy + M);
  } else touchBox(t, x - R, y - R, x + R, y + R);
  t.active = 1;
  t.dirty = true;
  return { taken, side, hx, hy };
}

/** A round mound of `v` sand at (x, y), `r` cells round (a parabola, its sum exactly v), a little damp. */
function mound(t, x, y, r, v) {
  const { cols, rows, h, wet } = t;
  const cells = [];
  let sum = 0;
  const R = r * 1.7;
  for (let gy = Math.max(0, Math.floor(y - R)); gy <= Math.min(rows - 1, Math.ceil(y + R)); gy++) {
    for (let gx = Math.max(0, Math.floor(x - R)); gx <= Math.min(cols - 1, Math.ceil(x + R)); gx++) {
      const d = Math.hypot(gx - x, gy - y) / r;
      if (d < 1.7) t.dug[gy * cols + gx] = 1; // with room for the heap to slide a little
      if (d >= 1) continue;
      const g = 1 - d * d;
      cells.push([gy * cols + gx, g]);
      sum += g;
    }
  }
  if (!cells.length) {
    heap(t, x, y, v);
    return;
  }
  for (const [i, g] of cells) {
    h[i] += (v * g) / sum;
    if (wet[i] < SCOOP_DAMP) wet[i] = SCOOP_DAMP;
  }
}

/**
 * The rake at one point of a stroke: RAKE_TINES grooves side by side across the stroke's direction (dx, dy), `gap` cells
 * apart, each pressed to RAKE_DEPTH under flat sand at its middle (`tw` cells to its edge). Pressing never digs deeper than
 * that, so passing a point once or ten times, slowly or fast, leaves the same even grooves (v2 dug a little per call: a
 * normal stroke left nothing to see, Mark's "Zandharkje werkte niet goed", 24 Dec 2026). The sand a tine takes goes on
 * the two ridges beside it (none is made or lost), and raked sand is pressed a little (RAKE_HOLD), so its grooves stay.
 */
export function rake(t, x, y, dx, dy, gap = RAKE_GAP, tw = gap * 0.36) {
  const { cols, rows, h, wet } = t;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  let taken = 0;
  const reach = tw + 0.5;
  for (let k = 0; k < RAKE_TINES; k++) {
    const o = (k - (RAKE_TINES - 1) / 2) * gap;
    const cx = x + nx * o;
    const cy = y + ny * o;
    if (t.shapes.length) knock(t, cx, cy); // a tine through a shape's middle knocks it down, as digging does
    let got = 0;
    for (let gy = Math.max(0, Math.floor(cy - reach)); gy <= Math.min(rows - 1, Math.ceil(cy + reach)); gy++) {
      for (let gx = Math.max(0, Math.floor(cx - reach)); gx <= Math.min(cols - 1, Math.ceil(cx + reach)); gx++) {
        const d = Math.hypot(gx - cx, gy - cy);
        if (d >= tw) continue;
        const i = gy * cols + gx;
        const target = Math.max(FLOOR, BASE - RAKE_DEPTH * (1 - (d / tw) ** 2));
        // a heap is raked down a little each pass, not cut through at once
        const take = Math.min(RAKE_BITE, h[i] - target);
        if (take > 0) {
          h[i] -= take;
          got += take;
        }
        if (wet[i] < RAKE_HOLD) wet[i] = RAKE_HOLD;
        t.dug[i] = 0; // raked: the rake's own grooves (as Mark liked them, "Vegen is leuk"), not the spade's shaded sand
      }
    }
    if (got) {
      // half on each ridge: the points half a gap to either side, spread over their four cells
      for (const side of [-0.5, 0.5]) heap(t, cx + nx * gap * side, cy + ny * gap * side, got / 2);
      taken += got;
    }
  }
  const R = ((RAKE_TINES + 1) / 2) * gap + 1;
  touchBox(t, x - R, y - R, x + R, y + R);
  t.active = 1;
  t.dirty = true;
  return taken;
}

/** Put `v` of sand at (x, y) in cells, shared over its four cells (outside the tray: on the nearest one). */
function heap(t, x, y, v) {
  const { cols, rows, h, wet } = t;
  const fx = Math.max(0, Math.min(cols - 1.001, x));
  const fy = Math.max(0, Math.min(rows - 1.001, y));
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const ax = fx - ix;
  const ay = fy - iy;
  const i = iy * cols + ix;
  const share = [[i, (1 - ax) * (1 - ay)], [i + 1, ax * (1 - ay)], [i + cols, (1 - ax) * ay], [i + cols + 1, ax * ay]];
  for (const [j, g] of share) {
    h[j] += v * g;
    if (wet[j] < RAKE_HOLD) wet[j] = RAKE_HOLD;
    t.dug[j] = 0; // a ridge between the rake's grooves: the rake's look too
  }
}

/**
 * A sand shape (`kind`, one of SHAPES) pressed at (x, y), `r` its reach (a tap or a tine nearer than 0.6 r to (x, y)
 * knocks it down): its heap of wet sand, if it has one (water runs round it, wet sand holds its steep wall); the shape
 * itself is a picture drawn over it (`t.shapes`). A shape pressed on another
 * one takes its place; past MAX_SHAPES the oldest goes (its sand stays, a heap).
 */
export function shape(t, x, y, kind = 'toren', r = SHAPE_R) {
  if (!SHAPES.includes(kind)) kind = 'toren';
  const { cols, rows, h, wet } = t;
  const [up, share] = HEAP[kind];
  const hr = r * share;
  for (let gy = Math.max(0, Math.floor(y - hr - 1)); up > 0 && gy <= Math.min(rows - 1, Math.ceil(y + hr + 1)); gy++) {
    for (let gx = Math.max(0, Math.floor(x - hr - 1)); gx <= Math.min(cols - 1, Math.ceil(x + hr + 1)); gx++) {
      const d = Math.hypot(gx - x, gy - y);
      if (d > hr + 0.5) continue;
      const i = idx(t, gx, gy);
      if (h[i] < BASE + up) h[i] = BASE + up;
      wet[i] = 1;
    }
  }
  t.shapes = t.shapes.filter((c) => Math.hypot(c.x - x, c.y - y) > (c.r + r) * 0.6);
  t.shapes.push({ x, y, r, kind, id: (t.shapeId = (t.shapeId || 0) + 1) });
  while (t.shapes.length > MAX_SHAPES) t.shapes.shift();
  t.shapesChanged = true;
  touchBox(t, x - r - 1, y - r - 1, x + r + 1, y + r + 1);
}

/** Digging or raking through a shape's middle knocks it down: the picture goes, its sand dries a little and slumps. */
function knock(t, x, y) {
  const hit = t.shapes.find((c) => Math.hypot(c.x - x, c.y - y) < c.r * 0.6);
  if (!hit) return;
  t.shapes = t.shapes.filter((c) => c !== hit);
  t.shapesChanged = true;
  const { cols, rows, wet } = t;
  for (let gy = Math.max(0, Math.floor(hit.y - hit.r - 1)); gy <= Math.min(rows - 1, Math.ceil(hit.y + hit.r + 1)); gy++) {
    for (let gx = Math.max(0, Math.floor(hit.x - hit.r - 1)); gx <= Math.min(cols - 1, Math.ceil(hit.x + hit.r + 1)); gx++) wet[idx(t, gx, gy)] *= 0.25;
  }
  touchBox(t, hit.x - hit.r - 1, hit.y - hit.r - 1, hit.x + hit.r + 1, hit.y + hit.r + 1);
}

/**
 * The same tray in another size (the screen turned or resized): every cell takes the nearest old cell's sand, water,
 * wetness and spade marks, and the shapes keep their places (scaled), so nothing a child made is wiped.
 */
export function resizeTray(from, cols, rows) {
  const t = createTray(cols, rows);
  const sx = from.cols / cols;
  const sy = from.rows / rows;
  for (let y = 0; y < rows; y++) {
    const o = Math.min(from.rows - 1, Math.floor((y + 0.5) * sy)) * from.cols;
    for (let x = 0; x < cols; x++) {
      const j = o + Math.min(from.cols - 1, Math.floor((x + 0.5) * sx));
      const i = y * cols + x;
      t.h[i] = from.h[j];
      t.w[i] = from.w[j];
      t.wet[i] = from.wet[j];
      t.dug[i] = from.dug[j];
    }
  }
  const k = Math.sqrt(sx * sy);
  t.shapes = from.shapes.map((c) => ({ ...c, x: c.x / sx, y: c.y / sy, r: c.r / k }));
  t.shapeId = from.shapeId;
  t.scoops = from.scoops;
  t.wetBox = t.w.some((v) => v > 0);
  t.shapesChanged = true;
  touchBox(t, 0, 0, cols - 1, rows - 1);
  return t;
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

/** The water's looks (sand-draw.js draws one flat tone each): none, shallow, water, deep. */
export const SHALLOW = 0.05;
export const DEEP_WATER = 0.22;
export const waterClass = (v) => (v <= 0.004 ? 0 : v < SHALLOW ? 1 : v < DEEP_WATER ? 2 : 3);

export const BAND_STEP = 0.12; // sand-draw.js: a ridge above BASE + this, a furrow below BASE - this

/** The look of flat, dry sand without water (`t.look`). */
const FLAT_LOOK = 2 << 3;

export const WAVE = 8; // columns: the width of Weer rustig's wave

/**
 * Weer rustig: a slow wave that runs over the tray from left to right in `steps` steps and leaves it flat behind it
 * (water and shapes go with it). Only the wave's band changes in a step, so a step draws only that band.
 */
export function calm(t, steps = 90) {
  t.smoothing = steps;
  t.calmSteps = steps;
  t.active = 1;
}

/** Where the wave is (its front, in columns) at the current step. */
export const waveFront = (t) => (1 - t.smoothing / Math.max(1, t.calmSteps)) * (t.cols + WAVE);

/**
 * One step: steep slopes slide flatter (wet sand holds more), water runs downhill and soaks in, the smoothing wave.
 * Returns how much changed (0: the tray is still, the loop may sleep).
 */
export function step(t) {
  const { cols, rows, h, w, wet } = t;
  let change = 0;
  let water = 0;
  let left = 0;
  // only where something moves (`t.box`, the cells changed in the last step and round them; and Weer rustig's band)
  const full = t.smoothing > 0;
  let bx = t.box;
  if (full) {
    const f = waveFront(t);
    const band = [Math.max(0, Math.floor(f - WAVE) - 1), 0, Math.min(cols - 1, Math.ceil(f) + 1), rows - 1];
    bx = bx ? [Math.min(bx[0], band[0]), 0, Math.max(bx[2], band[2]), rows - 1] : band;
  }
  if (!bx) {
    t.active = 0;
    return 0;
  }
  const [x0, y0, x1, y1] = bx;
  let lx0 = x0;
  let lx1 = x1;
  let ly0 = y0;
  let ly1 = y1;
  let cx0 = cols;
  let cy0 = rows;
  let cx1 = -1;
  let cy1 = -1;
  // seen: part of the next step's work; shown: its look may have changed, its tiles are drawn again
  const seen = (x, y) => {
    if (x < cx0) cx0 = x;
    if (x > cx1) cx1 = x;
    if (y < cy0) cy0 = y;
    if (y > cy1) cy1 = y;
  };
  const shown = (x, y) => markTiles(t, x, y, x + 1, y + 1);
  // sand: between each cell and its right and lower neighbour, a step steeper than the sand holds slides down (not in
  // Weer rustig's wave, which smooths its band itself; behind it all is flat)
  const waveA = full ? Math.max(0, Math.floor(waveFront(t) - WAVE) - 1) : cols;
  const waveB = full ? Math.ceil(waveFront(t)) + 1 : -1;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (x >= waveA && x <= waveB) continue;
      const i = y * cols + x;
      let m = 0;
      if (x + 1 < cols) m += slide(h, wet, i, i + 1);
      if (y + 1 < rows) m += slide(h, wet, i, i + cols);
      if (m > 1e-5) {
        change += m;
        seen(x, y);
        seen(Math.min(cols - 1, x + 1), Math.min(rows - 1, y + 1));
        if (m > 0.003) shown(x, y);
      }
    }
  }
  // water: towards lower water surfaces (sand height + water), a share of the difference per step
  // (while Weer rustig's wave runs the water waits: the wave takes it away as it passes)
  if (t.wetBox && !full) {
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
          // (in the spade's sand, whose pixels cost more, only a bigger flow: a change of the water's tone is drawn anyway)
          if (m > (t.dug[i] ? 0.02 : 0.004)) shown(x, y);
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
    // Weer rustig: in the wave's band every cell goes towards flat sand, more the further behind the front it is; behind
    // the band all is flat; the shapes it passes are washed away
    const f = waveFront(t);
    const xa = Math.max(0, Math.floor(f - WAVE) - 1);
    const xb = Math.min(cols - 1, Math.ceil(f));
    for (let x = xa; x <= xb; x++) {
      const k = clamp01((f - x) / WAVE);
      if (k <= 0) continue;
      for (let y = 0; y < rows; y++) {
        const i = y * cols + x;
        const d = BASE - h[i];
        if (k >= 1) {
          change += Math.abs(d);
          h[i] = BASE;
          w[i] = 0;
          wet[i] = 0;
          t.dug[i] = 0;
        } else {
          h[i] += d * k * 0.35;
          t.dug[i] = 0; // the wave smooths it: plain sand from here (the quick way)
          w[i] *= 1 - k * 0.5;
          wet[i] *= 1 - k * 0.3;
          change += Math.abs(d * k * 0.35);
        }
      }
    }
    if (xb >= xa) {
      // part of this step's work; only the cells that look different are drawn again (the look pass below)
      seen(xa, 0);
      seen(xb, rows - 1);
      lx0 = Math.min(lx0, xa);
      lx1 = Math.max(lx1, xb);
      ly0 = 0;
      ly1 = rows - 1;
    }
    const n = t.shapes.length;
    t.shapes = t.shapes.filter((c) => c.x > f - WAVE / 2);
    if (t.shapes.length !== n) t.shapesChanged = true;
    t.smoothing--;
    if (!t.smoothing) {
      t.shapes = [];
      h.fill(BASE);
      t.dug.fill(0);
      w.fill(0);
      wet.fill(0);
      t.wetBox = false;
      lx0 = 0;
      ly0 = 0;
      lx1 = cols - 1;
      ly1 = rows - 1;
    }
  }
  // what each cell looks like (its water's tone, wet or dry, its sand's band): a cell that looks different is drawn again
  if (!t.look || t.look.length !== h.length) t.look = new Uint16Array(h.length).fill(FLAT_LOOK);
  const dug = t.dug;
  for (let y = ly0; y <= ly1; y++) {
    for (let x = lx0; x <= lx1; x++) {
      const i = y * cols + x;
      const v = h[i];
      // the spade's sand is shaded by its exact height: its look counts the height in steps of 0.05 as well (a finer change is less than a shade)
      const c = waterClass(w[i]) | (wet[i] > 0.5 ? 4 : 0) | ((v < DEEP ? 0 : v < BASE - BAND_STEP ? 1 : v > BASE + BAND_STEP ? 3 : 2) << 3) | (dug[i] ? 32 | (Math.min(1023, (v * 20) | 0) << 6) : 0);
      if (c !== t.look[i]) {
        t.look[i] = c;
        shown(x, y);
      }
    }
  }
  change += water;
  // the next step looks where this one changed something, and two cells round it
  t.box = cx1 >= 0 && (change > 1e-4 || left > 0) ? [Math.max(0, cx0 - 2), Math.max(0, cy0 - 2), Math.min(cols - 1, cx1 + 2), Math.min(rows - 1, cy1 + 2)] : null;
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

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const TILE = 8; // cells: the tray is drawn again tile by tile, only where something changed

/** The tiles to draw again round a region (cells), with room for the edge and the softening, which look at neighbours. */
export function markTiles(t, x0, y0, x1, y1) {
  const tc = Math.ceil(t.cols / TILE);
  const tr = Math.ceil(t.rows / TILE);
  if (!t.tiles || t.tiles.length !== tc * tr) {
    t.tiles = new Uint8Array(tc * tr);
    t.tileCols = tc;
  }
  const a = Math.max(0, Math.floor((x0 - 2) / TILE));
  const b = Math.min(tc - 1, Math.floor((x1 + 2) / TILE));
  const c = Math.max(0, Math.floor((y0 - 2) / TILE));
  const d = Math.min(tr - 1, Math.floor((y1 + 2) / TILE));
  for (let ty = c; ty <= d; ty++) for (let tx = a; tx <= b; tx++) t.tiles[ty * tc + tx] = 1;
  t.dirty = true;
}

/** The boxes (cells) of the tiles to draw again, and they are marked clean. */
export function takeTiles(t) {
  const out = [];
  if (!t.tiles) return out;
  const tc = t.tileCols;
  for (let k = 0; k < t.tiles.length; k++) {
    if (!t.tiles[k]) continue;
    t.tiles[k] = 0;
    const x = (k % tc) * TILE;
    const y = Math.floor(k / tc) * TILE;
    out.push([x, y, Math.min(t.cols - 1, x + TILE - 1), Math.min(t.rows - 1, y + TILE - 1)]);
  }
  t.dirty = false;
  return out;
}

/** The region to draw again (with room for the edge and the softening, which look at neighbours). */
function markDraw(t, x0, y0, x1, y1) {
  markTiles(t, x0, y0, x1, y1);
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
