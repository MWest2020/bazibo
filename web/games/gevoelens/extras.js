// Gevoelens' two free corners above the rounds (Mark, 7 Dec 2026: "misschien een vraag hoe ze zich
// voelen vandaag? Goed voor eigen herkenning? we doen er verder niets mee" and "we kunnen ook een
// smiley doen en dat het kind de emotie tekent"):
//
// - Hoe voel jij je vandaag? A mirror moment: six faces, seven with oké (release flag gevoelens-ok),
//   and "Liever niet"; Bol shows the same feeling and says something kind. The pick is NEVER stored or sent: it lives in one local variable
//   for as long as the card is on screen and is not kept in the game's state, the save, a log or
//   anywhere else (tests/gevoelens.test.js reads this file; the smoke test compares the whole save
//   before and after).
// - Teken een gevoel: an empty smiley (a yellow face with its outline) and a few crayons; the child
//   picks a feeling and draws the face. With Klaar, Bol shows that feeling beside the drawing and thanks
//   the child. The drawing is never judged or looked at (Mark, 8 Dec 2026: "De self-draw herkent niets ...
//   dan de controle niet doen"): no "that is a sad face", no pattern recognition, no reading of its pixels
//   or strokes; the card names the feeling the child chose, and says everyone draws a feeling their own
//   way (tests/gevoelens.test.js checks this file and the strings). The
//   drawing is gone when the child leaves, unless the child chooses "Bewaar bij mijn tekeningen":
//   then it is an ordinary drawing in Tekenen's album (storage.js saveDrawing, Tekenen's own limits),
//   without the feeling it was meant to be.
//
// Drawing reuses Tekenen's drawing model and renderer (tekenen/drawing.js, tekenen/render.js).
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { pickOrder } from './rules.js';
import { isOn } from '../../js/release.js';
import { isFreeChoice } from '../../js/free-only.js';
import { friendSvg, headSvg } from './art.js';
import { finishStroke, pack, mayKeep, newId, clampCoord, GRID, FREE_DRAWINGS, MAX_DRAWINGS } from '../tekenen/drawing.js';
import { drawItems, drawStrokeTail, thumbCanvas } from '../tekenen/render.js';

const $ = (sel) => document.querySelector(sel);
/** The crayons: almost black, red, blue, pink (indexes in Kleurplaten's PALETTE). */
export const CRAYONS = Object.freeze([14, 0, 7, 9]);
/** Tekenen's middle size. */
export const PEN = 1;
const TEKENEN = 'tekenen';
const DRAG_MIN = 2;

/** The empty smiley: a dark outline round the middle and a yellow fill inside (Tekenen items). */
export function smileyItems() {
  const c = GRID / 2;
  const r = GRID * 0.4;
  const pts = [];
  for (let k = 0; k <= 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    pts.push([Math.round(c + r * Math.cos(a)), Math.round(c + r * Math.sin(a))]);
  }
  return [
    { k: 's', c: 14, z: 1, a: 0, pts, r: 1 },
    { k: 'f', c: 2, a: 0, x: c, y: c },
  ];
}

