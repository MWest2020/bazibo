// Zoek de weg (find the way): the lab page of the design round of 23 Dec 2026 (docs/plans/designs-2026-12b.md).
// Acceptance copy only (tools/stage-accept.sh copies tools/lab/ there; never in web/, never in an app,
// tools/check-no-test-build.mjs stops a build with lab/). Nothing is sent or kept, no sound.
//
// A real maze from weg-gen.js (one way from start to goal, dead ends to try), drawn as wide paths. The child draws the
// way with a finger from the character: the line follows from cell to cell along open paths (follow()), a cell or two
// skipped by a quick swipe is filled in, a wall just stops the line where it is, and moving back over the line rubs it
// out. The character walks along the line behind the finger; at the goal the round is done.
import { BANDS, makeMaze, newTrace, follow, cellAt, fingerCell } from './weg-gen.js';

const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const U = 100; // one cell in SVG units
const INK = '#28245c';
const WORLDS = {
  tuin: { wall: '#8cc97a', edge: '#5e9e4e', path: '#f3e2b8', line: '#4f43c4', who: 'het lieveheersbeestje', goal: 'de bloem' },
  zee: { wall: '#3d8fb8', edge: '#2a6f93', path: '#cdeef6', line: '#f08a5e', who: 'het visje', goal: 'de schelp' },
  ruimte: { wall: '#2e2b63', edge: '#1d1a45', path: '#e9e6f6', line: '#ffc531', who: 'het raketje', goal: 'de planeet' },
};
let band = '3-5';
let world = 'tuin';
let maze = null;
let trace = null;
let svg = null;
let lineG = null;
let walkerG = null;
let walker = 0; // how far along the line the character is, in cells
let active = false;
let raf = 0;
let last = 0;
const TEST = new URLSearchParams(location.search).has('test'); // the browser check's hook (tools/lab-check.py), only with ?test
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const el = (name, attrs = {}, parent = null) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (parent) parent.appendChild(e);
  return e;
};
const centre = (c) => [(c % maze.cols) * U + U / 2, Math.floor(c / maze.cols) * U + U / 2];

