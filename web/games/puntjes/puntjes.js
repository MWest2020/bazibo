// Verbind de puntjes (Connect the Dots): numbered dots (later letters, or counting on in jumps) that make one of our
// own drawings. The child taps the next dot (or drags a finger from dot to dot); a line joins them. A tap on another
// dot only shows the next one with a calm orange ring and a kind line, never "wrong"; the light bulb does the same.
// When the last dot is joined the line closes, the drawing shows what it is, and the child colours it in with
// Kleurplaten's palette (kleuren/colour-in.js, pageSvg). Klaar, then the win card. No timers, no voice; the sounds are
// the shell's. Always finishable: every dot can always be tapped, and the next one is always the one with the ring.
//
// Saved (games.puntjes): the stars per picture (`stars`, through recordStars; they only go up), the how-to cards seen
// (`howSeen`) and the last set (`lastSet`). The colours are not kept here: a picture played again starts with dots.
// "Bewaar bij mijn tekeningen" on the win card keeps the coloured picture as a drawing in Tekenen's album (keep.js;
// Mark, 19 Dec 2026), with Tekenen's own limits, as Leren tekenen does.
import { meta } from './meta.js';
import { SETS, SET_IDS, PICS_PER_SET, pictureFor } from './pictures.js';
import { boardFor, pageOf, tapDot, askHelp, starsFor, nearestDot, nextId, partKey, partNum, segDist, SIZE, DOT_R, FONT, TAP_R, DRAG_R } from './rules.js';
import { setSvg, howSvg, finishedSvg, icon, BULB_PATH, UNDO_PATH, DONE_PATH, BRUSH_PATH, LINE } from './art.js';
import { renderPalette, markPalette, paintPart, undoPart, pageSvg, PALETTE, WHITE } from '../kleuren/colour-in.js';
import { drawingOf } from './keep.js';
import { isOn } from '../../js/release.js';
import { pack, mayKeep, newId, FREE_DRAWINGS, MAX_DRAWINGS } from '../tekenen/drawing.js';
import { isFreeOnly } from '../../js/free-only.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, levelCell } from '../../js/menu.js';
import { uiScale } from '../../js/groot.js';
import { tagAges, levelShown } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const DRAG_PX = 8; // a finger that moves this far is a drag, not a tap
const MAX_BOARD = 560;
const WIN_CARD_MS = 500;
const TEKENEN = 'tekenen'; // the album a finished picture is kept in

