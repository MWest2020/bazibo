// Zoek de verschillen (spot the differences): the lab page of the design round of 23 Dec 2026
// (docs/plans/designs-2026-12b.md). Acceptance copy only (tools/stage-accept.sh copies tools/lab/ there; never in web/,
// never in an app, tools/check-no-test-build.mjs stops a build with lab/). Nothing is sent or kept.
//
// Two pictures from Verhalen's own scenes (web/games/verhalen/scenes.js, drawn by its art.js), made different by the
// generator (verschillen-gen.js). A tap on either picture finds the difference under it (both pictures get a ring); a
// tap on nothing leaves a small grey dotted ring that fades, nothing more. Hint shows the area of one difference;
// Zwart-wit shows both pictures without colour (every difference must still be findable); Laat zien marks them all.
import { sceneDataSvg } from '../games/verhalen/art.js';
import { SCENES, FLOORS } from '../games/verhalen/scenes.js';
import { BANDS, puzzleFrom, hitAt } from './verschillen-gen.js';
import { measurer } from './verschillen-dom.js';

const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const KIND_NL = { weg: 'weg', erbij: 'erbij', anders: 'anders', verplaatst: 'verplaatst', grootte: 'groter of kleiner', licht: 'donkerder', gespiegeld: 'gespiegeld' };
const measure = measurer(sceneDataSvg);
let band = '6-7';
let puzzle = null;
let found = new Set();
let hints = 0;
let misses = 0; // in a row: after MISS_OFFER the hint lamp glows (an offer, it does nothing by itself)
const MISS_OFFER = 5;
const TEST = new URLSearchParams(location.search).has('test'); // the browser check's hook (tools/lab-check.py), only with ?test

const svgEl = (name, attrs) => {
  const el = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
};
const overlayOf = (pic) => pic.querySelector('svg.vd-over');
const ellipseFor = (b, grow = 10) => ({ cx: b.x + b.w / 2, cy: b.y + b.h / 2, rx: b.w / 2 + grow, ry: b.h / 2 + grow });

function newPuzzle() {
  const seed = Math.floor(Math.random() * 1e9);
  puzzle = puzzleFrom(SCENES, (bg) => FLOORS[bg], measure, band, seed);
  found = new Set();
  hints = 0;
  misses = 0;
  $('hint').classList.remove('offer');
  for (const [side, pic] of [['a', $('pic-a')], ['b', $('pic-b')]]) {
    pic.innerHTML = sceneDataSvg(puzzle[side]);
    pic.querySelector('svg').setAttribute('preserveAspectRatio', 'xMidYMid meet');
    const over = svgEl('svg', { class: 'vd-over', viewBox: '0 0 400 300', 'aria-hidden': 'true' });
    pic.appendChild(over);
  }
  $('done').hidden = true;
  $('info').textContent = `plaatje ${puzzle.id} · ${band} · ${puzzle.diffs.map((d) => KIND_NL[d.kind]).join(', ')}`;
  if (TEST) window.__lab = { puzzle };
  update(band === '3-5' ? 'Tik op wat anders is. Er zijn 3 verschillen.' : `Tik op wat anders is. Er zijn ${puzzle.diffs.length} verschillen.`);
}

