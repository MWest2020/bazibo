// Zandtest (Zandtafel): can a cheap tablet keep falling sand smooth? A speed spike for the design round of 22 Dec 2026
// (docs/plans/designs-2026-12.md, "Rusttafel with the Zandtafel first"). Acceptance copy only (tools/stage-accept.sh
// copies tools/lab/ there; never in web/, never in an app, tools/check-no-test-build.mjs stops a build with lab/).
// Nothing is sent or kept: the numbers are on screen only.
//
// The sand: a grid of 160 x 240 cells (240 x 160 on a wide screen), each empty or a grain of one of four colours with a
// shade of its own. Every frame, from the bottom row up, a grain falls into the empty cell under it, else slides to an
// empty cell down-left or down-right (the side chosen at random, the scan direction swapped every frame so piles stay
// even). A finger (any number of them, Pointer Events) pours grains of the chosen colour under it while it is down.
// Schudden lifts loose grains a little and nudges them sideways for a moment, so peaks slump and the sand lies flatter.
// The grid is drawn 1 cell = 1 pixel into the canvas (putImageData of only what moved since the last frame's rows), and
// CSS scales the canvas up with image-rendering: pixelated: the GPU does the enlarging.
const $ = (id) => document.getElementById(id);
const canvas = $('sand');
const ctx = canvas.getContext('2d', { alpha: false });
const tray = $('tray');

// four sand colours, four shades each (ABGR, little-endian ImageData), and the empty tray
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const abgr = ([r, g, b]) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
const shade = ([r, g, b], k) => [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const COLOURS = [
  { name: 'Zand', hex: '#e0bd7f' },
  { name: 'Roze', hex: '#e69aa3' },
  { name: 'Blauw', hex: '#86b2dc' },
  { name: 'Groen', hex: '#94c98f' },
];
const SHADES = [0.86, 0.94, 1, 1.06];
const PIX = new Uint32Array(1 + COLOURS.length * SHADES.length);
PIX[0] = abgr(rgb('#fbf4e6'));
COLOURS.forEach((c, k) => SHADES.forEach((s, j) => (PIX[1 + k * SHADES.length + j] = abgr(shade(rgb(c.hex), s)))));

const POUR = 7; // grains per finger per frame
const RADIUS = 4; // cells around the finger
const SHAKE_FRAMES = 18;

let cols = 0;
let rows = 0;
let grid = new Uint8Array(0); // 0 empty, else 1 + colour * 4 + shade
let image = null;
let pix = null; // Uint32 view of image.data
let colour = 0;
let frame = 0;
let shake = 0;
let grains = 0;
let dirtyLo = Infinity; // the rows changed this frame (drawn with one putImageData)
let dirtyHi = -1;
const fingers = new Map(); // pointerId -> { x, y } in cells

// a small fast random, the same every load (a lab page: no need for crypto)
let seed = 0x2f6b9e1d;
const rand = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function size() {
  const r = tray.getBoundingClientRect();
  const wide = r.width > r.height;
  const [c, w] = wide ? [240, 160] : [160, 240];
  if (c !== cols || w !== rows) {
    cols = c;
    rows = w;
    grid = new Uint8Array(cols * rows);
    canvas.width = cols;
    canvas.height = rows;
    image = ctx.createImageData(cols, rows);
    pix = new Uint32Array(image.data.buffer);
    pix.fill(PIX[0]);
    grains = 0;
    ctx.putImageData(image, 0, 0);
  }
  const scale = Math.min((r.width - 16) / cols, (r.height - 16) / rows);
  canvas.style.width = `${Math.floor(cols * scale)}px`;
  canvas.style.height = `${Math.floor(rows * scale)}px`;
}

const mark = (y) => {
  if (y < dirtyLo) dirtyLo = y;
  if (y > dirtyHi) dirtyHi = y;
};

function put(i, v) {
  grid[i] = v;
  pix[i] = PIX[v];
  mark((i / cols) | 0);
}

function pour() {
  for (const f of fingers.values()) {
    for (let k = 0; k < POUR; k++) {
      const x = Math.round(f.x + (rand() * 2 - 1) * RADIUS);
      const y = Math.round(f.y + (rand() * 2 - 1) * RADIUS);
      if (x < 0 || x >= cols || y < 0 || y >= rows) continue;
      const i = y * cols + x;
      if (grid[i]) continue;
      put(i, 1 + colour * SHADES.length + ((rand() * SHADES.length) | 0));
      grains++;
    }
  }
}

/** One step of the sand: bottom row up, each grain down, else down-left or down-right. Returns how many moved. */
function step() {
  let moved = 0;
  const flip = frame & 1;
  for (let y = rows - 2; y >= 0; y--) {
    const row = y * cols;
    for (let n = 0; n < cols; n++) {
      const x = flip ? n : cols - 1 - n;
      const i = row + x;
      const v = grid[i];
      if (!v) continue;
      const d = i + cols;
      let to = -1;
      if (!grid[d]) to = d;
      else {
        const s = rand() < 0.5 ? -1 : 1;
        if (x + s >= 0 && x + s < cols && !grid[d + s]) to = d + s;
        else if (x - s >= 0 && x - s < cols && !grid[d - s]) to = d - s;
      }
      if (to < 0) continue;
      grid[to] = v;
      pix[to] = PIX[v];
      grid[i] = 0;
      pix[i] = PIX[0];
      moved++;
      if (y < dirtyLo) dirtyLo = y;
      if (y + 1 > dirtyHi) dirtyHi = y + 1;
    }
  }
  return moved;
}

/** Schudden: loose grains hop up a little and sideways (a few at a time), then fall again. */
function jolt() {
  for (let i = cols; i < grid.length; i++) {
    const v = grid[i];
    if (!v || rand() > 0.22) continue;
    const x = i % cols;
    const up = 1 + ((rand() * 3) | 0);
    const side = rand() < 0.5 ? -1 : 1;
    const to = i - up * cols + side;
    if (to < 0 || x + side < 0 || x + side >= cols || grid[to]) continue;
    put(to, v);
    put(i, 0);
  }
}

// ---------- the frame loop and its numbers ----------

const times = []; // rAF timestamps, the last 2 seconds
const costs = []; // [timestamp, ms of work] per frame, the last 2 seconds
let moving = 1;
function tick(now) {
  const t0 = performance.now();
  frame++;
  if (fingers.size) pour();
  if (shake > 0) {
    jolt();
    shake--;
    if (!shake) canvas.classList.remove('shaking');
  }
  if (moving || fingers.size || shake || dirtyHi >= 0) moving = step();
  if (dirtyHi >= dirtyLo) ctx.putImageData(image, 0, 0, 0, dirtyLo, cols, dirtyHi - dirtyLo + 1);
  dirtyLo = Infinity;
  dirtyHi = -1;
  costs.push([now, performance.now() - t0]);
  while (costs.length && now - costs[0][0] > 2000) costs.shift();
  times.push(now);
  while (times.length && now - times[0] > 2000) times.shift();
  requestAnimationFrame(tick);
}

function stats() {
  const span = times.length > 1 ? times[times.length - 1] - times[0] : 0;
  const gaps = times.slice(1).map((t, k) => t - times[k]).sort((a, b) => a - b);
  const sorted = costs.map((c) => c[1]).sort((a, b) => a - b);
  const q = (a, p) => (a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : 0);
  return {
    fps: span ? ((times.length - 1) * 1000) / span : 0,
    gapP95: q(gaps, 0.95),
    costAvg: sorted.length ? sorted.reduce((a, b) => a + b, 0) / sorted.length : 0,
    costP95: q(sorted, 0.95),
    costMax: sorted.length ? sorted[sorted.length - 1] : 0,
    gapMax: gaps.length ? gaps[gaps.length - 1] : 0,
    grains,
    moving,
    cols,
    rows,
  };
}

setInterval(() => {
  const s = stats();
  $('fps').textContent = `Beelden per seconde: ${s.fps.toFixed(0)} (langste 5%: ${s.gapP95.toFixed(0)} ms)`;
  $('cost').textContent = `Rekenen + tekenen per beeld: ${s.costAvg.toFixed(1)} ms (langste 5%: ${s.costP95.toFixed(1)} ms)`;
  $('grains').textContent = `Korrels: ${s.grains} van ${s.cols * s.rows} · bewegend: ${s.moving}`;
}, 500);

// ---------- fingers and buttons ----------

function cellOf(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * cols, y: ((e.clientY - r.top) / r.height) * rows };
}
function down(e) {
  e.preventDefault();
  try { tray.setPointerCapture(e.pointerId); } catch { /* not every engine captures a touch */ }
  fingers.set(e.pointerId, cellOf(e));
}
function move(e) {
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, cellOf(e));
}
function up(e) {
  fingers.delete(e.pointerId);
}
tray.addEventListener('pointerdown', down);
tray.addEventListener('pointermove', move);
tray.addEventListener('pointerup', up);
tray.addEventListener('pointercancel', up);
tray.addEventListener('lostpointercapture', up);
document.addEventListener('contextmenu', (e) => e.preventDefault());