export function createPuntjes(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (set) => meta.isLocked({ set }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  const owned = () => shell.unlock.owned;

  // { id, pic, b (boardFor), play, phase: 'dots' | 'shown' | 'colour' | 'won', fills, undo, stars }
  let game = null;
  let colour = 0;
  let side = 300; // the board in px
  let drag = null; // { id, x, y, moved, last: the finger's last place in page units }

  shell.unlock.onChange(() => {
    if (onScreen('puntjes-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'puntjes-menu') renderMenu();
    if (name === 'puntjes') layout();
    if (name !== 'puntjes') endDrag();
  });
  shell.onLangChange(() => {
    if (onScreen('puntjes-menu')) renderMenu();
    if (game) {
      render();
      if (onScreen('puntjes-kleur')) renderColour();
    }
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('puntjes')) layout();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#puntjes-menu');
    box.textContent = '';
    if (game && game.phase !== 'won') {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'puntjes-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('puntjes.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    const got = stars();
    let nextFound = false;
    for (const set of SET_IDS) {
      const head = menuHead(t(`puntjes.set.${set}`), { art: setSvg(set), age: t('puntjes.age', { age: SETS[set].age }), cls: 'pj-head' });
      box.appendChild(head);
      const grid = document.createElement('div');
      tagAges(SETS[set].age, head, grid); // Leeftijden (ages.js): a set outside a parent's ages hides
      grid.className = 'level-grid pj-grid';
      grid.dataset.set = set;
      for (let n = 1; n <= PICS_PER_SET; n++) {
        const id = `${set}-${n}`;
        const isLocked = locked(set);
        const s = isLocked ? 0 : got[id] || 0;
        const next = !isLocked && !s && !nextFound && levelShown(SETS[set].age);
        if (next) nextFound = true;
        const b = levelCell({ num: n, stars: s, locked: isLocked, next });
        b.dataset.pic = id;
        b.setAttribute('aria-label', isLocked ? t('puntjes.levelLocked', { n }) : s ? t('puntjes.levelStars', { n, stars: s }) : t('puntjes.levelOpen', { n }));
        b.addEventListener('click', () => {
          tap();
          if (locked(set)) offer();
          else start(id);
        });
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  $('#puntjes-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('puntjes.lockedLead'));
  }

  // ---------- a picture ----------

  function start(id) {
    const pic = pictureFor(id);
    if (!pic) return false;
    if (locked(pic.set)) {
      offer();
      return false;
    }
    endDrag();
    if (store.loadGameOption(meta.id, 'lastSet', 's10') !== pic.set) store.saveGameOption(meta.id, 'lastSet', pic.set);
    const b = boardFor(id, { smooth: isOn('puntjes-glad') });
    game = { id, pic, b, play: { count: b.dots.length, next: 0, misses: 0, help: 0, ring: -1, done: false }, phase: 'dots', fills: {}, undo: [], stars: 0, said: '', savedId: null };
    buildBoard();
    render();
    shell.show('puntjes');
    layout();
    howCard();
    return true;
  }

  function resume() {
    if (!game) return;
    if (game.phase === 'colour') openColour();
    else {
      shell.show('puntjes');
      render();
      layout();
    }
  }

  /** The how-to card: the first time ever, and the first picture with letters and with jumps. */
  function howCard() {
    const seen = seenHow();
    const kind = game.pic.kind;
    let which = null;
    if (!seen.num) which = ['num', 'puntjes.howTitle', 'puntjes.how'];
    else if (kind === 'abc' && !seen.abc) which = ['abc', 'puntjes.howAbcTitle', 'puntjes.howAbc'];
    else if (kind === 'skip' && !seen.skip) which = ['skip', 'puntjes.howSkipTitle', 'puntjes.howSkip'];
    if (!which) return;
    shell.showOverlay({
      art: which[0] === 'num' ? howSvg() : setSvg(kind),
      title: t(which[1]),
      speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
      text: t(which[2]),
      buttons: [
        [
          t('common.ok'),
          'big primary',
          () => {
            store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [which[0]]: true });
            shell.hideOverlay();
            if (game && onScreen('puntjes')) howCard(); // the letters' or the jumps' card after the first one
          },
        ],
      ],
    });
  }

  function leave() {
    endDrag();
    shell.hideOverlay();
    shell.show('puntjes-menu');
  }
  $('#puntjes-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- the board ----------

  function buildBoard() {
    const board = $('#pj-board');
    board.textContent = '';
    board.dataset.size = game.b.size;
    // 'puntjes-glad' (Mark, 21 Dec 2026: "Dat mag smooth, met de dots in lichtgrijs"): once closed, the smooth drawing
    // without the joined line under it, the dots staying in light grey (puntjes.css)
    board.classList.toggle('glad', isOn('puntjes-glad'));
    board.insertAdjacentHTML('beforeend', `<svg class="pj-lines" viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true"><polyline class="pj-line" fill="none" stroke="${LINE}" stroke-linecap="round" stroke-linejoin="round"/><line class="pj-pull" stroke="${LINE}" stroke-linecap="round" visibility="hidden"/></svg>`);
    const reveal = document.createElement('div');
    reveal.className = 'pj-reveal';
    reveal.setAttribute('aria-hidden', 'true');
    board.appendChild(reveal);
    game.b.dots.forEach(([x, y], i) => {
      const s = game.b.spots[i];
      const lab = document.createElement('span');
      lab.className = 'pj-label';
      lab.setAttribute('aria-hidden', 'true');
      lab.textContent = game.b.labels[i];
      lab.style.left = `${(s.x / SIZE) * 100}%`;
      lab.style.top = `${(s.y / SIZE) * 100}%`;
      board.appendChild(lab);
    });
    game.b.dots.forEach(([x, y], i) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'pj-dot';
      d.dataset.i = String(i);
      d.style.left = `${(x / SIZE) * 100}%`;
      d.style.top = `${(y / SIZE) * 100}%`;
      d.innerHTML = '<span class="pj-dot-mark" aria-hidden="true"></span>';
      board.appendChild(d);
    });
  }

  function render() {
    if (!game) return;
    const { b, play } = game;
    $('#screen-puntjes').dataset.set = game.pic.set;
    $('#pj-sub').textContent = t(`puntjes.set.${game.pic.set}`);
    $('#pj-title').textContent = t('puntjes.title', { n: game.pic.n });
    $('#pj-board').setAttribute('aria-label', t('puntjes.aria.board', { n: game.pic.n }));
    const pts = b.dots.slice(0, play.next).map((p) => p.join(',')).join(' ') + (play.done ? ` ${b.dots[0].join(',')}` : '');
    $('#pj-board .pj-line').setAttribute('points', pts);
    const dots = $('#pj-board').querySelectorAll('.pj-dot');
    dots.forEach((d, i) => {
      const joined = i < play.next;
      d.classList.toggle('joined', joined);
      d.classList.toggle('ring', i === play.ring && !play.done);
      d.setAttribute('aria-label', t(joined ? 'puntjes.aria.dotJoined' : 'puntjes.aria.dot', { label: b.labels[i] }));
      d.disabled = play.done;
    });
    $('#pj-board').classList.toggle('done', play.done);
    const reveal = $('#pj-board .pj-reveal');
    if (play.done && !reveal.firstChild) reveal.innerHTML = finishedSvg(game.pic.shape, {}, 'pj-reveal-svg');
    if (!play.done) reveal.textContent = '';
    const help = $('#pj-help');
    help.setAttribute('aria-label', t('puntjes.aria.help'));
    help.disabled = play.done || play.ring === play.next;
    const go = $('#pj-colour');
    go.hidden = !play.done;
    go.querySelector('span').textContent = t('puntjes.colourBtn');
    $('#pj-status').textContent = lineText();
  }

  /** What the line says now: where to begin, what comes next, the hint, or what the drawing is. */
  function lineText() {
    const { b, play, pic } = game;
    if (play.done) return t('puntjes.reveal', { what: t(`puntjes.what.${pic.shape}`) });
    const next = b.labels[play.next];
    const prev = play.next > 0 ? b.labels[play.next - 1] : '';
    if (play.ring === play.next) return pic.kind === 'num' || !prev ? t('puntjes.hint', { next }) : t('puntjes.hintAfter', { prev, next });
    if (play.next === 0) return t('puntjes.start', { first: next });
    if (pic.kind !== 'num') return t('puntjes.after', { prev });
    return t(pic.set === 's10' ? 'puntjes.tapNext' : 'puntjes.findNext', { next });
  }

  /** The board as big as fits (a square), the dots and names sized with it. */
  function layout() {
    if (!game) return;
    const box = $('#pj-boardbox');
    const w = box.clientWidth - 4;
    const h = box.clientHeight - 4;
    if (w <= 0 || h <= 0) return;
    side = Math.max(160, Math.floor(Math.min(w, h, MAX_BOARD * uiScale())));
    const board = $('#pj-board');
    board.style.width = `${side}px`;
    board.style.height = `${side}px`;
    const u = side / SIZE; // px per page unit
    board.style.setProperty('--pj-dot', `${Math.max(8, DOT_R[game.b.size] * 2 * u)}px`);
    board.style.setProperty('--pj-font', `${Math.max(10, FONT[game.b.size] * u)}px`);
    const lines = board.querySelector('.pj-lines');
    if (!lines) return;
    lines.querySelector('.pj-line').setAttribute('stroke-width', String(Math.max(2.2, 4 / u)));
    lines.querySelector('.pj-pull').setAttribute('stroke-width', String(Math.max(1.6, 3 / u)));
  }

  // ---------- what a tap does ----------

  const playing = () => game && game.phase === 'dots' && !game.play.done && onScreen('puntjes') && !overlayUp();

  function press(i) {
    if (!playing()) return;
    const r = tapDot(game.play, i);
    if (r.kind === 'none') return;
    game.play = r.play;
    if (r.kind === 'join') sfx.plink(0.5 + 0.5 * (game.play.next / game.play.count));
    else if (r.kind === 'hint') sfx.boop();
    render();
    if (r.kind === 'done') closeDrawing();
  }

  function closeDrawing() {
    game.phase = 'shown';
    game.stars = starsFor(game.play.misses, game.play.help);
    store.recordStars(meta.id, game.id, game.stars);
    sfx.chime();
    render();
    $('#pj-colour').focus();
  }

  $('#pj-help').innerHTML = icon(BULB_PATH);
  $('#pj-help').addEventListener('click', () => {
    if (!playing()) return;
    tap();
    game.play = askHelp(game.play);
    render();
    // the bulb rests now: the focus goes to the ringed dot, never to nothing
    if (document.activeElement === $('#pj-help') || document.activeElement === document.body) $(`#pj-board .pj-dot[data-i="${game.play.next}"]`)?.focus();
  });
  $('#pj-colour').insertAdjacentHTML('afterbegin', icon(BRUSH_PATH));
  $('#pj-colour').addEventListener('click', () => {
    if (!game || !game.play.done) return;
    tap();
    openColour();
  });

  /** A pointer's place in page units. */
  function unitsAt(e) {
    const r = $('#pj-board').getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * SIZE, ((e.clientY - r.top) / r.height) * SIZE];
  }

  function endDrag() {
    drag = null;
    $('#pj-board .pj-pull')?.setAttribute('visibility', 'hidden');
  }

  const board = $('#pj-board');
  board.addEventListener('pointerdown', (e) => {
    if (!playing() || (e.button ?? 0) > 0) return;
    sfx.unlock();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, last: unitsAt(e) };
    try {
      board.setPointerCapture(e.pointerId);
    } catch {
      // a pointer the browser no longer knows: the drag still works without capture
    }
  });
  board.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || !playing()) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < DRAG_PX) return;
    drag.moved = true;
    const [x, y] = unitsAt(e);
    const { b } = game;
    // a finger dragged over the next dot joins it, also when it started on it or swept past it between two moves
    // (only the next one, and the ones after it in turn: passing another dot says nothing)
    for (let guard = 0; guard < b.dots.length && playing(); guard++) {
      const nx = b.dots[game.play.next];
      if (!nx || segDist(nx, drag.last, [x, y]) > DRAG_R) break;
      press(game.play.next);
      drag.last = nx;
    }
    drag.last = [x, y];
    if (!game || game.play.done) return endDrag();
    const pull = $('#pj-board .pj-pull');
    if (game.play.next > 0) {
      const from = b.dots[game.play.next - 1];
      pull.setAttribute('x1', String(from[0]));
      pull.setAttribute('y1', String(from[1]));
      pull.setAttribute('x2', String(Math.round(x * 10) / 10));
      pull.setAttribute('y2', String(Math.round(y * 10) / 10));
      pull.setAttribute('visibility', 'visible');
    }
  });
  board.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    endDrag();
    if (d.moved || !playing()) return;
    const [x, y] = unitsAt(e);
    const i = nearestDot(game.b.dots, x, y, Math.max(TAP_R, (26 / side) * SIZE));
    if (i >= 0) press(i);
  });
  board.addEventListener('pointercancel', endDrag);
  board.addEventListener('lostpointercapture', (e) => {
    if (drag && drag.id === e.pointerId) endDrag();
  });
  board.addEventListener('contextmenu', (e) => e.preventDefault());
  // a finger never lands on a dot's button (pointer-events: none): a click on a dot is the keyboard or a screen reader
  board.addEventListener('click', (e) => {
    const d = e.target.closest?.('.pj-dot');
    if (!d) return;
    tap();
    press(Number(d.dataset.i));
  });

  // ---------- colouring in ----------

  function openColour() {
    if (!game || !game.play.done) return;
    game.phase = 'colour';
    if (colour === WHITE) colour = 0; // a new page never starts with the eraser
    $('#pj-kleur-say').textContent = '';
    renderColour();
    shell.show('puntjes-kleur');
  }

  const partName = (id) => `${t(`puntjes.part.${partKey(id)}`)}${partNum(id) ? ` ${partNum(id)}` : ''}`;

  function renderColour() {
    if (!game) return;
    const page = pageOf(game.pic.shape, { smooth: isOn('puntjes-glad') });
    $('#pj-kleur-title').textContent = t(`puntjes.pic.${game.pic.shape}`);
    $('#pj-kleur-sub').textContent = t('puntjes.colourSub');
    $('#pj-kleur-page').innerHTML = pageSvg(page, game.fills, { live: true, cls: 'ak-kleur-svg' });
    $('#pj-kleur-page').setAttribute('aria-label', t('puntjes.aria.colourPage'));
    renderPalette($('#pj-palette'), t, (i) => {
      sfx.unlock();
      colour = i;
      markPalette($('#pj-palette'), colour, t);
    });
    markPalette($('#pj-palette'), colour, t);
    const parts = $('#pj-parts');
    parts.textContent = '';
    parts.setAttribute('aria-label', t('puntjes.aria.parts'));
    for (const r of page.regions) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ak-part';
      b.dataset.part = r.id;
      b.innerHTML = '<span class="ak-part-dot" aria-hidden="true"></span><span class="ak-part-name"></span>';
      b.querySelector('.ak-part-name').textContent = partName(r.id);
      b.addEventListener('click', () => {
        tap();
        paint(r.id);
      });
      parts.appendChild(b);
    }
    paintDots();
    $('#pj-undo').setAttribute('aria-label', t('puntjes.aria.undo'));
    $('#pj-done').querySelector('span').textContent = t('puntjes.ready');
    $('#pj-undo').disabled = !game.undo.length;
  }

  function paintDots() {
    for (const b of document.querySelectorAll('#pj-parts .ak-part')) {
      const c = game.fills[b.dataset.part];
      b.style.setProperty('--ak-dot', Number.isInteger(c) ? PALETTE[c] : '#ffffff');
      b.setAttribute('aria-label', t('puntjes.aria.partNow', { part: partName(b.dataset.part), colour: t(`kleur.colour.${Number.isInteger(c) ? c : WHITE}`) }));
    }
  }

  function say(text) {
    const el = $('#pj-kleur-say');
    el.textContent = el.textContent === text ? `${text} ` : text;
  }

  function paint(region) {
    if (!game || game.phase !== 'colour') return false;
    const r = paintPart(game.fills, region, colour);
    if (!r) return false;
    game.fills = r.fills;
    game.undo.push(r.change);
    afterChange(region);
    sfx.plink((colour % 9) / 9 + 0.5);
    const part = partName(region);
    say(r.change[2] === undefined ? t('puntjes.cleared', { part }) : t('puntjes.painted', { part, colour: t(`kleur.colour.${colour}`) }));
    return true;
  }

  function afterChange(region) {
    const el = $(`#pj-kleur-page path[data-r="${CSS.escape(region)}"]`);
    const c = game.fills[region];
    if (el) el.setAttribute('fill', Number.isInteger(c) ? PALETTE[c] : '#ffffff');
    paintDots();
    if (!game.undo.length && document.activeElement === $('#pj-undo')) $('#pj-done').focus(); // never lose the focus to a button turned off
    $('#pj-undo').disabled = !game.undo.length;
  }

  $('#pj-kleur-page').addEventListener('click', (e) => {
    const path = e.target.closest?.('path[data-r]');
    if (!path) return;
    sfx.unlock();
    paint(path.dataset.r);
  });
  $('#pj-undo').insertAdjacentHTML('afterbegin', icon(UNDO_PATH));
  $('#pj-undo').addEventListener('click', () => {
    if (!game || game.phase !== 'colour' || !game.undo.length) return;
    tap();
    const last = game.undo.pop();
    game.fills = undoPart(game.fills, last);
    afterChange(last[0]);
    const part = partName(last[0]);
    say(last[1] === undefined ? t('puntjes.cleared', { part }) : t('puntjes.painted', { part, colour: t(`kleur.colour.${last[1]}`) }));
  });
  $('#pj-done').insertAdjacentHTML('afterbegin', icon(DONE_PATH));
  $('#pj-done').addEventListener('click', () => {
    if (!game || game.phase !== 'colour') return;
    tap();
    finish();
  });
  $('#pj-kleur-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- the end ----------

  function finish() {
    game.phase = 'won';
    const g = game;
    sfx.chime();
    setTimeout(() => {
      if (game !== g || !onScreen('puntjes-kleur')) return;
      winCard(g);
    }, WIN_CARD_MS);
  }

  const endArt = (g, withStars = true) =>
    `<div class="pj-ov-end">${withStars ? `<div class="pj-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < g.stars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</div>` : ''}${finishedSvg(g.pic.shape, g.fills, 'pj-ov-pic')}</div>`;

  /** The win card's ways on: the next picture (or Meer tekeningen after the last free one), again, the list. */
  function onButtons(g) {
    const buttons = [];
    const next = nextId(g.id, SET_IDS, PICS_PER_SET);
    if (next && !locked(next.split('-')[0])) buttons.push([t('puntjes.next'), 'big primary', () => (shell.hideOverlay(), start(next))]);
    else if (next) buttons.push([t('puntjes.more'), 'big primary', () => (shell.show('puntjes-menu'), offer())]);
    buttons.push([t('puntjes.again'), 'big secondary', () => (shell.hideOverlay(), start(g.id))]);
    buttons.push([t('puntjes.levels'), 'big secondary', () => shell.show('puntjes-menu')]);
    return buttons;
  }

  function winCard(g) {
    let text = t('puntjes.winText', { what: t(`puntjes.what.${g.pic.shape}`) });
    const next = nextId(g.id, SET_IDS, PICS_PER_SET);
    if (next && locked(next.split('-')[0])) text = `${text} ${t('puntjes.lastFree')}`;
    const buttons = onButtons(g);
    // Bewaar bij mijn tekeningen, right after the first way on (Mark, 19 Dec 2026: "moet zichtbaar worden in tekeningen")
    buttons.splice(1, 0, [g.savedId ? t('puntjes.keepAgain') : t('puntjes.keep'), 'big secondary pj-keep', () => keep(g)]);
    shell.showOverlay({ art: endArt(g), title: t(`puntjes.win${g.stars}`), text, buttons });
  }

  /** Keep the picture in Tekenen's album (Tekenen's own limits); keeping again updates the same drawing. */
  function keep(g) {
    if (game !== g) return;
    tap();
    if (g.savedId && !store.loadDrawing(TEKENEN, g.savedId)) g.savedId = null; // thrown away in Tekenen since
    if (!g.savedId && !mayKeep({ owned: owned(), count: store.countDrawings(TEKENEN), saved: false })) {
      // owned, the app that sells nothing or a parent's Alleen gratis spellen: no offer, the album is just full
      if (owned() || isFreeOnly()) {
        shell.showOverlay({
          art: endArt(g, false),
          title: t('puntjes.fullTitle'),
          text: t('puntjes.fullText', { max: owned() ? MAX_DRAWINGS : FREE_DRAWINGS, game: t('games.tekenen') }),
          buttons: [[t('common.ok'), 'big primary', () => winCard(g)]],
        });
      } else {
        shell.show('puntjes-menu');
        shell.offerUnlock(t('puntjes.fullLead', { free: FREE_DRAWINGS }));
      }
      return;
    }
    let text = null;
    try {
      text = pack(drawingOf(g.pic.shape, g.fills, { smooth: isOn('puntjes-glad') }));
    } catch {
      text = null; // a picture that would not turn into a drawing: said kindly below, nothing half kept
    }
    const id = g.savedId || newId();
    const ok = !!text && store.saveDrawing(TEKENEN, id, text);
    if (ok) g.savedId = id;
    shell.showOverlay({
      art: endArt(g, false),
      title: ok ? t('puntjes.kept') : t('puntjes.notKept'),
      text: ok ? t('puntjes.keptText', { game: t('games.tekenen'), album: t('teken.mine') }) : t('puntjes.notKeptText'),
      // kept: the ways on; not kept: try again first (nothing was half kept)
      buttons: ok ? onButtons(g) : [[t('puntjes.keepAgain'), 'big primary', () => keep(g)], ...onButtons(g).map(([a, , f]) => [a, 'big secondary', f])],
    });
    if (ok) sfx.plink(1);
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('puntjes-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            id: game.id,
            set: game.pic.set,
            shape: game.pic.shape,
            kind: game.pic.kind,
            count: game.play.count,
            labels: game.b.labels.slice(),
            next: game.play.next,
            misses: game.play.misses,
            help: game.play.help,
            ring: game.play.ring,
            done: game.play.done,
            phase: game.phase,
            stars: game.stars,
            fills: { ...game.fills },
            side,
          },
        start: (id) => start(id),
        /** Where dot `i` is on the screen (its centre, CSS px). */
        dotAt: (i) => {
          const [x, y] = game.b.dots[i];
          const r = $('#pj-board').getBoundingClientRect();
          return [r.left + (x / SIZE) * r.width, r.top + (y / SIZE) * r.height];
        },
        stars: () => stars(),
      };
    },
  };
}