// ---------- the drawings (our own simple shapes, an ink outline, dot eyes with a light) ----------
const eyes = (g, x, y, gap = 9) => {
  for (const dx of [-gap, gap]) {
    el('circle', { cx: x + dx, cy: y, r: 4.2, fill: INK }, g);
    el('circle', { cx: x + dx + 1.4, cy: y - 1.6, r: 1.5, fill: '#fff' }, g);
  }
};
function character(g) {
  const s = { stroke: INK, 'stroke-width': 3.5, 'stroke-linejoin': 'round' };
  if (world === 'tuin') {
    el('circle', { cx: 0, cy: 4, r: 27, fill: '#e5484d', ...s }, g);
    el('path', { d: 'M0 -22V31', stroke: INK, 'stroke-width': 3 }, g);
    for (const [x, y] of [[-12, -2], [12, -2], [-14, 16], [14, 16]]) el('circle', { cx: x, cy: y, r: 5, fill: INK }, g);
    el('path', { d: 'M-18 -16a18 14 0 0 1 36 0z', fill: INK, ...s }, g);
    eyes(g, 0, -24, 7);
  } else if (world === 'zee') {
    el('path', { d: 'M18 4l20 -16v32z', fill: '#f59a2e', ...s }, g);
    el('ellipse', { cx: -4, cy: 4, rx: 28, ry: 22, fill: '#ffb347', ...s }, g);
    el('path', { d: 'M-2 -16q8 -12 18 -4', fill: '#f59a2e', ...s }, g);
    el('circle', { cx: -14, cy: -2, r: 4.6, fill: INK }, g);
    el('circle', { cx: -12.6, cy: -3.8, r: 1.6, fill: '#fff' }, g);
    el('circle', { cx: -16, cy: 10, r: 4, fill: '#f7b3c2' }, g);
  } else {
    el('path', { d: 'M-14 22q-14 12 -6 22q8 -6 14 -10M14 22q14 12 6 22q-8 -6 -14 -10', fill: '#e85d75', ...s }, g);
    el('path', { d: 'M0 -36q22 20 18 58h-36q-4 -38 18 -58z', fill: '#fff', ...s }, g);
    el('circle', { cx: 0, cy: -2, r: 11, fill: '#8cc6e8', ...s }, g);
    el('path', { d: 'M-8 30q8 18 16 0z', fill: '#ffc531', ...s }, g);
  }
}
function goal(g) {
  const s = { stroke: INK, 'stroke-width': 3.5, 'stroke-linejoin': 'round' };
  el('circle', { cx: 0, cy: 0, r: 40, fill: '#fff3b0', opacity: 0.7 }, g);
  if (world === 'tuin') {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      el('circle', { cx: Math.cos(a) * 17, cy: Math.sin(a) * 17, r: 12, fill: '#f49ac1', ...s }, g);
    }
    el('circle', { cx: 0, cy: 0, r: 11, fill: '#ffd166', ...s }, g);
  } else if (world === 'zee') {
    el('path', { d: 'M-28 14q0 -36 28 -40q28 4 28 40q-28 10 -56 0z', fill: '#f7c6a3', ...s }, g);
    for (const x of [-14, 0, 14]) el('path', { d: `M${x} 18L${x * 0.25} -22`, stroke: '#c98b6b', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
  } else {
    el('circle', { cx: 0, cy: 0, r: 22, fill: '#a58cf0', ...s }, g);
    el('ellipse', { cx: 0, cy: 2, rx: 38, ry: 10, fill: 'none', stroke: INK, 'stroke-width': 3.5, transform: 'rotate(-16)' }, g);
    el('path', { d: 'M-10 -12q10 -6 18 0', fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.6 }, g);
  }
}
function decor(g) {
  // little things on the walls only: at the cell corners, always clear of every path
  for (let r = 1; r < maze.rows; r++) {
    for (let k = 1; k < maze.cols; k++) {
      if ((r * 7 + k * 3) % 3) continue;
      const x = k * U;
      const y = r * U;
      if (world === 'tuin') {
        for (let p = 0; p < 4; p++) el('circle', { cx: x + (p % 2 ? 5 : -5), cy: y + (p < 2 ? -5 : 5), r: 5, fill: (r + k) % 2 ? '#fff' : '#ffd166' }, g);
        el('circle', { cx: x, cy: y, r: 3.5, fill: '#e8a33a' }, g);
      } else if (world === 'zee') {
        el('path', { d: `M${x} ${y + 12}v-14m0 6l-8 -8m8 4l8 -8`, stroke: '#f08a8a', 'stroke-width': 4, 'stroke-linecap': 'round', fill: 'none' }, g);
      } else {
        el('path', { d: `M${x} ${y - 7}L${x + 2} ${y - 2}L${x + 7} ${y}L${x + 2} ${y + 2}L${x} ${y + 7}L${x - 2} ${y + 2}L${x - 7} ${y}L${x - 2} ${y - 2}Z`, fill: '#fff3b0' }, g);
      }
    }
  }
}

// ---------- the board ----------
function draw() {
  const box = $('board');
  const W = box.clientWidth - 20;
  const H = box.clientHeight - 8;
  const wide = W > H * 1.15;
  maze = makeMaze(band, Math.floor(Math.random() * 1e9), { wide });
  trace = newTrace(maze);
  walker = 0;
  const cell = Math.floor(Math.min(W / maze.cols, H / maze.rows));
  const w = WORLDS[world];
  box.textContent = '';
  svg = el('svg', { viewBox: `0 0 ${maze.cols * U} ${maze.rows * U}`, width: cell * maze.cols, height: cell * maze.rows, role: 'img', 'aria-label': `Doolhof van ${maze.cols} bij ${maze.rows}` }, box);
  el('rect', { x: 0, y: 0, width: maze.cols * U, height: maze.rows * U, rx: 30, fill: w.wall }, svg);
  decor(el('g', {}, svg));
  const pw = BANDS[band].path * U;
  const paths = el('g', { 'stroke-linecap': 'round', fill: 'none' }, svg);
  const seg = [];
  for (let c = 0; c < maze.cols * maze.rows; c++) {
    const [x, y] = centre(c);
    seg.push(`M${x} ${y}h0.01`);
    if (maze.open[c] & 2) seg.push(`M${x} ${y}h${U}`);
    if (maze.open[c] & 4) seg.push(`M${x} ${y}v${U}`);
  }
  el('path', { d: seg.join(''), stroke: w.edge, 'stroke-width': pw + 8 }, paths);
  el('path', { d: seg.join(''), stroke: w.path, 'stroke-width': pw }, paths);
  const [gx, gy] = centre(maze.goal);
  goal(el('g', { transform: `translate(${gx} ${gy})` }, svg));
  el('g', { class: 'hints' }, svg);
  lineG = el('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
  walkerG = el('g', {}, svg);
  character(el('g', { class: 'who' }, walkerG));
  $('done').hidden = true;
  $('info').textContent = `${band} · ${world} · ${maze.cols} x ${maze.rows} · de weg: ${maze.way.length} vakjes, ${maze.turns} bochten`;
  $('status').textContent = `Trek met je vinger een weg naar ${w.goal}.`;
  redraw();
  place();
  if (TEST) window.__lab = { maze, trace, U };
}

function redraw() {
  lineG.textContent = '';
  if (trace.path.length < 2) return;
  const d = trace.path.map((c, i) => `${i ? 'L' : 'M'}${centre(c).join(' ')}`).join('');
  const lw = BANDS[band].path * U * 0.36;
  el('path', { d, stroke: '#fff', 'stroke-width': lw + 10 }, lineG);
  el('path', { d, stroke: WORLDS[world].line, 'stroke-width': lw }, lineG);
}

function place() {
  const p = trace.path;
  const i = Math.min(Math.floor(walker), p.length - 1);
  const j = Math.min(i + 1, p.length - 1);
  const f = walker - i;
  const [x1, y1] = centre(p[i]);
  const [x2, y2] = centre(p[j]);
  const x = x1 + (x2 - x1) * f;
  const y = y1 + (y2 - y1) * f;
  const scale = Math.min(1, BANDS[band].path * 1.5);
  let turn = '';
  if (j !== i) {
    if (world === 'ruimte') turn = ` rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + 90})`;
    else if (x2 < x1) turn = ' scale(-1 1)';
  }
  walkerG.setAttribute('transform', `translate(${x} ${y}) scale(${scale})${turn}`);
}

function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); // a frame time can be a little before go()'s clock
  last = now;
  const target = trace.path.length - 1;
  if (reduced) walker = target;
  else if (walker < target) walker = Math.min(target, walker + dt * 7);
  else walker = Math.min(walker, target);
  place();
  if (trace.done && walker >= target) {
    raf = 0;
    setTimeout(() => {
      $('done').hidden = false;
      $('again').focus();
    }, 350);
    return;
  }
  raf = walker < target ? requestAnimationFrame(tick) : 0;
}
const go = () => {
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
};

