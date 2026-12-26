// Rusttafel › Zandtafel › Strooien: the falling sand, seen from the side (the Zandtest's model, tools/lab/zand.js, made a
// pure module). Pure: no DOM, no clock, its own seeded random; tested in tests/rusttafel.test.js.
//
// A grid of cells, each empty (0), a grain of one palette entry (1-254) or a wall (WALL: the glass of a bottle, the
// space round it). Every step, from the bottom row up, a grain falls into the empty cell under it, else slides down-left
// or down-right (the side at random, the scan direction swapped every step so piles stay even). Fingers pour grains of
// the chosen colour; Schudden lifts loose grains a little and sideways for a few steps; the toverlepel (magic spoon)
// stirs the grains under it into one new colour, mixed as Verf mengen mixes paint (subtractive, its `mix`, never an RGB
// average); a bottle turns the tray into a bottle shape of glass that fills in layers through its neck; Weer rustig
// opens the bottom so the sand runs out slowly.
//
// The palette: entries 1-8 are the eight pots of Verf mengen (`SAND_COLOURS`), each with its own pattern so colour is
// never the only cue; entries from 9 are the mixes the spoon made (drops of the pots, their colour from `mix`), with a
// speckled pattern of their own. When the palette is full the spoon reuses the nearest mix it already has.
import { mix, deltaE, cleanDrops } from '../verf/mix.js';

export const WALL = 255;
export const MAX_ENTRIES = 254;
/** The eight sand colours: Verf mengen's pots, the first four free. Each has a pattern (dots, stripes, ...). */
export const SAND_COLOURS = Object.freeze(['geel', 'rood', 'blauw', 'wit', 'oranje', 'groen', 'paars', 'zwart']);
export const FREE_COLOURS = 4;
export const PATTERNS = Object.freeze(['plain', 'dots', 'hstripes', 'vstripes', 'diag', 'checks', 'rings', 'cross']);
export const MIX_PATTERN = 'speckle';
export const BOTTLES = Object.freeze(['hoog', 'rond', 'pot']);
export const POUR = 12; // grains per finger per step
export const RADIUS = 5; // cells round the finger
export const SHAKE_STEPS = 24; // the jolt spread over more steps than the Zandtest's 18, a smaller share each (its peak)
export const SHAKE_SHARE = 0.12;
export const SPOON_R = 7; // cells round the spoon
export const MAX_DROPS = 12;

/** A small seeded random (the same as the Zandtest's): deterministic in tests. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The size of the grid for a tray of w x h (CSS px): about `cells` cells, square ones. */
export function gridFor(w, h, cells = 38400) {
  const size = Math.sqrt(Math.max(1, w * h) / cells);
  return { cols: Math.max(24, Math.round(w / size)), rows: Math.max(24, Math.round(h / size)) };
}

/** A new empty tray. */
export function createSand(cols, rows, seed = 1) {
  const s = {
    cols,
    rows,
    grid: new Uint8Array(cols * rows),
    rand: rng(seed),
    frame: 0,
    shake: 0,
    drain: false,
    grains: 0,
    moving: 1,
    bottle: null, // { id, top, neckL, neckR }
    palette: [null], // entry -> { drops, hex, pot | null }
    dirtyLo: 0,
    dirtyHi: rows - 1,
  };
  for (const pot of SAND_COLOURS) s.palette.push({ drops: { [pot]: 1 }, hex: mix({ [pot]: 1 }).colour, pot });
  return s;
}

const mark = (s, y) => {
  if (y < s.dirtyLo) s.dirtyLo = y;
  if (y > s.dirtyHi) s.dirtyHi = y;
};
/** The rows that changed since the last `takeDirty` (inclusive), or null; and forget them. */
export function takeDirty(s) {
  if (s.dirtyHi < s.dirtyLo) return null;
  const out = [s.dirtyLo, s.dirtyHi];
  s.dirtyLo = Infinity;
  s.dirtyHi = -1;
  return out;
}
export const markAll = (s) => {
  s.dirtyLo = 0;
  s.dirtyHi = s.rows - 1;
};