function update(text) {
  const n = puzzle.diffs.length;
  const dots = $('dots');
  dots.textContent = '';
  for (let i = 0; i < n; i++) {
    const s = svgEl('svg', { viewBox: '0 0 34 34' });
    const on = i < found.size;
    s.appendChild(svgEl('circle', { cx: 17, cy: 17, r: 14, fill: on ? '#4f43c4' : '#fff', stroke: on ? '#4f43c4' : '#c8c2f0', 'stroke-width': 3 }));
    if (on) s.appendChild(svgEl('path', { d: 'M10 17.5l5 5 9-10', fill: 'none', stroke: '#fff', 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    dots.appendChild(s);
  }
  $('status').textContent = text || (found.size === n ? 'Alles gevonden!' : `${found.size} van ${n} gevonden. Nog ${n - found.size} te vinden.`);
}

function ring(i) {
  const d = puzzle.diffs[i];
  for (const pic of [$('pic-a'), $('pic-b')]) {
    const over = overlayOf(pic);
    over.querySelectorAll(`[data-glow="${i}"]`).forEach((g) => g.remove());
    for (const b of d.boxes) {
      const e = ellipseFor(b, band === '3-5' ? 14 : 9);
      over.appendChild(svgEl('ellipse', { ...e, class: 'ring-halo' }));
      over.appendChild(svgEl('ellipse', { ...e, class: 'ring' }));
      const tx = Math.min(388, e.cx + e.rx * 0.72);
      const ty = Math.max(12, e.cy - e.ry * 0.72);
      over.appendChild(svgEl('circle', { cx: tx, cy: ty, r: 11, class: 'tick' }));
      over.appendChild(svgEl('path', { d: `M${tx - 5} ${ty}l3.5 3.5 6.5 -7`, class: 'tick-mark' }));
    }
  }
}

function miss(x, y, pic) {
  const over = overlayOf(pic);
  const c = svgEl('circle', { cx: x, cy: y, r: 16, class: 'miss' });
  over.appendChild(c);
  setTimeout(() => c.remove(), 2600);
}

function tap(pic, ev) {
  if (!puzzle || found.size === puzzle.diffs.length) return;
  const r = pic.getBoundingClientRect();
  const x = ((ev.clientX - r.left) / r.width) * 400;
  const y = ((ev.clientY - r.top) / r.height) * 300;
  const i = hitAt(puzzle, x, y, found);
  if (i < 0) {
    miss(x, y, pic);
    if (++misses >= MISS_OFFER) $('hint').classList.add('offer');
    return;
  }
  misses = 0;
  $('hint').classList.remove('offer');
  found.add(i);
  ring(i);
  if (found.size === puzzle.diffs.length) {
    update();
    const stars = band === '3-5' ? 3 : Math.max(1, 3 - hints);
    $('done-text').textContent = `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} · ${hints === 0 ? 'zonder hint' : `${hints} hint${hints > 1 ? 's' : ''}`}`;
    setTimeout(() => {
      $('done').hidden = false;
      $('again').focus();
    }, 700);
  } else update();
}

function hint() {
  if (!puzzle) return;
  const left = puzzle.diffs.map((d, i) => i).filter((i) => !found.has(i));
  if (!left.length) return;
  const i = left[0];
  hints++;
  misses = 0;
  $('hint').classList.remove('offer');
  const d = puzzle.diffs[i];
  for (const pic of [$('pic-a'), $('pic-b')]) {
    const over = overlayOf(pic);
    over.querySelectorAll(`[data-glow="${i}"]`).forEach((g) => g.remove());
    const e = ellipseFor(d.boxes[0], 36);
    const g = svgEl('ellipse', { ...e, class: 'glow', 'data-glow': i });
    over.insertBefore(g, over.firstChild);
  }
  $('status').textContent = 'Kijk eens goed in het lichte rondje.';
}

function showAll() {
  puzzle.diffs.forEach((d, i) => {
    if (found.has(i)) return;
    for (const pic of [$('pic-a'), $('pic-b')]) for (const b of d.boxes) overlayOf(pic).appendChild(svgEl('ellipse', { ...ellipseFor(b, 8), class: 'shown' }));
  });
}

for (const pic of [$('pic-a'), $('pic-b')]) pic.addEventListener('pointerup', (ev) => tap(pic, ev));
for (const b of document.querySelectorAll('#ages button')) {
  b.addEventListener('click', () => {
    band = b.dataset.band;
    document.querySelectorAll('#ages button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    newPuzzle();
  });
  b.setAttribute('aria-pressed', String(b.dataset.band === band));
}
$('hint').addEventListener('click', hint);
$('next').addEventListener('click', newPuzzle);
$('again').addEventListener('click', newPuzzle);
$('show').addEventListener('click', showAll);
$('grey').addEventListener('click', () => {
  const on = !document.body.classList.contains('grey');
  document.body.classList.toggle('grey', on);
  $('grey').setAttribute('aria-pressed', String(on));
});
if (!BANDS[band]) band = '6-7';
newPuzzle();
