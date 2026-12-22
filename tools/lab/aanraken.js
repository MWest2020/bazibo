// Aanraaktest (Glijhockey): how many fingers does this screen follow at once, and do two players' fingers move
// together? Acceptance copy only (tools/stage-accept.sh copies tools/lab/ there; never in web/, never in an app).
// Pointer Events only, as the game would use them. Nothing is sent or kept: the numbers are on screen only.
const COLOURS = ['#2a8f88', '#d9663f', '#c8508a', '#b97f0a', '#3f86d0', '#4f43c4', '#7aa23a', '#e0a23a', '#5bb0c8', '#a0522d'];
const $ = (id) => document.getElementById(id);
const field = $('field');
const live = new Map(); // pointerId -> { el, half, moves, since }
let max = 0;
let cancels = 0;
let both = false;
let lastBoth = { top: 0, bottom: 0 };

// two players sit at the short sides: top and bottom on a portrait screen, left and right on a landscape one
const wide = () => innerWidth > innerHeight;
const half = (x, y) => (wide() ? (x < innerWidth / 2 ? 'top' : 'bottom') : y < innerHeight / 2 ? 'top' : 'bottom');

function show() {
  $('now').textContent = `Vingers nu: ${live.size}`;
  $('max').textContent = `Meeste tegelijk: ${max}`;
  $('both').textContent = `Beide helften tegelijk bewogen: ${both ? 'ja' : 'nee'}`;
  $('cancel').textContent = `Afgebroken door het systeem: ${cancels}`;
  const hits = new Set([...live.values()].map((p) => p.half));
  $('half-top').classList.toggle('hit', hits.has('top'));
  $('half-bottom').classList.toggle('hit', hits.has('bottom'));
}

function down(e) {
  e.preventDefault();
  try { field.setPointerCapture(e.pointerId); } catch { /* not every engine captures a touch */ }
  const el = document.createElement('div');
  el.className = 'dot';
  el.style.background = COLOURS[live.size % COLOURS.length];
  el.textContent = String(live.size + 1);
  document.body.appendChild(el);
  live.set(e.pointerId, { el, half: half(e.clientX, e.clientY), moves: 0, since: performance.now() });
  max = Math.max(max, live.size);
  move(e);
}

function move(e) {
  const p = live.get(e.pointerId);
  if (!p) return;
  // a fast finger: the coalesced events are the moves the screen sampled between two frames
  const n = typeof e.getCoalescedEvents === 'function' ? Math.max(1, e.getCoalescedEvents().length) : 1;
  p.moves += n;
  p.half = half(e.clientX, e.clientY);
  p.el.style.left = `${e.clientX}px`;
  p.el.style.top = `${e.clientY}px`;
  const now = performance.now();
  lastBoth[p.half] = now;
  if (lastBoth.top && lastBoth.bottom && Math.abs(lastBoth.top - lastBoth.bottom) < 100) both = true;
  show();
}

function up(e) {
  const p = live.get(e.pointerId);
  if (!p) return;
  if (e.type === 'pointercancel') cancels += 1;
  p.el.remove();
  live.delete(e.pointerId);
  show();
}

setInterval(() => {
  const now = performance.now();
  const rates = [...live.values()].map((p) => Math.round((p.moves * 1000) / Math.max(1, now - p.since)));
  $('rate').textContent = `Bewegingen per vinger per seconde: ${rates.length ? rates.join(' / ') : '-'}`;
}, 500);

field.addEventListener('pointerdown', down);
field.addEventListener('pointermove', move);
field.addEventListener('pointerup', up);
field.addEventListener('pointercancel', up);
field.addEventListener('lostpointercapture', up);
document.addEventListener('contextmenu', (e) => e.preventDefault());
$('reset').addEventListener('click', () => {
  for (const p of live.values()) p.el.remove();
  live.clear();
  max = 0; cancels = 0; both = false; lastBoth = { top: 0, bottom: 0 };
  show();
});
$('env').textContent = `maxTouchPoints: ${navigator.maxTouchPoints} · PointerEvent: ${'PointerEvent' in window ? 'ja' : 'nee'} · coalesced: ${
  typeof PointerEvent !== 'undefined' && 'getCoalescedEvents' in PointerEvent.prototype ? 'ja' : 'nee'} · ${innerWidth}x${innerHeight}`;
show();