export function createExtras(shell) {
  const { t, tap } = shell;
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const name = () => t('gevoelens.friend.bol');

  const ours = () => !!$('#ov-art')?.querySelector('.gv-today-friend, .gv-draw-end') || $('#overlay')?.dataset.gv === '1';
  function closeCard() {
    shell.hideOverlay();
    for (const sel of ['#ov-art', '#ov-title', '#ov-text']) if ($(sel)) $(sel).textContent = '';
    delete $('#overlay').dataset.gv;
  }
  function showCard(opts) {
    shell.showOverlay(opts);
    $('#overlay').dataset.gv = '1';
  }

  // ---------- Hoe voel jij je vandaag? ----------

  // oké, "gewoon oké" (release flag gevoelens-ok, Mark's mail of 9 Dec 2026): one more face to pick
  const faces = () => pickOrder(isOn('gevoelens-ok'));

  function openToday() {
    const box = $('#gv-today-faces');
    box.textContent = '';
    box.dataset.count = String(faces().length);
    for (const f of faces()) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gv-opt gv-face';
      b.dataset.opt = f;
      b.innerHTML = `${headSvg('bol', f)}<span class="gv-word">${t(`gevoelens.feeling.${f}`)}</span>`;
      box.appendChild(b);
    }
    shell.show('gevoelens-vandaag');
    box.querySelector('.gv-opt')?.focus();
  }

  $('#gv-today-faces').addEventListener('click', (e) => {
    const b = e.target.closest('.gv-opt');
    if (!b) return;
    tap();
    // the pick: one local constant, used for this card only and then dropped
    const f = b.dataset.opt;
    sfx.plink(0.8); // one soft sound for every feeling, never a fanfare
    showCard({
      art: `<div class="gv-today-friend">${friendSvg('bol', f)}</div>`,
      title: t(`gevoelens.todayTitle.${f}`),
      text: t(`gevoelens.today.${f}`, { name: name() }),
      buttons: [
        [t('gevoelens.todayStories'), 'big primary', () => (closeCard(), shell.show('gevoelens-menu'))],
        [t('gevoelens.todayAgain'), 'big secondary', () => (closeCard(), $('#gv-today-faces .gv-opt')?.focus())],
      ],
    });
  });
  $('#gv-today-skip').addEventListener('click', () => {
    tap();
    shell.show('gevoelens-menu');
  });
  $('#gevoelens-vandaag-back').addEventListener('click', () => {
    tap();
    shell.show('gevoelens-menu');
  });

  // ---------- Teken een gevoel ----------

  // { feeling, items (the smiley first), history (earlier items, for Eentje terug), colour, savedId }
  // while the drawing page is open; null after
  let page = null;
  let stroke = null;
  const canvas = $('#gv-draw-canvas');
  const ctx = () => canvas.getContext('2d');
  const px = () => canvas.width;

  function buildControls() {
    const chips = $('#gv-draw-feelings');
    chips.textContent = '';
    chips.dataset.count = String(faces().length);
    for (const f of faces()) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gv-chip';
      b.dataset.feeling = f;
      b.innerHTML = `${headSvg('bol', f)}<span>${t(`gevoelens.feeling.${f}`)}</span>`;
      chips.appendChild(b);
    }
    const crayons = $('#gv-draw-crayons');
    crayons.textContent = '';
    for (const c of CRAYONS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gv-crayon';
      b.dataset.colour = String(c);
      b.setAttribute('aria-label', t(`kleur.colour.${c}`));
      b.innerHTML = `<span class="gv-crayon-dot c${c}" aria-hidden="true"></span>`;
      crayons.appendChild(b);
    }
  }

  function openDraw() {
    stroke = null;
    page = { feeling: null, items: smileyItems(), history: [], colour: CRAYONS[0], savedId: null, full: false };
    buildControls();
    shell.show('gevoelens-teken');
    renderDraw(); // the chips and crayons first: the page takes the room that is left
    sizeCanvas();
    $('#gv-draw-feelings .gv-chip')?.focus();
  }

  function sizeCanvas() {
    const wrap = $('#gv-draw-wrap');
    canvas.style.width = '0px'; // measure the room without the old canvas in it
    canvas.style.height = '0px';
    const css = Math.max(120, Math.floor(Math.min(wrap.clientWidth, wrap.clientHeight)));
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
    canvas.style.width = `${css}px`;
    canvas.style.height = `${css}px`;
    canvas.width = Math.round(css * dpr);
    canvas.height = Math.round(css * dpr);
    if (page) {
      drawItems(ctx(), page.items, px());
      if (stroke) {
        stroke.drawn = 0; // the line under the finger again, at the new size
        paintTail();
      }
    }
  }
  globalThis.addEventListener?.('resize', () => {
    if (page && onScreen('gevoelens-teken')) sizeCanvas();
  });

  const hasInk = () => !!page && page.items.length > 2;

  function renderDraw() {
    if (!page) return;
    for (const b of document.querySelectorAll('#gv-draw-feelings .gv-chip')) b.setAttribute('aria-pressed', String(page.feeling === b.dataset.feeling));
    for (const b of document.querySelectorAll('#gv-draw-crayons .gv-crayon')) b.setAttribute('aria-pressed', String(page.colour === Number(b.dataset.colour)));
    const lead = page.feeling ? t('gevoelens.drawLead', { feeling: t(`gevoelens.feeling.${page.feeling}`) }) : t('gevoelens.drawPick');
    $('#gv-draw-status').textContent = page.full ? t('gevoelens.drawPageFull') : lead;
    const focused = document.activeElement;
    $('#gv-draw-undo').disabled = !page.history.length;
    $('#gv-draw-clear').disabled = !hasInk();
    // Klaar needs a feeling only: with the keyboard alone there is no ink, and Bol still shows the feeling
    $('#gv-draw-done').disabled = !page.feeling;
    canvas.setAttribute('aria-label', hasInk() ? t('gevoelens.drawCanvasInk') : t('gevoelens.drawCanvas'));
    if (focused?.disabled) ($('#gv-draw-feelings .gv-chip[aria-pressed="true"]') || $('#gv-draw-feelings .gv-chip'))?.focus();
  }

  $('#gv-draw-feelings').addEventListener('click', (e) => {
    const b = e.target.closest('.gv-chip');
    if (!b || !page) return;
    tap();
    page.feeling = b.dataset.feeling;
    renderDraw();
  });
  $('#gv-draw-crayons').addEventListener('click', (e) => {
    const b = e.target.closest('.gv-crayon');
    if (!b || !page) return;
    tap();
    page.colour = Number(b.dataset.colour);
    renderDraw();
  });

  function gridPoint(e) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return [clampCoord(((e.clientX - r.left) / r.width) * GRID), clampCoord(((e.clientY - r.top) / r.height) * GRID)];
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!page || stroke || (e.button ?? 0) > 0) return;
    const p = gridPoint(e);
    if (!p) return;
    e.preventDefault();
    sfx.unlock();
    try {
      canvas.setPointerCapture?.(e.pointerId);
    } catch {
      /* a pointer that ended already: draw without capture */
    }
    stroke = { id: e.pointerId, it: { k: 's', c: page.colour, z: PEN, a: 0, pts: [p] }, drawn: 0 };
    paintTail();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!stroke || stroke.id !== e.pointerId) return;
    e.preventDefault();
    const p = gridPoint(e);
    if (!p) return;
    const last = stroke.it.pts[stroke.it.pts.length - 1];
    if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < DRAG_MIN) return;
    stroke.it.pts.push(p);
    paintTail();
  });
  const endStroke = (e) => {
    if (!page || !stroke || (e && e.pointerId !== undefined && stroke.id !== e.pointerId)) return;
    const it = finishStroke(stroke.it, true);
    stroke = null;
    const before = page.items.slice();
    page.items.push(it);
    if (pack(page.items) === null) {
      page.items.pop(); // the page is full: that stroke does not stay, and the line says so
      page.full = true;
    } else page.history.push(before);
    drawItems(ctx(), page.items, px());
    renderDraw();
  };
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);
  canvas.addEventListener('lostpointercapture', endStroke);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  for (const type of ['touchstart', 'touchmove']) canvas.addEventListener(type, (e) => e.cancelable && e.preventDefault(), { passive: false });

  function paintTail() {
    const s = px() / GRID;
    const c = ctx();
    c.setTransform(s, 0, 0, s, 0, 0);
    drawStrokeTail(c, stroke.it, stroke.drawn);
    c.setTransform(1, 0, 0, 1, 0, 0);
    stroke.drawn = stroke.it.pts.length;
  }

  $('#gv-draw-undo').addEventListener('click', () => {
    if (!page || !page.history.length) return;
    tap();
    stroke = null;
    page.items = page.history.pop();
    page.full = false;
    drawItems(ctx(), page.items, px());
    renderDraw();
  });
  // Opnieuw can be undone: the page before it goes on the history too
  $('#gv-draw-clear').addEventListener('click', () => {
    if (!hasInk()) return;
    tap();
    stroke = null;
    page.history.push(page.items);
    page.items = smileyItems();
    page.full = false;
    drawItems(ctx(), page.items, px());
    renderDraw();
  });

  function done() {
    if (!page || !page.feeling) return;
    tap();
    stroke = null;
    sfx.plink(1);
    const f = page.feeling;
    const art = document.createElement('div');
    art.className = 'gv-draw-end';
    art.appendChild(thumbCanvas(page.items, 104, 'gv-draw-thumb'));
    art.insertAdjacentHTML('beforeend', `<div class="gv-draw-friend">${friendSvg('bol', f)}</div>`);
    const buttons = [];
    if (hasInk()) buttons.push([page.savedId ? t('gevoelens.drawKeepAgain') : t('gevoelens.drawKeep'), 'big primary', keep]);
    buttons.push([t('gevoelens.drawAgain'), hasInk() ? 'big secondary' : 'big primary', () => (closeCard(), openDraw())]);
    buttons.push([t('gevoelens.drawLeave'), 'big secondary', leaveDraw]);
    showCard({ art: '', title: t('gevoelens.drawDone'), text: t('gevoelens.drawDoneText', { name: name(), feeling: t(`gevoelens.feeling.${f}`) }), buttons });
    // the card takes HTML; a canvas keeps its pixels only as a node, so it is put in after
    const slot = $('#ov-art');
    if (slot) {
      slot.textContent = '';
      slot.appendChild(art);
    }
  }
  $('#gv-draw-done').addEventListener('click', done);

  /** Keep the drawing in Tekenen's album, by the child's own choice (Tekenen's limits). */
  function keep() {
    if (!page) return;
    const owned = shell.unlock.owned;
    if (!page.savedId && !mayKeep({ owned, count: store.countDrawings(TEKENEN), saved: false })) {
      // owned, or a parent chose Alleen gratis spellen (no offer then, ouders-gratis): say the album is full
      if (owned || isFreeChoice()) {
        showCard({ art: '', title: t('gevoelens.drawFullTitle'), text: t('gevoelens.drawFullOwned', { max: owned ? MAX_DRAWINGS : FREE_DRAWINGS }), buttons: [[t('common.ok'), 'big primary', closeCard]] });
      } else shell.offerUnlock(t('gevoelens.drawFull', { free: FREE_DRAWINGS }));
      return;
    }
    const text = pack(page.items);
    const id = page.savedId || newId();
    const ok = text !== null && store.saveDrawing(TEKENEN, id, text);
    if (ok) page.savedId = id; // keeping again updates the same drawing, never a copy
    showCard({
      art: '',
      title: ok ? t('gevoelens.drawKept') : t('gevoelens.drawNotKept'),
      text: ok ? t('gevoelens.drawKeptText') : t('gevoelens.drawNotKeptText'),
      buttons: [
        [t('gevoelens.drawBack'), 'big primary', () => (closeCard(), renderDraw())],
        [t('gevoelens.drawAgain'), 'big secondary', () => (closeCard(), openDraw())],
        [t('gevoelens.drawLeave'), 'big secondary', leaveDraw],
      ],
    });
  }

  function wipePage() {
    page = null;
    stroke = null;
    // nothing of the drawing or the feeling it was meant to be stays in the page
    $('#gv-draw-feelings').textContent = '';
    $('#gv-draw-crayons').textContent = '';
    $('#gv-draw-status').textContent = '';
    canvas.width = 0;
    canvas.height = 0;
  }
  function leaveDraw() {
    closeCard();
    wipePage();
    shell.show('gevoelens-menu');
  }
  $('#gevoelens-teken-back').addEventListener('click', () => {
    tap();
    leaveDraw();
  });

  shell.onShow((s) => {
    if (s !== 'gevoelens-teken' && (page || canvas.width)) wipePage();
    if (s !== 'gevoelens-vandaag' && s !== 'gevoelens-teken' && ours()) {
      for (const sel of ['#ov-art', '#ov-title', '#ov-text']) if ($(sel)) $(sel).textContent = '';
      delete $('#overlay').dataset.gv;
    }
  });

  shell.onLangChange(() => {
    if (page && onScreen('gevoelens-teken')) {
      buildControls();
      renderDraw();
      sizeCanvas();
    }
    if (onScreen('gevoelens-vandaag')) openToday();
  });

  return {
    openToday,
    openDraw,
    testHook: () => ({
      draw: () => page && { feeling: page.feeling, items: page.items.length, history: page.history.length, colour: page.colour, savedId: page.savedId },
      stroke: (pts) => {
        // a stroke in grid units, as a finger would leave it
        if (!page) return;
        page.history.push(page.items.slice());
        page.items.push(finishStroke({ k: 's', c: page.colour, z: PEN, a: 0, pts: pts.map(([x, y]) => [Math.round(x * GRID), Math.round(y * GRID)]) }, true));
        drawItems(ctx(), page.items, px());
        renderDraw();
      },
    }),
  };
}
