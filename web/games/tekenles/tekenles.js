// Leren tekenen / Learn to draw (flag 'tekenles'): draw a picture step by step, then colour it in.
//
// The menu: twenty drawings (lessons.js), the first six free (meta.js); a lesson left halfway waits under
// "Verder tekenen" for as long as the app is open (never a drawing lost).
// A lesson: one step at a time. Each step's new line is first drawn by itself on the page (the example, in the
// accent colour; with reduced motion it simply shows), then stays as a dotted line with a dot where it starts
// ("Stippellijn", on unless turned off; the choice is remembered on the device). The child draws it with a finger:
// over the dotted line, or freely beside the small example in the corner with the dotted line off. "Hulplijnen"
// puts the same light grid on the page and on the example, to copy where things go. After each line a kind word
// (check.js): never "wrong", no score, no clock; Verder is always there. After the last step the dotted lines go,
// and the child colours the drawing in with Tekenen's own paint bucket and brush (tekenen/render.js and fill.js,
// the same pixels as in Tekenen). Klaar: an end card with the drawing; "Bewaar bij mijn tekeningen" keeps it in
// Tekenen's album (storage.js saveDrawing under 'tekenen', Tekenen's own limits), where it can be opened and
// drawn on further. Only the child's own lines and colours are kept, never the example.
//
// The drawing is Tekenen's (tekenen/drawing.js): strokes and fills in grid units on a square page. The example
// and the check work in the lesson's 100 x 100 units (paths.js).
import { meta } from './meta.js';
import { LESSONS, lessonById } from './lessons.js';
import { flatten, polyLength, SIZE } from './paths.js';
import { judge } from './check.js';
import { lessonSvg } from './art.js';
import { GRID, FREE_DRAWINGS, MAX_DRAWINGS, MAX_FILLS, visible, finishStroke, pack, mayKeep, newId, clampCoord } from '../tekenen/drawing.js';
import { drawItems, drawStrokeTail, thumbCanvas, fillChangesNothing, warmFills } from '../tekenen/render.js';
import { PALETTE, WHITE, ICONS } from '../kleuren/art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { optionCard, menuLine, starsHtml } from '../../js/menu.js';
import { foldLocked } from '../../js/fold.js';
import { isFreeOnly } from '../../js/free-only.js';
import { uiScale } from '../../js/groot.js';

const $ = (sel) => document.querySelector(sel);
const TEKENEN = 'tekenen'; // the album a lesson's drawing is kept in
/** The pen while drawing the steps: almost black, the middle brush. */
export const INK = 14;
export const PEN = 1;
/** The brush while colouring in: the thick one. */
export const COLOUR_PEN = 2;
/** The example's speed: ms per page unit of line, and its shortest and longest run. */
export const ANIM_MS_PER_UNIT = 14;
export const ANIM_MIN = 900;
export const ANIM_MAX = 2600;
/** After the example has drawn itself it stays this long in its colour, then fades into the dotted line. */
const ANIM_HOLD = 500;
const ANIM_FADE = 400;
/** The glowing dot after "again" or "more": how long it pulses. */
const HINT_MS = 3200;
const ACCENT = '#ff8a3d';
const GUIDE = 'rgba(91, 75, 219, 0.62)';
const GHOST = 'rgba(59, 59, 74, 0.16)';
const GRID_LINE = 'rgba(91, 75, 219, 0.16)';
const ICON = {
  replay: ICONS.restart,
  guide: '<path d="M4 18C6 8 12 5 20 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="2.5 3.2"/><circle cx="4" cy="18" r="2.6" fill="currentColor"/>',
  grid: '<rect x="3.5" y="3.5" width="17" height="17" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17" stroke="currentColor" stroke-width="1.4"/>',
  pen: ICONS.brush,
  fill: '<path d="M4.2 10.6 10.4 4.4l7.2 7.2-6.2 6.2a2 2 0 0 1-2.8 0l-4.4-4.4a2 2 0 0 1 0-2.8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M4.6 11.4h12.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5.2 12.2 10 17a1.6 1.6 0 0 0 2.2 0l4.6-4.8z" class="paint"/><path d="M19.4 13.2c1.3 1.9 2 3.1 2 4.1a2 2 0 0 1-4 0c0-1 .7-2.2 2-4.1z" class="paint" stroke="currentColor" stroke-width="1.2"/>',
  undo: ICONS.undo,
};