/** Pour grains of palette entry `v` round cell (x, y). In a bottle the sand goes in through the neck. Returns how many. */
export function pour(s, x, y, v, n = POUR, radius = RADIUS) {
  let put = 0;
  let cx = x;
  let cy = y;
  if (s.bottle) {
    // a funnel: whatever the finger does, the sand runs into the neck, a little left or right with the finger
    const b = s.bottle;
    const span = Math.max(1, b.neckR - b.neckL - 1);
    const f = Math.min(1, Math.max(0, x / s.cols));
    cx = b.neckL + 1 + f * span;
    cy = Math.max(0, b.top - 3);
    radius = Math.min(radius, Math.max(1, span / 2));
  }
  for (let k = 0; k < n; k++) {
    let gx = Math.round(cx + (s.rand() * 2 - 1) * radius);
    if (s.bottle) gx = Math.max(s.bottle.neckL + 1, Math.min(s.bottle.neckR - 1, gx)); // never onto the glass beside the mouth
    const gy = Math.round(cy + (s.rand() * 2 - 1) * radius);
    if (gx < 0 || gx >= s.cols || gy < 0 || gy >= s.rows) continue;
    const i = gy * s.cols + gx;
    if (s.grid[i]) continue;
    s.grid[i] = v;
    s.grains++;
    put++;
    mark(s, gy);
  }
  if (put) s.moving = 1;
  return put;
}

/** One step: bottom row up, each grain down, else down-left or down-right. Returns how many moved. */
export function step(s) {
  const { cols, rows, grid, rand } = s;
  s.frame++;
  if (s.shake > 0) {
    jolt(s);
    s.shake--;
  }
  let moved = 0;
  if (s.drain) {
    // Weer rustig: the bottom row runs out, a few grains a step, so it empties slowly from below
    // a share of the grains a step, at least an eighth of a row: a heap of any size runs out in a few seconds, slowly
    const most = Math.max(Math.ceil(cols / 8), Math.ceil(s.grains / 180));
    const row = (rows - 1) * cols;
    let out = 0;
    for (let x = 0; x < cols && out < most; x++) {
      const i = row + ((x * 7 + s.frame * 13) % cols);
      const v = grid[i];
      if (v && v !== WALL) {
        grid[i] = 0;
        s.grains--;
        out++;
      }
    }
    // a bottle's bottom is glass: it empties from its lowest grains
    if (s.bottle) {
      for (let y = rows - 2; y >= 0 && out < most; y--) {
        for (let x = 0; x < cols && out < most; x++) {
          const i = y * cols + x;
          if (grid[i] && grid[i] !== WALL && grid[i + cols] === WALL) {
            grid[i] = 0;
            s.grains--;
            out++;
            mark(s, y);
          }
        }
        if (out) break;
      }
    }
    if (out) {
      moved += out;
      mark(s, rows - 1);
      mark(s, rows - 2);
    }
    if (!s.grains) s.drain = false;
  }
  const flip = s.frame & 1;
  for (let y = rows - 2; y >= 0; y--) {
    const row = y * cols;
    for (let n = 0; n < cols; n++) {
      const x = flip ? n : cols - 1 - n;
      const i = row + x;
      const v = grid[i];
      if (!v || v === WALL) continue;
      const d = i + cols;
      let to = -1;
      if (!grid[d]) to = d;
      else {
        const side = rand() < 0.5 ? -1 : 1;
        if (x + side >= 0 && x + side < cols && !grid[d + side]) to = d + side;
        else if (x - side >= 0 && x - side < cols && !grid[d - side]) to = d - side;
      }
      if (to < 0) continue;
      grid[to] = v;
      grid[i] = 0;
      moved++;
      if (y < s.dirtyLo) s.dirtyLo = y;
      if (y + 1 > s.dirtyHi) s.dirtyHi = y + 1;
    }
  }
  s.moving = moved;
  return moved;
}

/** Schudden: a jolt spread over SHAKE_STEPS steps. */
export function shake(s) {
  s.shake = SHAKE_STEPS;
  s.moving = 1;
}

