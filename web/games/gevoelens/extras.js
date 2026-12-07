// Gevoelens' two free corners above the rounds (Mark, 7 Dec 2026: "misschien een vraag hoe ze zich
// voelen vandaag? Goed voor eigen herkenning? we doen er verder niets mee" and "we kunnen ook een
// smiley doen en dat het kind de emotie tekent"):
//
// - Hoe voel jij je vandaag? A mirror moment: six faces (and "Liever niet"), Bol shows the same
//   feeling and says something kind. The pick is NEVER stored or sent: it lives in one local variable
//   for as long as the card is on screen and is not kept in the game's state, the save, a log or
//   anywhere else (tests/gevoelens.test.js reads this file; the smoke test compares the whole save
//   before and after).
// - Teken een gevoel: an empty smiley (a yellow face with its outline) and a few crayons; the child
//   picks a feeling and draws the face. With Klaar, Bol shows that feeling beside the drawing. The
//   drawing is gone when the child leaves, unless the child chooses "Bewaar bij mijn tekeningen":
//   then it is an ordinary drawing in Tekenen's album (storage.js saveDrawing, Tekenen's own limits),
//   without the feeling it was meant to be.
//
// Drawing reuses Tekenen's drawing model and renderer (tekenen/drawing.js, tekenen/render.js).
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { FEELINGS } from './rules.js';
import { friendSvg, headSvg } from './art.js';
import { finishStroke, pack, mayKeep, newId, GRID } from '../tekenen/drawing.js';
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

  // ---------- Hoe voel jij je vandaag? ----------

  function openToday() {
    const box = $('#gv-today-faces');
    box.textContent = '';
    for (const f of FEELINGS) {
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
    sfx.chime();
    shell.showOverlay({
      art: `<div class="gv-today-friend">${friendSvg('bol', f)}</div>`,
      title: t(`gevoelens.todayTitle.${f}`),
      text: t(`gevoelens.today.${f}`, { name: name() }),
      buttons: [
        [t('gevoelens.todayStories'), 'big primary', () => shell.show('gevoelens-menu')],
        [t('gevoelens.todayAgain'), 'big secondary', () => (shell.hideOverlay(), $('#gv-today-faces .gv-opt')?.focus())],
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

  // { feeling, items (smiley first), floor, colour } while the drawing page is open; null after
  let page = null;
  let stroke = null;
  const canvas = $('#gv-draw-canvas');
  const ctx = () => canvas.getContext('2d');
  const px = () => canvas.width;

  function openDraw() {
    page = { feeling: null, items: smileyItems(), floor: 2, colour: CRAYONS[0] };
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
    if (page) drawItems(ctx(), page.items, px());
  }
  globalThis.addEventListener?.('resize', () => {
    if (page && onScreen('gevoelens-teken')) sizeCanvas();
  });

  const hasInk = () => !!page && page.items.length > page.floor;

  function renderDraw() {
    if (!page) return;
    const chips = $('#gv-draw-feelings');
    chips.textContent = '';
    for (const f of FEELINGS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gv-chip';
      b.dataset.feeling = f;
      b.setAttribute('aria-pressed', String(page.feeling === f));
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
      b.setAttribute('aria-pressed', String(page.colour === c));
      b.setAttribute('aria-label', t(`kleur.colour.${c}`));
      b.innerHTML = `<span class="gv-crayon-dot c${c}" aria-hidden="true"></span>`;
      crayons.appendChild(b);
    }
    $('#gv-draw-status').textContent = page.feeling ? t('gevoelens.drawLead', { feeling: t(`gevoelens.feeling.${page.feeling}`) }) : t('gevoelens.drawPick');
    $('#gv-draw-undo').disabled = !hasInk();
    $('#gv-draw-clear').disabled = !hasInk();
    $('#gv-draw-done').disabled = !hasInk() || !page.feeling;
    canvas.setAttribute('aria-label', hasInk() ? t('gevoelens.drawCanvasInk') : t('gevoelens.drawCanvas'));
  }

  $('#gv-draw-feelings').addEventListener('click', (e) => {
    const b = e.target.closest('.gv-chip');
    if (!b || !page) return;
    tap();
    page.feeling = b.dataset.feeling;
    renderDraw();
    $(`#gv-draw-feelings .gv-chip[data-feeling="${page.feeling}"]`)?.focus();
  });
  $('#gv-draw-crayons').addEventListener('click', (e) => {
    const b = e.target.closest('.gv-crayon');
    if (!b || !page) return;
    tap();
    page.colour = Number(b.dataset.colour);
    renderDraw();
    $(`#gv-draw-crayons .gv-crayon[data-colour="${page.colour}"]`)?.focus();
  });

  function gridPoint(e) {
    const r = canvas.getBoundingClientRect();
    const x = Math.min(GRID - 1, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * GRID)));
    const y = Math.min(GRID - 1, Math.max(0, Math.round(((e.clientY - r.top) / r.height) * GRID)));
    return [x, y];
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!page || stroke || (e.button ?? 0) > 0) return;
    e.preventDefault();
    sfx.unlock();
    canvas.setPointerCapture?.(e.pointerId);
    stroke = { id: e.pointerId, it: { k: 's', c: page.colour, z: PEN, a: 0, pts: [gridPoint(e)] }, drawn: 0 };
    paintTail();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!stroke || stroke.id !== e.pointerId) return;
    e.preventDefault();
    const p = gridPoint(e);
    const last = stroke.it.pts[stroke.it.pts.length - 1];
    if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < DRAG_MIN) return;
    stroke.it.pts.push(p);
    paintTail();
  });
  const endStroke = (e) => {
    if (!stroke || (e && stroke.id !== e.pointerId)) return;
    const it = finishStroke(stroke.it, true);
    stroke = null;
    page.items.push(it);
    if (pack(page.items) === null) page.items.pop(); // the page is full: that stroke does not stay
    drawItems(ctx(), page.items, px());
    renderDraw();
  };
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);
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
    if (!hasInk()) return;
    tap();
    page.items.pop();
    drawItems(ctx(), page.items, px());
    renderDraw();
  });
  $('#gv-draw-clear').addEventListener('click', () => {
    if (!hasInk()) return;
    tap();
    page.items = smileyItems();
    drawItems(ctx(), page.items, px());
    renderDraw();
  });

  function done() {
    if (!hasInk() || !page.feeling) return;
    tap();
    sfx.chime();
    const f = page.feeling;
    const art = document.createElement('div');
    art.className = 'gv-draw-end';
    art.appendChild(thumbCanvas(page.items, 104, 'gv-draw-thumb'));
    art.insertAdjacentHTML('beforeend', `<div class="gv-draw-friend">${friendSvg('bol', f)}</div>`);
    shell.showOverlay({
      art: '',
      title: t('gevoelens.drawDone', { feeling: t(`gevoelens.feeling.${f}`) }),
      text: t('gevoelens.drawDoneText', { name: name(), feeling: t(`gevoelens.feeling.${f}`) }),
      buttons: [
        [t('gevoelens.drawKeep'), 'big primary', keep],
        [t('gevoelens.drawAgain'), 'big secondary', () => (shell.hideOverlay(), openDraw())],
        [t('gevoelens.drawLeave'), 'big secondary', leaveDraw],
      ],
    });
    // the overlay takes HTML; a canvas keeps its pixels only as a node, so it is put in after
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
    if (!mayKeep({ owned, count: store.countDrawings(TEKENEN), saved: false })) {
      shell.offerUnlock(t('gevoelens.drawFull'));
      return;
    }
    const text = pack(page.items);
    const id = newId();
    const ok = text !== null && store.saveDrawing(TEKENEN, id, text);
    shell.showOverlay({
      art: '',
      title: ok ? t('gevoelens.drawKept') : t('gevoelens.drawNotKept'),
      text: ok ? t('gevoelens.drawKeptText') : '',
      buttons: [
        [t('gevoelens.drawAgain'), 'big primary', () => (shell.hideOverlay(), openDraw())],
        [t('gevoelens.drawLeave'), 'big secondary', leaveDraw],
      ],
    });
  }

  function leaveDraw() {
    page = null;
    stroke = null;
    shell.show('gevoelens-menu');
  }
  $('#gevoelens-teken-back').addEventListener('click', () => {
    tap();
    leaveDraw();
  });

  shell.onShow((s) => {
    if (s !== 'gevoelens-teken') {
      page = null; // leaving the drawing page drops the drawing
      stroke = null;
    }
  });

  shell.onLangChange(() => {
    if (page && onScreen('gevoelens-teken')) renderDraw();
    if (onScreen('gevoelens-vandaag')) openToday();
  });

  return {
    openToday,
    openDraw,
    testHook: () => ({
      draw: () => page && { feeling: page.feeling, items: page.items.length, floor: page.floor, colour: page.colour },
      stroke: (pts) => {
        // a stroke in grid units, as a finger would leave it
        if (!page) return;
        page.items.push(finishStroke({ k: 's', c: page.colour, z: PEN, a: 0, pts: pts.map(([x, y]) => [Math.round(x * GRID), Math.round(y * GRID)]) }, true));
        drawItems(ctx(), page.items, px());
        renderDraw();
      },
    }),
  };
}