const box = $('colours');
COLOURS.forEach((c, k) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'colour';
  b.style.background = c.hex;
  b.setAttribute('aria-label', c.name);
  b.setAttribute('aria-pressed', String(k === colour));
  b.addEventListener('click', () => {
    colour = k;
    for (const x of box.children) x.setAttribute('aria-pressed', String(x === b));
  });
  box.appendChild(b);
});
$('shake').addEventListener('click', () => {
  shake = SHAKE_FRAMES;
  moving = 1;
  canvas.classList.remove('shaking');
  void canvas.offsetWidth; // the wiggle again on a second press
  canvas.classList.add('shaking');
});
$('clear').addEventListener('click', () => {
  grid.fill(0);
  pix.fill(PIX[0]);
  grains = 0;
  ctx.putImageData(image, 0, 0);
});

window.addEventListener('resize', size);
size();
$('env').textContent = `${cols}x${rows} cellen · ${innerWidth}x${innerHeight} · dpr ${devicePixelRatio} · maxTouchPoints ${navigator.maxTouchPoints}`;
requestAnimationFrame(tick);

// for the speed measurement (tools/lab-zand-fps.py): the numbers, and a fill without fingers
window.__zand = {
  stats,
  reset() {
    times.length = 0;
    costs.length = 0;
  },
  fill(part = 0.5, top = false) {
    // `part` of the tray full of sand in bands of the four colours: at the bottom as if poured, or (`top`) at the top,
    // so all of it falls at once (the worst case: every grain moving)
    const from = top ? 0 : Math.floor(rows * (1 - part));
    const to = top ? Math.floor(rows * part) : rows;
    for (let y = from; y < to; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (grid[i]) continue;
        put(i, 1 + (((x + y * 0.3) / 40) % COLOURS.length | 0) * SHADES.length + ((rand() * SHADES.length) | 0));
        grains++;
      }
    }
    moving = 1;
  },
};