/** One step of the jolt: a share of the loose grains hop up a little and sideways (into empty cells only). */
function jolt(s) {
  const { cols, grid, rand } = s;
  for (let i = cols; i < grid.length; i++) {
    const v = grid[i];
    if (!v || v === WALL || rand() > SHAKE_SHARE) continue;
    const x = i % cols;
    const up = 1 + ((rand() * 3) | 0);
    const side = rand() < 0.5 ? -1 : 1;
    const to = i - up * cols + side;
    if (to < 0 || x + side < 0 || x + side >= cols || grid[to]) continue;
    if (s.bottle && to < s.bottle.top * cols) continue; // never out of a bottle's mouth onto the glass
    grid[to] = v;
    grid[i] = 0;
    mark(s, (to / cols) | 0);
    mark(s, (i / cols) | 0);
  }
}

/** The drops of a palette entry scaled to `total` (whole drops, at least one for each pot in it). */
function dropsOf(entry) {
  return cleanDrops(entry.drops);
}

/**
 * The toverlepel: the grains within SPOON_R of (x, y) are stirred into one colour: the drops of every grain's colour,
 * weighted by how many grains have it, mixed as paint. Returns { entry, count } (entry 0: nothing to stir).
 */
export function stir(s, x, y, r = SPOON_R) {
  const { cols, rows, grid } = s;
  const count = new Map();
  const cells = [];
  const x0 = Math.max(0, Math.floor(x - r));
  const x1 = Math.min(cols - 1, Math.ceil(x + r));
  const y0 = Math.max(0, Math.floor(y - r));
  const y1 = Math.min(rows - 1, Math.ceil(y + r));
  for (let gy = y0; gy <= y1; gy++) {
    for (let gx = x0; gx <= x1; gx++) {
      if ((gx - x) ** 2 + (gy - y) ** 2 > r * r) continue;
      const i = gy * cols + gx;
      const v = grid[i];
      if (!v || v === WALL) continue;
      cells.push(i);
      count.set(v, (count.get(v) || 0) + 1);
    }
  }
  if (cells.length < 3 || count.size < 2) return { entry: count.size === 1 ? [...count.keys()][0] : 0, count: cells.length };
  const drops = mixDrops([...count].map(([v, n]) => [dropsOf(s.palette[v]), n]));
  const entry = entryFor(s, drops);
  for (const i of cells) grid[i] = entry;
  // stirring moves the grains a little: swap a few neighbours so the spot looks stirred, not stamped
  for (let k = 0; k < cells.length / 4; k++) {
    const a = cells[(s.rand() * cells.length) | 0];
    const b = cells[(s.rand() * cells.length) | 0];
    const t = grid[a];
    grid[a] = grid[b];
    grid[b] = t;
  }
  mark(s, y0);
  mark(s, y1);
  s.moving = 1;
  return { entry, count: cells.length };
}

/**
 * Drops of several colours, each with a weight (how many grains), as one recipe of at most MAX_DROPS whole drops:
 * every colour's drops as a share of its own total, weighted, then scaled so the biggest share is a whole number of
 * drops. The ratio is what counts (Verf's mix keeps only the ratio of the coloured pots).
 */
export function mixDrops(parts) {
  const sum = {};
  let weight = 0;
  for (const [drops, n] of parts) {
    const d = cleanDrops(drops);
    const tot = Object.values(d).reduce((a, b) => a + b, 0);
    if (!tot || !n) continue;
    weight += n;
    for (const [pot, k] of Object.entries(d)) sum[pot] = (sum[pot] || 0) + (k / tot) * n;
  }
  if (!weight) return {};
  const out = {};
  for (const [pot, v] of Object.entries(sum)) {
    const k = Math.round((v / weight) * MAX_DROPS);
    if (k > 0) out[pot] = k;
  }
  if (!Object.keys(out).length) {
    const [pot] = Object.entries(sum).sort((a, b) => b[1] - a[1])[0];
    out[pot] = 1;
  }
  return out;
}