const FLAT = new Map();
/** A path's lines, worked out once (the lessons never change). */
const flat = (d) => {
  if (!FLAT.has(d)) FLAT.set(d, flatten(d));
  return FLAT.get(d);
};
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const toUnits = (pts) => pts.map(([x, y]) => [(x / GRID) * SIZE, (y / GRID) * SIZE]);

export function createTekenles(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const locked = (id) => meta.isLocked(id, owned());
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const seenHow = () => !!(store.loadGameOption(meta.id, 'howSeen', {}) || {}).play;
  const loadGuide = () => store.loadGameOption(meta.id, 'guide', true) !== false;
  const loadGrid = () => store.loadGameOption(meta.id, 'grid', false) === true;

  // the lesson on the page (memory only): { id, step, items, marks, phase: 'draw' | 'colour', say, savedId, done }
  let lesson = null;
  let guide = loadGuide();
  let grid = loadGrid();
  let tool = 'pen'; // while colouring: 'pen' | 'fill'
  let colour = 0;
  let current = null; // the stroke under the finger
  let drawn = 0;
  let active = null; // its pointer id
  let px = 0;
  let anim = null; // { t0, dur } the example drawing itself
  let hint = null; // { at: [x, y] in page units, t0 }
  let frame = 0;
  let plays = 0;

  const canvas = $('#tl-canvas');
  const ctx = canvas.getContext('2d');
  const over = $('#tl-over');
  const octx = over.getContext('2d');
  const example = $('#tl-example');
  const ectx = example.getContext('2d');

  const def = () => (lesson ? lessonById(lesson.id) : null);
  const stepDef = () => def()?.steps[lesson.step] || null;
  const guidePolys = (s = stepDef()) => (s ? flat(s.d) : []);
  /** The child's strokes of this step, in page units. */
  const stepStrokes = () => lesson.items.slice(lesson.marks[lesson.step] ?? lesson.items.length).filter((it) => it.k === 's').map((it) => toUnits(it.pts));
  const floor = () => (lesson.phase === 'colour' ? lesson.colourFrom : lesson.marks[lesson.step]);

  shell.unlock.onChange(() => {
    // the full version gone (a refund) with a locked drawing open or waiting: back to the menu, the drawing let go
    if (lesson && locked(lesson.id)) {
      lesson = null;
      current = null;
      active = null;
      stopAnim();
      if (onScreen('tekenles')) {
        shell.hideOverlay();
        shell.show('tekenles-menu');
      }
    }
    if (onScreen('tekenles-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'tekenles-menu') renderMenu();
    if (name === 'tekenles') requestAnimationFrame(fit);
    else stopAnim();
  });
  shell.onLangChange(() => {
    if (onScreen('tekenles-menu')) renderMenu();
    if (lesson && onScreen('tekenles')) renderAll();
  });
  window.addEventListener('resize', () => onScreen('tekenles') && fit());

  // ---------- the menu ----------

  function renderMenu() {
    const box = $('#tekenles-menu');
    box.textContent = '';
    box.appendChild(menuLine(t('tekenles.lead'), { cls: 'tl-lead' }));
    if (lesson && !locked(lesson.id)) {
      const cont = optionCard({ art: lessonSvg(lesson.id, { upto: lesson.phase === 'colour' ? Infinity : lesson.step + 1 }), title: t('tekenles.continue'), sub: t(`tekenles.l.${lesson.id}`), cls: 'wide lead tl-continue' });
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    const list = document.createElement('div');
    list.className = 'pic-grid tl-list';
    const stars = store.loadProgress(meta.id).stars;
    for (const l of LESSONS) {
      const isLocked = locked(l.id);
      const done = (stars[l.id] || 0) > 0;
      const b = optionCard({ art: lessonSvg(l.id), title: t(`tekenles.l.${l.id}`), sub: t(done ? 'tekenles.drawn' : 'tekenles.steps', { n: l.steps.length }), locked: isLocked, cls: 'pic tl-card' });
      b.dataset.lesson = l.id;
      if (done && !isLocked) b.querySelector('.option-text').insertAdjacentHTML('beforeend', starsHtml(3, { cls: 'tl-stars' }));
      b.addEventListener('click', () => {
        tap();
        if (locked(l.id)) offer();
        else start(l.id);
      });
      list.appendChild(b);
    }
    box.appendChild(list);
    foldLocked(box);
  }

  function offer() {
    shell.offerUnlock(t('tekenles.lockedLead'));
  }

  $('#tekenles-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- a lesson ----------

  function start(id) {
    if (!lessonById(id) || locked(id)) return;
    plays++;
    lesson = { id, step: 0, items: [], marks: [0], phase: 'draw', say: 'none', savedId: null, done: false, colourFrom: 0, glowed: false };
    tool = 'pen';
    colour = 0;
    current = null;
    active = null;
    shell.show('tekenles');
    renderPanel();
    fit();
    lesson.say = 'none';
    hint = null;
    renderAll();
    if (seenHow()) playExample();
    else {
      shell.showOverlay({
        art: `<span class="tl-ov">${lessonSvg(id)}</span>`,
        title: t('tekenles.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t('tekenles.how'),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { play: true });
              shell.hideOverlay();
              playExample();
            },
          ],
        ],
      });
    }
  }

  function resume() {
    if (!lesson || locked(lesson.id)) return;
    shell.show('tekenles');
    renderPanel();
    fit();
    renderAll();
    if (hint) hint = { ...hint, t0: performance.now(), still: false };
    if (lesson.phase === 'draw' && lesson.say === 'none') playExample();
    else loop();
  }

  /** Android back and the menu button: to the menu; the lesson waits under "Verder tekenen". */
  function leave() {
    finishStrokeNow();
    stopAnim();
    shell.hideOverlay();
    shell.show('tekenles-menu');
  }

  function enterStep() {
    lesson.say = 'none';
    lesson.glowed = false;
    hint = null;
    renderAll();
    playExample();
  }

  /** Verder: the next step, or after the last one the colouring; in the colouring it is Klaar. */
  function next() {
    if (!lesson) return;
    finishStrokeNow();
    if (lesson.phase === 'colour') {
      finish();
      return;
    }
    const d = def();
    if (lesson.step + 1 < d.steps.length) {
      lesson.step += 1;
      lesson.marks[lesson.step] = lesson.items.length;
      enterStep();
      return;
    }
    lesson.phase = 'colour';
    lesson.colourFrom = lesson.items.length;
    stopAnim();
    hint = null;
    tool = 'fill';
    sfx.chime();
    renderPanel();
    fit(); // the panel holds the colours now: the page takes the room that is left
    warmSoon();
  }

  function finish() {
    if (!lesson) return;
    lesson.done = true;
    store.recordStars(meta.id, lesson.id, 3); // a finished drawing: never a score, the same three stars for every one
    sfx.win();
    showEnd();
  }

  function endButtons() {
    return [
      [lesson.savedId ? t('tekenles.keepAgain') : t('tekenles.keep'), 'big primary', keep],
      [t('tekenles.keepColouring'), 'big secondary', () => (shell.hideOverlay(), renderAll())],
      [t('tekenles.another'), 'big secondary', another],
    ];
  }

  function showEnd() {
    const name = t(`tekenles.l.${lesson.id}`);
    shell.showOverlay({ art: '', title: t('tekenles.endTitle'), text: t('tekenles.endText', { name }), buttons: endButtons() });
    putThumb();
  }

  /** The end cards show the child's drawing: a canvas keeps its pixels only as a node, so it goes in after. */
  function putThumb() {
    const slot = $('#ov-art');
    if (!slot || !lesson) return;
    slot.textContent = '';
    slot.appendChild(thumbCanvas(lesson.items, 150, 'ov-kleur ov-teken tl-thumb'));
  }

  /** Keep the drawing in Tekenen's album (Tekenen's own limits); keeping again updates the same drawing. */
  function keep() {
    if (!lesson) return;
    if (lesson.savedId && !store.loadDrawing(TEKENEN, lesson.savedId)) lesson.savedId = null; // thrown away in Tekenen since
    if (!lesson.savedId && !mayKeep({ owned: owned(), count: store.countDrawings(TEKENEN), saved: false })) {
      // owned, the app that sells nothing or a parent's Alleen gratis spellen: no offer, the album is just full
      if (owned() || isFreeOnly()) {
        shell.showOverlay({
          title: t('tekenles.fullTitle'),
          text: t('tekenles.fullText', { max: owned() ? MAX_DRAWINGS : FREE_DRAWINGS, game: t('games.tekenen') }),
          buttons: [[t('common.ok'), 'big primary', () => (shell.hideOverlay(), renderAll())]],
        });
      } else shell.offerUnlock(t('tekenles.fullLead', { free: FREE_DRAWINGS }));
      return;
    }
    const text = pack(lesson.items);
    const id = lesson.savedId || newId();
    const ok = !!text && store.saveDrawing(TEKENEN, id, text);
    if (ok) lesson.savedId = id;
    shell.showOverlay({
      art: '',
      title: ok ? t('tekenles.kept') : t('tekenles.notKept'),
      text: ok ? t('tekenles.keptText', { game: t('games.tekenen'), album: t('teken.mine') }) : t('tekenles.notKeptText'),
      buttons: [
        [t('tekenles.another'), 'big primary', another],
        [t('tekenles.keepColouring'), 'big secondary', () => (shell.hideOverlay(), renderAll())],
      ],
    });
    if (ok) putThumb();
    if (ok) sfx.plink(3);
  }

  /** Nog een tekening: this one is done (kept or not), back to the menu. */
  function another() {
    shell.hideOverlay();
    lesson = null;
    stopAnim();
    shell.show('tekenles-menu');
  }

  // ---------- the page ----------

  /** The page as large as fits: square, beside or above the panel (as Tekenen). */
  function fit() {
    if (!onScreen('tekenles')) return;
    const stage = $('#tl-stage');
    const side = window.innerWidth > window.innerHeight * 1.2;
    stage.classList.toggle('side', side);
    const panel = $('#tl-stage .tl-side');
    const w = stage.clientWidth - 24 - (side ? panel.offsetWidth + 16 : 0);
    const h = stage.clientHeight - 16 - (side ? 0 : panel.offsetHeight + 12);
    const k = uiScale();
    const cssSize = Math.max(160 * k, Math.floor(Math.min(w, h, 720 * k)));
    const page = $('#tl-page');
    page.style.width = `${cssSize}px`;
    page.style.height = `${cssSize}px`;
    const want = Math.round(cssSize * Math.min(window.devicePixelRatio || 1, 2));
    if (want !== px) {
      px = want;
      canvas.width = over.width = px;
      canvas.height = over.height = px;
    }
    const e = Math.round(example.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
    if (e && e !== example.width) {
      example.width = e;
      example.height = e;
    }
    renderAll();
  }

  function renderAll() {
    if (!lesson || !onScreen('tekenles')) return;
    renderPanel();
    if (!px) return;
    drawItems(ctx, lesson.items, px);
    if (current) {
      drawn = 0;
      drawTail();
    }
    drawOver();
    drawExample();
  }

  function renderPanel() {
    const d = def();
    const focused = document.activeElement;
    const colouring = lesson.phase === 'colour';
    $('#tl-title').textContent = t(`tekenles.l.${lesson.id}`);
    $('#tl-sub').textContent = colouring ? t('tekenles.colourStep') : t('tekenles.stepOf', { n: lesson.step + 1, total: d.steps.length });
    const say = colouring ? t('tekenles.colour') : t(`tekenles.do.${stepDef().say}`);
    if ($('#tl-status').textContent !== say) $('#tl-status').textContent = say;
    const cheer = colouring || lesson.say === 'none' ? '' : t(`tekenles.say.${guide ? lesson.say : 'free'}`);
    if ($('#tl-cheer').textContent !== cheer) $('#tl-cheer').textContent = cheer;
    $('#tl-stage').classList.toggle('colouring', colouring);
    example.hidden = colouring;
    example.setAttribute('aria-label', t('tekenles.example', { name: t(`tekenles.l.${lesson.id}`) }));
    $('#tl-palette').hidden = !colouring;
    for (const id of ['#tl-guide', '#tl-grid']) $(id).hidden = colouring;
    $('#tl-replay').classList.toggle('tl-gone', colouring);
    $('#tl-replay').disabled = colouring;
    for (const id of ['#tl-pen', '#tl-fill']) $(id).hidden = !colouring;
    $('#tl-guide').setAttribute('aria-pressed', String(guide));
    $('#tl-grid').setAttribute('aria-pressed', String(grid));
    $('#tl-pen').setAttribute('aria-pressed', String(tool === 'pen'));
    $('#tl-fill').setAttribute('aria-pressed', String(tool === 'fill'));
    $('#tl-fill').style.setProperty('--c', PALETTE[colour]);
    $('#tl-undo').disabled = lesson.items.length <= floor();
    const nextBtn = $('#tl-next');
    nextBtn.querySelector('span').textContent = colouring ? t('tekenles.finish') : t('tekenles.next');
    nextBtn.classList.toggle('glow', !colouring && lesson.say === 'good');
    nextBtn.classList.toggle('done', colouring);
    for (const b of document.querySelectorAll('#tl-palette .swatch')) b.setAttribute('aria-pressed', String(Number(b.dataset.c) === colour));
    canvas.setAttribute('aria-label', visible(lesson.items).length ? t('tekenles.pageInk') : t('tekenles.page'));
    // a button that went away (hidden, disabled, the palette closed) never takes the focus with it
    const gone = (el) => el && el !== document.body && $('#screen-tekenles').contains(el) && (el.disabled || !!el.closest('[hidden]') || el.classList.contains('tl-gone'));
    if (gone(focused)) nextBtn.focus({ preventScroll: true });
  }

  /** The overlay: the grid, the earlier steps faintly, this step's dotted line and start dot, the example, a hint. */
  function drawOver(now = performance.now()) {
    octx.setTransform(1, 0, 0, 1, 0, 0);
    octx.clearRect(0, 0, px, px);
    if (!lesson) return;
    const s = px / SIZE;
    octx.setTransform(s, 0, 0, s, 0, 0);
    if (grid && lesson.phase === 'draw') drawGrid(octx);
    if (lesson.phase === 'colour') {
      octx.setTransform(1, 0, 0, 1, 0, 0);
      return;
    }
    const d = def();
    octx.lineCap = 'round';
    octx.lineJoin = 'round';
    if (guide) {
      // the steps before, faintly, so the next part has its place even where a line went elsewhere
      octx.strokeStyle = GHOST;
      octx.lineWidth = 1.1;
      octx.setLineDash([]);
      for (const st of d.steps.slice(0, lesson.step)) strokePolys(octx, flat(st.d));
    }
    const polys = guidePolys();
    const a = animState(now);
    if (guide && (!a || a.fade > 0)) {
      octx.globalAlpha = a ? a.fade : 1;
      octx.strokeStyle = GUIDE;
      octx.lineWidth = 1.3;
      octx.setLineDash([2.2, 2.4]);
      strokePolys(octx, polys);
      octx.setLineDash([]);
      octx.fillStyle = GUIDE;
      for (const p of polys) {
        octx.beginPath();
        octx.arc(p[0][0], p[0][1], 1.6, 0, Math.PI * 2);
        octx.fill();
      }
      octx.globalAlpha = 1;
    }
    if (a && a.ink > 0) {
      octx.globalAlpha = a.ink;
      octx.strokeStyle = ACCENT;
      octx.lineWidth = 2;
      strokePolys(octx, polys, a.drawn);
      octx.globalAlpha = 1;
    }
    if (hint && guide) {
      const age = now - hint.t0;
      const pulse = hint.still || still() ? 0.5 : 0.5 + 0.5 * Math.sin((age / 1000) * Math.PI * 2);
      octx.strokeStyle = ACCENT;
      octx.lineWidth = 1;
      octx.beginPath();
      octx.arc(hint.at[0], hint.at[1], 3 + pulse * 2, 0, Math.PI * 2);
      octx.stroke();
      octx.fillStyle = ACCENT;
      octx.beginPath();
      octx.arc(hint.at[0], hint.at[1], 1.8, 0, Math.PI * 2);
      octx.fill();
    }
    octx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function drawGrid(c) {
    c.strokeStyle = GRID_LINE;
    c.lineWidth = 0.6;
    c.setLineDash([]);
    c.beginPath();
    for (let k = 1; k < 4; k++) {
      c.moveTo(k * 25, 0);
      c.lineTo(k * 25, SIZE);
      c.moveTo(0, k * 25);
      c.lineTo(SIZE, k * 25);
    }
    c.stroke();
  }

  /** Stroke polylines, or only their first `upto` units of length (the example drawing itself). */
  function strokePolys(c, polys, upto = Infinity) {
    let left = upto;
    for (const p of polys) {
      if (left <= 0) break;
      c.beginPath();
      c.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i++) {
        const seg = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        if (seg >= left) {
          const f = left / seg;
          c.lineTo(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f);
          left = 0;
          break;
        }
        c.lineTo(p[i][0], p[i][1]);
        left -= seg;
      }
      c.stroke();
    }
  }

  /** The small example: the steps before in ink, this one in the accent colour (drawing itself with the page). */
  function drawExample(now = performance.now()) {
    if (!lesson || lesson.phase !== 'draw' || !example.width) return;
    const e = example.width;
    ectx.setTransform(1, 0, 0, 1, 0, 0);
    ectx.fillStyle = '#ffffff';
    ectx.fillRect(0, 0, e, e);
    const s = e / SIZE;
    ectx.setTransform(s, 0, 0, s, 0, 0);
    if (grid) drawGrid(ectx);
    ectx.lineCap = 'round';
    ectx.lineJoin = 'round';
    ectx.lineWidth = 2.6;
    ectx.strokeStyle = PALETTE[INK];
    const d = def();
    for (const st of d.steps.slice(0, lesson.step)) strokePolys(ectx, flat(st.d));
    const a = animState(now);
    ectx.strokeStyle = ACCENT;
    ectx.lineWidth = 3.2;
    strokePolys(ectx, guidePolys(), a ? a.drawn : Infinity);
    ectx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ---------- the example drawing itself ----------

  function stepLength() {
    return guidePolys().reduce((n, p) => n + polyLength(p), 0);
  }

  /** Play this step's example (also Kijk nog eens). With reduced motion the line simply shows, then fades. */
  function playExample() {
    if (!lesson || lesson.phase !== 'draw' || !onScreen('tekenles')) return;
    const len = stepLength();
    const dur = still() ? 0 : Math.min(ANIM_MAX, Math.max(ANIM_MIN, len * ANIM_MS_PER_UNIT));
    anim = { t0: performance.now(), dur, len };
    loop();
  }

  /** Where the example is at `now`: drawn length, how strong its colour, how strong the dotted line. Null: done. */
  function animState(now) {
    if (!anim) return null;
    const t = now - anim.t0;
    const hold = still() ? 1400 : ANIM_HOLD;
    if (t >= anim.dur + hold + ANIM_FADE) return null;
    const drawnLen = anim.dur ? Math.min(1, t / anim.dur) * anim.len : anim.len;
    const fadeT = Math.max(0, t - anim.dur - hold) / ANIM_FADE;
    return { drawn: drawnLen, ink: 1 - fadeT, fade: fadeT };
  }

  function loop() {
    if (frame) return;
    frame = requestAnimationFrame((now) => {
      frame = 0;
      if (!lesson || !onScreen('tekenles')) return;
      drawOver(now);
      drawExample(now);
      if (anim && !animState(now)) anim = null;
      if (hint && now - hint.t0 > HINT_MS) hint = { ...hint, t0: -Infinity, still: true };
      const pulsing = hint && !hint.still && !still();
      if (anim || pulsing) loop();
    });
  }

  function stopAnim() {
    anim = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  // ---------- drawing with a finger ----------

  function toGrid(e) {
    const r = canvas.getBoundingClientRect();
    return [clampCoord(((e.clientX - r.left) / r.width) * GRID), clampCoord(((e.clientY - r.top) / r.height) * GRID)];
  }

  function drawTail() {
    if (!current || !px) return;
    const s = px / GRID;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    drawStrokeTail(ctx, current, drawn);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawn = current.pts.length;
  }
  let tailFrame = 0;
  function scheduleTail() {
    if (tailFrame) return;
    tailFrame = requestAnimationFrame(() => {
      tailFrame = 0;
      drawTail();
    });
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!lesson || active !== null || e.button > 0) return;
    e.preventDefault();
    sfx.unlock();
    const [x, y] = toGrid(e);
    if (lesson.phase === 'colour' && tool === 'fill') {
      fillAt(x, y);
      return;
    }
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* not every browser captures a pointer that is already gone */
    }
    active = e.pointerId;
    current = lesson.phase === 'colour' ? { k: 's', c: colour, z: COLOUR_PEN, a: 0, pts: [[x, y]] } : { k: 's', c: INK, z: PEN, a: 0, pts: [[x, y]] };
    drawn = 0;
    scheduleTail();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== active || !current) return;
    const list = e.getCoalescedEvents?.() || [];
    for (const ev of list.length ? list : [e]) {
      const p = toGrid(ev);
      const last = current.pts[current.pts.length - 1];
      if (p[0] !== last[0] || p[1] !== last[1]) current.pts.push(p);
    }
    scheduleTail();
  });
  const endStroke = (e) => {
    if (e.pointerId !== active || !current) return;
    finishStrokeNow();
  };
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);
  canvas.addEventListener('lostpointercapture', endStroke);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  for (const type of ['touchstart', 'touchmove']) canvas.addEventListener(type, (e) => e.cancelable && e.preventDefault(), { passive: false });

  /** The stroke under the finger ends (also when the child leaves or taps Verder mid-stroke). */
  function finishStrokeNow() {
    if (!current) return;
    const it = finishStroke(current, true);
    current = null;
    active = null;
    addStroke(it);
  }

  /** A finished stroke on the page; in a step it gets its kind words. False when the page is full. */
  function addStroke(it) {
    if (!lesson) return false;
    lesson.items.push(it);
    if (pack(lesson.items) === null) {
      lesson.items.pop(); // never happens with twenty lines, but a page that is full keeps what it has
      renderAll();
      return false;
    }
    if (lesson.phase === 'draw') look();
    renderAll();
    if (lesson.phase === 'colour') warmSoon();
    return true;
  }

  /** The kind words after a line (check.js); a glowing dot where to go on after "more" or "again". */
  function look() {
    const r = judge(guidePolys(), stepStrokes(), { guided: guide });
    lesson.say = r.say;
    if (r.say === 'good' && !lesson.glowed) {
      lesson.glowed = true;
      sfx.plink(2);
    }
    const gap = r.gaps.find(Boolean);
    hint = (r.say === 'more' || r.say === 'again') && gap ? { at: r.say === 'again' ? guidePolys()[0][0] : gap, t0: performance.now() } : null;
    if (hint) loop();
  }

  // ---------- colouring in: Tekenen's paint bucket ----------

  let warmTimer = 0;
  function warmSoon() {
    clearTimeout(warmTimer);
    if (!lesson || lesson.phase !== 'colour' || tool !== 'fill') return;
    warmTimer = setTimeout(() => lesson && tool === 'fill' && onScreen('tekenles') && warmFills(lesson.items), 120);
  }

  function fillAt(x, y) {
    const it = { k: 'f', c: colour, a: 0, x, y };
    if (visible(lesson.items).filter((v) => v.k === 'f').length >= MAX_FILLS) return false;
    if (fillChangesNothing(lesson.items, it)) {
      sfx.tick(); // that area has this colour already
      return false;
    }
    lesson.items.push(it);
    if (pack(lesson.items) === null) {
      lesson.items.pop();
      return false;
    }
    sfx.pop(colour % 5);
    renderAll();
    return true;
  }

  function renderPalette() {
    const box = $('#tl-palette');
    box.textContent = '';
    PALETTE.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      if (i === WHITE) b.classList.add('white');
      b.style.setProperty('--c', c);
      b.dataset.c = String(i);
      b.setAttribute('aria-label', t(`kleur.colour.${i}`));
      b.setAttribute('aria-pressed', String(i === colour));
      b.addEventListener('click', () => {
        sfx.unlock();
        colour = i;
        renderAll();
      });
      box.appendChild(b);
    });
  }

  // ---------- the buttons ----------

  function undo() {
    if (current) {
      // a finger still drawing: that line goes, nothing kept
      current = null;
      active = null;
      renderAll();
      return;
    }
    if (!lesson || lesson.items.length <= floor()) return;
    lesson.items.pop();
    if (lesson.phase === 'draw') {
      if (stepStrokes().length) look();
      else {
        lesson.say = 'none';
        hint = null;
      }
    }
    renderAll();
    warmSoon();
  }

  $('#tl-undo').addEventListener('click', () => {
    tap();
    undo();
  });
  $('#tl-replay').addEventListener('click', () => {
    tap();
    hint = null;
    playExample();
  });
  $('#tl-guide').addEventListener('click', () => {
    tap();
    guide = !guide;
    store.saveGameOption(meta.id, 'guide', guide);
    if (lesson && stepStrokes().length) look();
    renderAll();
  });
  $('#tl-grid').addEventListener('click', () => {
    tap();
    grid = !grid;
    store.saveGameOption(meta.id, 'grid', grid);
    renderAll();
  });
  $('#tl-pen').addEventListener('click', () => {
    tap();
    tool = 'pen';
    renderAll();
  });
  $('#tl-fill').addEventListener('click', () => {
    tap();
    tool = 'fill';
    renderAll();
    warmSoon();
  });
  $('#tl-next').addEventListener('click', () => {
    tap();
    next();
  });
  $('#tekenles-back').addEventListener('click', () => {
    tap();
    leave();
  });
  for (const [sel, icon] of [['#tl-undo', ICON.undo], ['#tl-replay', ICON.replay], ['#tl-guide', ICON.guide], ['#tl-grid', ICON.grid], ['#tl-pen', ICON.pen], ['#tl-fill', ICON.fill]]) {
    $(sel).insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>`);
  }
  renderPalette();
  shell.onLangChange(renderPalette);

  return {
    open() {
      shell.show('tekenles-menu');
    },
    leave,
    async init() {
      return true; // everything is drawn in code: nothing to load
    },
    testHook() {
      const g = (fx, fy) => [clampCoord(fx * GRID), clampCoord(fy * GRID)];
      return {
        start: (id) => start(id),
        state: () =>
          lesson && {
            id: lesson.id,
            step: lesson.step,
            steps: def().steps.length,
            phase: lesson.phase,
            say: lesson.say,
            items: visible(lesson.items).length,
            strokes: lesson.phase === 'draw' ? stepStrokes().length : 0,
            guide,
            grid,
            tool,
            colour,
            savedId: lesson.savedId,
            done: lesson.done,
            anim: !!anim,
            hint: hint ? hint.at.slice() : null,
            px,
          },
        /** This step's lines, 0-1 from the top left of the page (the smoke test drags along them). */
        guide: () => guidePolys().map((p) => p.map(([x, y]) => [x / SIZE, y / SIZE])),
        /** Draw this step's lines as the child would, exactly along the example. */
        trace: () => {
          for (const p of guidePolys()) addStroke(finishStroke({ k: 's', c: INK, z: PEN, a: 0, pts: p.map(([x, y]) => g(x / SIZE, y / SIZE)) }, true));
        },
        stroke: (pts) => addStroke(finishStroke({ k: 's', c: lesson.phase === 'colour' ? colour : INK, z: lesson.phase === 'colour' ? COLOUR_PEN : PEN, a: 0, pts: pts.map(([x, y]) => g(x, y)) }, true)),
        fill: (fx, fy) => fillAt(...g(fx, fy)),
        pick: (c) => {
          colour = c;
          renderAll();
        },
        next: () => next(),
        undo: () => undo(),
        items: () => visible(lesson?.items || []).map((it) => ({ ...it })),
        /** The colour on the child's page at (fx, fy), 0-1 from the top left, as [r, g, b]. */
        pixel: (fx, fy) => [...ctx.getImageData(Math.floor(fx * (px - 1)), Math.floor(fy * (px - 1)), 1, 1).data.slice(0, 3)],
        plays: () => plays,
      };
    },
  };
}