function toCells(ev) {
  const r = svg.getBoundingClientRect();
  return [((ev.clientX - r.left) / r.width) * maze.cols, ((ev.clientY - r.top) / r.height) * maze.rows];
}
function move(ev) {
  const events = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev];
  for (const e of events.length ? events : [ev]) {
    const [x, y] = toCells(e);
    const res = follow(maze, trace, fingerCell(maze, trace, x, y));
    if (res === 'done') break;
  }
  redraw();
  go();
}

$('board').addEventListener('pointerdown', (ev) => {
  if (!svg || trace.done) return;
  const [x, y] = toCells(ev);
  const c = cellAt(maze, x, y);
  const tip = trace.path[trace.path.length - 1];
  const [tx, ty] = [(tip % maze.cols) + 0.5, Math.floor(tip / maze.cols) + 0.5];
  // a touch on the line, near its end, or on the path up to JUMP cells on from it (a tap draws there): go on
  const probe = { path: [...trace.path], done: false };
  const reach = ['grow', 'done'].includes(follow(maze, probe, c));
  if (!trace.path.includes(c) && !reach && Math.hypot(x - tx, y - ty) > 1.1) {
    const who = walkerG.querySelector('.who');
    who.classList.remove('nudge');
    void who.getBBox();
    who.classList.add('nudge');
    $('status').textContent = `Begin bij ${WORLDS[world].who}.`;
    return;
  }
  active = true;
  $('board').setPointerCapture(ev.pointerId);
  $('status').textContent = `Trek met je vinger een weg naar ${WORLDS[world].goal}.`;
  move(ev);
});
$('board').addEventListener('pointermove', (ev) => active && move(ev));
for (const t of ['pointerup', 'pointercancel']) $('board').addEventListener(t, () => (active = false));

function hint() {
  if (!maze || trace.done) return;
  const way = maze.way;
  const p = trace.path;
  let j = 0;
  while (j < p.length && p[j] === way[j]) j++;
  const show = [...p.slice(j).reverse(), ...way.slice(Math.max(0, j - 1), j + 3)];
  const g = svg.querySelector('.hints');
  g.textContent = '';
  show.forEach((c, k) => {
    const [x, y] = centre(c);
    const dot = el('circle', { cx: x, cy: y, r: 9, fill: '#fff', stroke: INK, 'stroke-width': 3, class: 'hintdot' }, g);
    dot.style.animationDelay = `${k * 0.12}s`;
  });
  $('status').textContent = j < p.length ? 'Ga eerst een stukje terug.' : 'Volg de stipjes.';
}

for (const b of document.querySelectorAll('#ages button')) {
  b.setAttribute('aria-pressed', String(b.dataset.band === band));
  b.addEventListener('click', () => {
    band = b.dataset.band;
    document.querySelectorAll('#ages button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    draw();
  });
}
for (const b of document.querySelectorAll('#worlds button')) {
  b.setAttribute('aria-pressed', String(b.dataset.world === world));
  b.addEventListener('click', () => {
    world = b.dataset.world;
    document.body.className = world;
    document.querySelectorAll('#worlds button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    draw();
  });
}
$('wis').addEventListener('click', () => {
  trace = newTrace(maze);
  walker = 0;
  redraw();
  place();
});
$('hint').addEventListener('click', hint);
$('next').addEventListener('click', draw);
$('again').addEventListener('click', draw);
addEventListener('resize', () => {
  if (!active && trace && trace.path.length < 2) draw();
});
draw();