const key = (drops) =>
  Object.entries(cleanDrops(drops))
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([p, n]) => `${p}${n}`)
    .join('.');

/** The palette entry of a recipe: an existing one with the same colour, a new one, or (full) the nearest. */
export function entryFor(s, drops) {
  const k = key(drops);
  if (!s.keys) s.keys = new Map(s.palette.map((e, v) => [e ? key(e.drops) : '', v]));
  if (s.keys.has(k) && s.keys.get(k) > 0) return s.keys.get(k);
  const hex = mix(drops).colour;
  let best = 0;
  let bestD = Infinity;
  for (let v = 1; v < s.palette.length; v++) {
    const e = s.palette[v];
    if (e.hex === hex) {
      s.keys.set(k, v);
      return v;
    }
    if (s.palette.length > MAX_ENTRIES) {
      const d = deltaE(e.hex, hex); // full: the nearest mix it has
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
  }
  if (s.palette.length <= MAX_ENTRIES) {
    s.palette.push({ drops: cleanDrops(drops), hex, pot: null });
    s.keys.set(k, s.palette.length - 1);
    return s.palette.length - 1;
  }
  return best;
}

/** Empty the tray at once (a new tray, a bottle put in or taken away). */
export function clear(s) {
  for (let i = 0; i < s.grid.length; i++) if (s.grid[i] !== WALL) s.grid[i] = 0;
  s.grains = 0;
  s.drain = false;
  s.shake = 0;
  markAll(s);
}

/** Weer rustig: the sand runs out slowly from the bottom. */
export function calm(s) {
  if (s.grains) s.drain = true;
  s.shake = 0;
  s.moving = 1;
}

/**
 * The half width (in cells) of a bottle's inside at row y, or -1 above its mouth. Shapes in shares of the tray:
 * hoog (a tall bottle with a long neck), rond (a round flask), pot (a wide jar).
 */
export function bottleHalf(id, cols, rows, y) {
  const v = y / rows;
  const W = cols;
  const H = rows;
  const m = Math.min(W, H * 0.62);
  if (id === 'hoog') {
    const top = 0.14;
    if (v < top) return -1;
    const neck = m * 0.09;
    const body = m * 0.34;
    if (v < 0.32) return neck;
    if (v < 0.44) {
      const f = (v - 0.32) / 0.12;
      return neck + (body - neck) * (0.5 - Math.cos(f * Math.PI) / 2);
    }
    if (v < 0.92) return body;
    const f = (v - 0.92) / 0.065;
    return v > 0.985 ? -2 : body * Math.sqrt(Math.max(0, 1 - f * f * 0.5));
  }
  if (id === 'rond') {
    const top = 0.14;
    if (v < top) return -1;
    const neck = m * 0.09;
    const r = Math.min(W * 0.4, H * 0.3);
    const cy = H * 0.985 - r;
    const dy = y - cy;
    const round = Math.abs(dy) <= r ? Math.sqrt(r * r - dy * dy) : -2;
    if (y > cy + r) return -2;
    return Math.max(neck, round);
  }
  // pot: a wide jar
  const top = 0.22;
  if (v < top) return -1;
  const mouth = m * 0.3;
  const body = m * 0.4;
  if (v < 0.27) return mouth;
  if (v < 0.33) return mouth + (body - mouth) * ((v - 0.27) / 0.06);
  if (v < 0.95) return body;
  return v > 0.985 ? -2 : body * 0.94;
}

/**
 * Put a bottle in the tray (or take it away with null): its glass and the space round it become walls. Nothing poured
 * is ever lost by it (Mark, 25 Dec 2026: "Sprinkle fles een optie maken, maar niet zo, want wist een bestaande
 * tekening"): the tray and each bottle keep their own sand, so the sand picture in the open tray waits, exactly as it
 * was, while a bottle stands there, and comes back when the bottle goes; a bottle filled before comes back filled.
 * Only Weer rustig empties (what runs out while it drains stays out). The palette is shared, so every kept grain keeps
 * its colour.
 */
export function setBottle(s, id) {
  const { cols, rows } = s;
  const now = s.bottle ? s.bottle.id : '';
  const next = id && BOTTLES.includes(id) ? id : '';
  if (!s.kept) s.kept = new Map();
  // keep what stands now (emptied if Weer rustig was draining it: that was asked for)
  if (s.drain) for (let i = 0; i < s.grid.length; i++) if (s.grid[i] !== WALL) s.grid[i] = 0;
  s.kept.set(now, { grid: s.grid, bottle: s.bottle, grains: s.drain ? 0 : s.grains });
  s.drain = false;
  s.shake = 0;
  const back = s.kept.get(next);
  if (back && next !== now) {
    s.grid = back.grid;
    s.bottle = back.bottle;
    s.grains = back.grains;
  } else if (next !== now) {
    s.grid = new Uint8Array(cols * rows);
    s.grains = 0;
    s.bottle = null;
    if (next) {
      const { grid } = s;
      const cx = (cols - 1) / 2;
      let top = rows;
      let neckL = 0;
      let neckR = cols - 1;
      for (let y = 0; y < rows; y++) {
        const half = bottleHalf(next, cols, rows, y);
        if (half === -1) continue; // open air above the mouth
        if (top === rows) {
          top = y;
          neckL = Math.floor(cx - half);
          neckR = Math.ceil(cx + half);
        }
        for (let x = 0; x < cols; x++) if (half < 0 || Math.abs(x - cx) > half) grid[y * cols + x] = WALL;
      }
      s.bottle = { id: next, top, neckL, neckR };
    }
  }
  markAll(s);
  s.moving = 1;
}

/**
 * The same sand in a tray of another size (the screen turned or resized): a new tray of cols x rows whose open tray and
 * every bottle hold the old ones' grains, each cell taking the grain nearest to it in the old grid (the picture scaled,
 * never wiped), the palette kept. Weer rustig's draining stops.
 */
export function resize(from, cols, rows, seed = 1) {
  const to = createSand(cols, rows, seed);
  to.palette = from.palette;
  to.keys = from.keys;
  const now = from.bottle ? from.bottle.id : '';
  const all = new Map(from.kept || []);
  all.set(now, { grid: from.grid, grains: from.drain ? 0 : from.grains });
  for (const [id, k] of all) {
    if (!k.grains) continue;
    setBottle(to, id || null);
    const src = k.grid;
    for (let y = 0; y < rows; y++) {
      const sy = Math.min(from.rows - 1, Math.floor(((y + 0.5) * from.rows) / rows)) * from.cols;
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (to.grid[i]) continue;
        const v = src[sy + Math.min(from.cols - 1, Math.floor(((x + 0.5) * from.cols) / cols))];
        if (v && v !== WALL) {
          to.grid[i] = v;
          to.grains++;
        }
      }
    }
  }
  setBottle(to, now || null);
  to.drain = false;
  markAll(to);
  to.moving = 1;
  return to;
}

/** How full the inside of a bottle (or the tray) is, 0-1. */
export function fullness(s) {
  let free = 0;
  let sand = 0;
  for (const v of s.grid) {
    if (v === WALL) continue;
    free++;
    if (v) sand++;
  }
  return free ? sand / free : 0;
}

/** Fill a share of the tray with sand in bands of the colours (the speed measurement and the tests). */
export function fill(s, part = 0.5, top = false) {
  const { cols, rows, grid } = s;
  const from = top ? 0 : Math.floor(rows * (1 - part));
  const to = top ? Math.floor(rows * part) : rows;
  for (let y = from; y < to; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (grid[i]) continue;
      grid[i] = 1 + ((((x + y * 0.3) / 40) % 4) | 0);
      s.grains++;
    }
  }
  markAll(s);
  s.moving = 1;
}

/** A palette entry's pattern: a pot's own, or the speckle of a mix (sand-draw.js markAt draws it). */
export const patternOf = (s, v) => (s.palette[v]?.pot ? PATTERNS[SAND_COLOURS.indexOf(s.palette[v].pot)] : MIX_PATTERN);
