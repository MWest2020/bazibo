// Code (id `codeer`; Mark, 15 Dec 2026: "Bazibo Code!"): a calm first coding game for 3 to 10. Egeltje (the hedgehog
// of the garden maze) wants the apple; the child lays a short row of cards (arrows, later Herhaal and the jump card)
// by tapping them, or dragging them into the row, then taps Lopen and watches Egeltje do the cards one by one, the card
// at work lit up. A step into a hedge, out of the garden or into a puddle just does not happen: Egeltje stops there,
// the card it stopped on gets an orange ring and the line says why; the child changes a card and tries again. Never
// wrong, no clock, no lives. After a miss (or two, from 5 years) the footprints of a way show on the grass, after
// four the whole way as cards ("Zo kan het"); the light bulb shows them sooner. Stars count misses and the help asked
// for with the bulb, never time or the number of cards.
//
// Four sets of twelve puzzles (puzzles.js, made by tools/gen-codeer.mjs and checked by the solver in rules.js):
// Volgorde (3-5, free), Appels rapen (5-7), Herhalen (6-8) and Als-dan (8-10). The rules are pure in rules.js, the
// drawings in art.js.
//
// Saved (games.codeer): stars per puzzle (only ever raised), the how-to cards seen and the last set.
import { meta } from './meta.js';
import { SETS, SET_IDS, PUZZLES_PER_SET, HOP, BODY_MAX, LOOP_COUNTS, parseBoard, run, size, isLoop, addCard, dropCard, removeAt, eraseLast, cycleCount, footprints, pawTrail, bumpOf, missKey, starsFor, helpAfter, copyProgram, programText } from './rules.js';
import { PUZZLES } from './puzzles.js';
import { cardFace, icon, gardenSvg, hogPicture, setSvg, howSvg, appleSvg, bumpSvg, ERASE_PATH, PLAY_PATH, STOP_PATH, BULB_PATH } from './art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, levelCell } from '../../js/menu.js';
import { uiScale } from '../../js/groot.js';
import { tagAges, levelShown } from '../../js/ages.js';
import { isOn, markTest } from '../../js/release.js';

const $ = (sel) => document.querySelector(sel);
/** Mark's check of 22 Dec 2026 ("Change a card?"): where Egeltje bumped as an orange star on the grass and on its card, the
 *  line in short words, the footprints from the start square pointing the way (release flag 'codeer-hulp'). */
const HULP = 'codeer-hulp';
const hulp = () => isOn(HULP);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
/** One step of Egeltje, always this pace (never faster with progress). */
export const STEP_MS = 520;
const WIN_CARD_MS = 900;
const DRAG_PX = 10; // a finger that moves this far is a drag, not a tap
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** The puzzle with this id ('t2-7'), or null. */
export function puzzleFor(id) {
  const [set, nn] = String(id).split('-');
  const n = Number(nn);
  const pz = PUZZLES[set]?.[n - 1];
  if (!pz || !SETS[set]) return null;
  return { id: `${set}-${n}`, set, n, ...pz };
}

export function createCodeer(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (set) => meta.isLocked({ set }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');

  // { id, set, n, pz, board, program, cursor, misses, help, done, result, hog: { r, c, face, side }, picked: Set,
  //   running, stopAt, line: [key, vars, then] | null; help: shown (0, 1 footprints, 2 the way), asked: by the bulb }
  let game = null;
  let timers = [];
  let drag = null; // { el, id, x, y, moved, ghost }
  let fingerUp = null; // { el, at }: the button a finger was handled on at pointerup (its event time), so its own click is skipped

  shell.unlock.onChange(() => {
    if (onScreen('codeer-menu')) renderMenu();
  });
  shell.onShow((name) => {
    dropDrag();
    if (name !== 'codeer' && game?.running) {
      // left without leave() (a closing card, another screen): Egeltje stops, back on the start
      stopRun();
      toStart();
    }
    if (name === 'codeer-menu') renderMenu();
    if (name === 'codeer') requestAnimationFrame(layout);
  });
  shell.onLangChange(() => {
    if (onScreen('codeer-menu')) renderMenu();
    if (game && onScreen('codeer')) render();
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('codeer')) layout();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#codeer-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'codeer-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('codeer.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    const got = stars();
    let nextFound = false;
    for (const set of SET_IDS) {
      const head = menuHead(t(`codeer.set.${set}`), { art: setSvg(set), age: t('codeer.age', { age: SETS[set].age }), cls: 'cd-head' });
      box.appendChild(head);
      const grid = document.createElement('div');
      tagAges(SETS[set].age, head, grid); // Leeftijden (ages.js): a set outside a parent's ages hides
      grid.className = 'level-grid cd-grid';
      grid.dataset.set = set;
      for (let n = 1; n <= PUZZLES_PER_SET; n++) {
        const id = `${set}-${n}`;
        const isLocked = locked(set);
        const s = isLocked ? 0 : got[id] || 0;
        const next = !isLocked && !s && !nextFound && levelShown(SETS[set].age);
        if (next) nextFound = true;
        const b = levelCell({ num: n, stars: s, locked: isLocked, next });
        b.dataset.puzzle = id;
        b.setAttribute('aria-label', isLocked ? t('codeer.levelLocked', { n }) : s ? t('codeer.levelStars', { n, stars: s }) : t('codeer.levelOpen', { n }));
        b.addEventListener('click', () => {
          tap();
          if (locked(set)) offer();
          else startPuzzle(id);
        });
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  $('#codeer-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('codeer.lockedLead'));
  }

  // ---------- a puzzle ----------

  function startPuzzle(id) {
    const pz = puzzleFor(id);
    if (!pz) return;
    if (locked(pz.set)) {
      offer();
      return;
    }
    stopRun();
    if (store.loadGameOption(meta.id, 'lastSet', 't1') !== pz.set) store.saveGameOption(meta.id, 'lastSet', pz.set);
    const board = parseBoard(pz.rows);
    game = { id: pz.id, set: pz.set, n: pz.n, pz, board, program: [], cursor: { loop: -1 }, misses: 0, help: 0, asked: 0, done: false, result: null, hog: null, picked: new Set(), running: false, stopAt: null, line: null, cur: null };
    toStart();
    shell.show('codeer');
    renderBoard();
    render();
    layout();
    howCard();
  }

  /** The how-to card: the first time ever, and the first Herhaal and jump card puzzles. Voorlezen can read each. */
  function howCard() {
    const seen = seenHow();
    const cards = SETS[game.set].cards;
    let which = null;
    if (!seen.how) which = ['how', 'codeer.howTitle', 'codeer.how', howSvg()];
    else if (cards.includes('hop') && !seen.hop) which = ['hop', 'codeer.howHopTitle', 'codeer.howHop', setSvg('t4')];
    else if (cards.includes('loop') && !seen.loop) which = ['loop', 'codeer.howLoopTitle', 'codeer.howLoop', setSvg('t3')];
    if (!which) return;
    const [key, title, text, art] = which;
    shell.showOverlay({
      art: `<span class="cd-ov">${art}</span>`,
      title: t(title),
      speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
      text: t(text),
      buttons: [
        [
          t('common.ok'),
          'big primary',
          () => {
            store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [key]: true });
            shell.hideOverlay();
            if (game) howCard(); // a child who starts in Als-dan sees the loop card next
          },
        ],
      ],
    });
  }

  function resume() {
    if (!game || game.done) return;
    shell.show('codeer');
    renderBoard();
    render();
    layout();
  }

  function leave() {
    shell.hideOverlay();
    if (game?.running) {
      stopRun();
      toStart();
    }
    clearTimers();
    shell.show('codeer-menu');
  }
  $('#codeer-back').addEventListener('click', () => {
    tap();
    leave();
  });

  /** Egeltje back on the start, every apple back on the grass, no orange ring. */
  function toStart() {
    const [r, c] = game.board.start;
    game.hog = { r, c, face: 'R', side: 'R', mood: '' };
    game.picked = new Set();
    game.stopAt = null;
    game.bump = null;
    game.result = null;
    game.cur = null;
  }

  // ---------- drawing ----------

  function renderBoard() {
    const el = $('#cd-board');
    const paws = game.help < 1 ? [] : hulp() ? pawTrail(game.board, game.pz.way) : footprints(game.board, game.pz.way);
    const bump = hulp() ? `<div class="cd-bump" aria-hidden="true" hidden>${bumpSvg()}</div>` : '';
    el.innerHTML = `${gardenSvg(game.board, { picked: [...game.picked], paws })}${bump}<div class="cd-hog" aria-hidden="true"><div class="cd-hog-in">${hogPicture()}</div></div>`;
    el.style.setProperty('--cd-w', String(game.board.w));
    el.style.setProperty('--cd-h', String(game.board.h));
    el.classList.toggle('with-paws', paws.length > 0);
    placeHog(true);
  }

  function placeHog(instant = false) {
    const el = $('#cd-board .cd-hog');
    if (!el) return;
    const { r, c, face, side, mood } = game.hog;
    if (instant) {
      el.classList.add('instant');
      el.classList.remove('jump', 'look', 'stop', 'happy');
    }
    el.style.setProperty('--cd-r', String(r));
    el.style.setProperty('--cd-c', String(c));
    const tilt = face === 'U' ? -24 : face === 'D' ? 24 : 0;
    el.querySelector('.cd-hog-in').style.transform = `scaleX(${side === 'L' ? -1 : 1}) rotate(${tilt}deg)`;
    el.dataset.face = face;
    el.dataset.mood = mood || '';
    if (instant) {
      void el.offsetWidth;
      el.classList.remove('instant');
    }
    document.querySelectorAll('#cd-board .cd-apple').forEach((a, k) => a.classList.toggle('picked', game.picked.has(k)));
    placeBump();
  }

  /** 'codeer-hulp': the orange star on the edge of Egeltje's square, the side it bumped into (hidden while walking). */
  function placeBump() {
    const el = $('#cd-board .cd-bump');
    if (!el) return;
    const b = !game.running && game.bump;
    el.hidden = !b;
    if (!b) return;
    const [dr, dc] = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] }[b.face];
    el.style.setProperty('--cd-r', String(b.r));
    el.style.setProperty('--cd-c', String(b.c));
    el.style.setProperty('--cd-dx', String(dc));
    el.style.setProperty('--cd-dy', String(dr));
    el.dataset.why = b.why;
  }

  function boardLabel() {
    const b = game.board;
    const at = (key, i) => t(key, { r: Math.floor(i / b.w) + 1, c: (i % b.w) + 1 });
    const what = [
      t('codeer.aria.hog', { r: game.hog.r + 1, c: game.hog.c + 1 }),
      ...b.apples.filter((_, k) => !game.picked.has(k)).map(([r, c]) => at('codeer.aria.apple', r * b.w + c)),
      ...[...b.hedge].sort((x, y) => x - y).map((i) => at('codeer.aria.hedge', i)),
      ...[...b.puddle].sort((x, y) => x - y).map((i) => at('codeer.aria.puddle', i)),
    ].join(' ');
    return t('codeer.aria.board', { w: b.w, h: b.h, what });
  }

  const cardName = (kind) => t(`codeer.aria.card.${kind}`);
  /** A card's face; Herhaal in the box is "2×" (it starts at 2), never a round arrow. */
  const face = (kind) => cardFace(kind, kind === 'loop' ? t('codeer.times', { n: LOOP_COUNTS[0] }) : '');
  const cardClass = (kind) => `k-${kind}`;

  function cardButton(kind, { i, j, placed }) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `cd-card ${cardClass(kind)}`;
    b.innerHTML = face(kind);
    b.dataset.kind = kind;
    if (placed) {
      b.dataset.i = String(i);
      if (j !== undefined) b.dataset.j = String(j);
      b.setAttribute('aria-label', t(j !== undefined ? 'codeer.aria.inLoop' : 'codeer.aria.placed', { card: cardName(kind) }));
    }
    return b;
  }

  function slotButton(loop) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cd-slot';
    b.dataset.loop = String(loop);
    const on = game.cursor.loop === loop;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', t(loop >= 0 ? 'codeer.aria.slotLoop' : 'codeer.aria.slot'));
    return b;
  }

  /** 'codeer-hulp': the card Egeltje bumped on wears the same orange star as the grass, in its corner. */
  function bumpBadge(b) {
    if (hulp() && game.bump && b.classList.contains('stop')) b.insertAdjacentHTML('beforeend', bumpSvg('cd-bump-badge'));
  }

  function renderProgram() {
    const box = $('#cd-program');
    box.textContent = '';
    box.setAttribute('aria-label', t('codeer.aria.program'));
    const room = size(game.program) < game.pz.slots;
    const cur = game.cur; // the card at work while Egeltje walks: { at, round }
    const same = (a, b) => a && b && a.length === b.length && a.every((x, k) => x === b[k]);
    game.program.forEach((it, i) => {
      if (!isLoop(it)) {
        const b = cardButton(it, { i, placed: true });
        b.classList.toggle('now', !!cur && same(cur.at, [i]));
        b.classList.toggle('stop', same(game.stopAt, [i]));
        bumpBadge(b);
        box.appendChild(b);
        return;
      }
      const loop = document.createElement('div');
      loop.className = 'cd-loop';
      loop.dataset.i = String(i);
      loop.setAttribute('role', 'group');
      loop.setAttribute('aria-label', cardName('loop'));
      const head = document.createElement('button');
      head.type = 'button';
      head.className = 'cd-count';
      head.dataset.i = String(i);
      const round = cur && cur.at[0] === i && cur.at.length === 2 ? cur.round : 0;
      const pips = Array.from({ length: it.n }, (_, k) => `<span class="cd-pip${k < round ? ' on' : ''}"></span>`).join('');
      head.innerHTML = `<span class="cd-times">${t('codeer.times', { n: it.n })}</span><span class="cd-pips" aria-hidden="true">${pips}</span>`;
      head.setAttribute('aria-label', t('codeer.aria.count', { n: it.n }));
      loop.appendChild(head);
      loop.classList.toggle('now', round > 0);
      it.body.forEach((kind, j) => {
        const b = cardButton(kind, { i, j, placed: true });
        b.classList.toggle('now', !!cur && same(cur.at, [i, j]));
        b.classList.toggle('stop', same(game.stopAt, [i, j]));
        bumpBadge(b);
        loop.appendChild(b);
      });
      if (room && it.body.length < BODY_MAX) loop.appendChild(slotButton(i));
      box.appendChild(loop);
    });
    if (room) box.appendChild(slotButton(-1));
    // the places still free, as quiet outlines (one of them is the slot above)
    for (let k = size(game.program) + 1; k < game.pz.slots; k++) {
      const e = document.createElement('span');
      e.className = 'cd-free';
      e.setAttribute('aria-hidden', 'true');
      box.appendChild(e);
    }
    box.querySelectorAll('button').forEach((b) => (b.disabled = game.running || game.done));
  }

  function renderBox() {
    const box = $('#cd-box');
    box.setAttribute('aria-label', t('codeer.aria.box'));
    const cards = SETS[game.set].cards;
    const kinds = [...(cards.includes('arrows') ? ['L', 'U', 'D', 'R'] : []), ...(cards.includes('loop') ? ['loop'] : []), ...(cards.includes('hop') ? [HOP] : [])];
    const key = kinds.join(',');
    if (box.dataset.kinds !== key) {
      box.textContent = '';
      for (const kind of kinds) {
        const b = cardButton(kind, {});
        b.classList.add('cd-pick');
        box.appendChild(b);
      }
      const erase = document.createElement('button');
      erase.type = 'button';
      erase.id = 'cd-erase';
      erase.className = 'btn icon cd-erase';
      erase.innerHTML = icon(ERASE_PATH);
      box.appendChild(erase);
      box.dataset.kinds = key;
    }
    box.querySelectorAll('.cd-pick').forEach((b) => {
      b.setAttribute('aria-label', cardName(b.dataset.kind));
      b.disabled = game.running || game.done;
    });
    $('#cd-erase').setAttribute('aria-label', t('codeer.aria.erase'));
    $('#cd-erase').disabled = game.running || game.done || !game.program.length;
  }

  function renderShow() {
    const el = $('#cd-show');
    el.hidden = game.help < 2;
    if (el.hidden) return;
    el.setAttribute('aria-label', t('codeer.aria.show'));
    const mini = (kind) => `<span class="cd-mini ${cardClass(kind)}" role="img" aria-label="${cardName(kind)}">${cardFace(kind)}</span>`;
    const items = game.pz.way
      .map((it) => (isLoop(it) ? `<span class="cd-mini-loop"><span class="cd-times" role="img" aria-label="${t('codeer.countLine', { n: it.n })}">${t('codeer.times', { n: it.n })}</span>${it.body.map(mini).join('')}</span>` : mini(it)))
      .join('');
    el.innerHTML = `<span class="cd-show-label">${t('codeer.showLabel')}</span><span class="cd-show-cards">${items}</span>`;
  }

  function lineText() {
    if (game.line) return game.line[2] ? `${t(game.line[0], game.line[1])} ${t(game.line[2])}` : t(game.line[0], game.line[1]);
    if (game.running) return t('codeer.walking');
    return t(`codeer.lead.${game.set}`, { n: game.pz.slots });
  }

  function render() {
    if (!game) return;
    $('#cd-sub').textContent = t('codeer.sub', { what: t(`codeer.set.${game.set}`), age: SETS[game.set].age });
    $('#cd-title').textContent = t('codeer.title', { n: game.n });
    $('#cd-status').textContent = lineText();
    $('#cd-board').setAttribute('aria-label', boardLabel());
    const help = $('#cd-help');
    help.setAttribute('aria-label', t('codeer.aria.help'));
    help.setAttribute('aria-pressed', String(game.help > 0));
    help.disabled = game.help >= 2 || game.done;
    help.classList.toggle('glow', game.misses > 0 && game.help === 0 && !game.running);
    const runBtn = $('#cd-run');
    runBtn.innerHTML = `${icon(game.running ? STOP_PATH : PLAY_PATH)}<span>${t(game.running ? 'codeer.stop' : 'codeer.run')}</span>`;
    runBtn.classList.toggle('running', game.running);
    runBtn.disabled = game.done;
    renderProgram();
    renderBox();
    renderShow();
    layout(); // the row can grow a line: the garden gives room
  }

  /** The garden as big as fits next to the cards, every square the same size. */
  function layout() {
    if (!game) return;
    const wrap = $('#cd-board-wrap');
    const el = $('#cd-board');
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (!w || !h) return;
    const cell = Math.floor(Math.min(w / game.board.w, h / game.board.h, 104 * uiScale()));
    el.style.width = `${cell * game.board.w}px`;
    el.style.height = `${cell * game.board.h}px`;
  }

  // ---------- laying cards ----------

  /** After any change to the row: Egeltje back on the start, the orange ring and the why line gone. */
  function edited(res) {
    if (res.why === 'count') setLine('codeer.countLine', { n: res.program[res.cursor.loop].n });
    else if (res.why) setLine(res.why === 'full' ? 'codeer.full' : 'codeer.nest');
    else setLine(null);
    game.program = res.program;
    game.cursor = res.cursor;
    if (game.result) {
      toStart();
      placeHog(true);
    }
    render();
  }

  /** The line under the header: a key, its values, and a second line after it (the help that just came). */
  function setLine(key, vars, then = null) {
    game.line = key ? [key, vars || {}, then] : null;
  }

  function addKind(kind) {
    if (!game || game.running || game.done) return;
    sfx.unlock();
    const res = addCard(game.program, game.cursor, kind, game.pz.slots);
    if (res.why === 'full') {
      sfx.boop();
      setLine('codeer.full');
      render();
      return;
    }
    tap();
    edited(res);
    focusSoon('#cd-program .cd-slot.on');
  }

  function dropKind(kind, target) {
    if (!game || game.running || game.done) return;
    const res = dropCard(game.program, target, kind, game.pz.slots);
    if (res.why === 'full') {
      sfx.boop();
      setLine('codeer.full');
      render();
      return;
    }
    tap();
    edited(res);
  }

  function focusSoon(sel) {
    // keep the keyboard where it was: only when the focus was on a card of the box
    if (!document.activeElement?.closest?.('#cd-box')) return;
    requestAnimationFrame(() => {
      const keep = document.activeElement;
      if (keep && keep !== document.body && keep.isConnected) return;
      document.querySelector(sel)?.focus();
    });
  }

  $('#cd-program').addEventListener('click', (e) => {
    if (!game || game.running || game.done) return;
    const count = e.target.closest('.cd-count');
    if (count) {
      tap();
      game.program = cycleCount(game.program, Number(count.dataset.i));
      setLine('codeer.countLine', { n: game.program[Number(count.dataset.i)].n });
      if (game.result) {
        toStart();
        placeHog(true);
      }
      render();
      $(`#cd-program .cd-count[data-i="${count.dataset.i}"]`)?.focus();
      return;
    }
    const slot = e.target.closest('.cd-slot');
    if (slot) {
      tap();
      game.cursor = { loop: Number(slot.dataset.loop) };
      render();
      $(`#cd-program .cd-slot[data-loop="${slot.dataset.loop}"]`)?.focus();
      return;
    }
    const card = e.target.closest('.cd-card');
    if (card) {
      tap();
      const at = card.dataset.j !== undefined ? [Number(card.dataset.i), Number(card.dataset.j)] : [Number(card.dataset.i)];
      edited(removeAt(game.program, game.cursor, at));
      $('#cd-program .cd-slot.on')?.focus();
    }
  });

  $('#cd-box').addEventListener('click', (e) => {
    // a finger is handled on pointerup (a tap, or the end of a drag): the click that follows on that same button is
    // skipped, and so is any finger's click while a drag goes on. Every other click (the keyboard, a screen reader,
    // a switch) lays the card here.
    const b = e.target.closest('button');
    if (!b) return;
    const finger = e.detail !== 0;
    if (finger && drag) return;
    if (finger && fingerUp && fingerUp.el === b && e.timeStamp - fingerUp.at < 1000) {
      fingerUp = null;
      return;
    }
    if (b.id === 'cd-erase') erase();
    else if (b.classList.contains('cd-pick')) addKind(b.dataset.kind);
  });

  function erase() {
    if (!game || game.running || game.done || !game.program.length) return;
    tap();
    edited(eraseLast(game.program, game.cursor));
    if ($('#cd-erase').disabled) $('#cd-program .cd-slot.on')?.focus();
  }

  // a finger on a card of the box: a tap adds it where the next card goes, a drag puts it where it is let go
  $('#cd-box').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button');
    if (drag || !b || b.disabled || !game || game.running || game.done) return; // one finger at a time
    if (e.button !== undefined && e.button !== 0) return;
    drag = { el: b, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, ghost: null };
    b.setPointerCapture?.(e.pointerId);
    b.classList.add('pressed');
  });
  $('#cd-box').addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < DRAG_PX) return;
    if (drag.el.id === 'cd-erase') return; // the wis button is never dragged
    if (!drag.moved) {
      drag.moved = true;
      const g = document.createElement('div');
      g.className = `cd-ghost cd-card ${cardClass(drag.el.dataset.kind)}`;
      g.setAttribute('aria-hidden', 'true');
      g.innerHTML = face(drag.el.dataset.kind);
      document.body.appendChild(g);
      drag.ghost = g;
    }
    drag.ghost.style.left = `${e.clientX}px`;
    drag.ghost.style.top = `${e.clientY}px`;
    markDrop(dropTarget(e.clientX, e.clientY));
  });
  const endDrag = (e, cancel) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    dropDrag();
    if (cancel) return;
    fingerUp = { el: d.el, at: e.timeStamp };
    if (!d.moved) {
      // a tap (the finger let go on the card it went down on)
      const under = document.elementFromPoint?.(e.clientX, e.clientY);
      if (under && !d.el.contains(under) && under !== d.el) return;
      if (d.el.id === 'cd-erase') erase();
      else addKind(d.el.dataset.kind);
      return;
    }
    const target = dropTarget(e.clientX, e.clientY);
    if (target) dropKind(d.el.dataset.kind, target);
  };
  $('#cd-box').addEventListener('pointerup', (e) => endDrag(e, false));
  $('#cd-box').addEventListener('pointercancel', (e) => endDrag(e, true));
  $('#cd-box').addEventListener('lostpointercapture', (e) => {
    if (drag && e.pointerId === drag.id && e.target === drag.el) endDrag(e, true); // not a child handing its capture over
  });

  /** A drag that is going on stops: no card is laid, the ghost and the marks go. */
  function dropDrag() {
    if (!drag) return;
    drag.el.classList.remove('pressed');
    drag.ghost?.remove();
    drag = null;
    markDrop(null);
  }

  /** Where a card let go at (x, y) goes: { loop, index } inside the row, or null outside it. */
  function dropTarget(x, y) {
    const row = $('#cd-program');
    const r = row.getBoundingClientRect();
    const pad = 16; // a little room around the row
    if (x < r.left - pad || x > r.right + pad || y < r.top - pad || y > r.bottom + pad) return null;
    const under = document.elementFromPoint?.(x, y);
    const loopEl = under?.closest?.('#cd-program .cd-loop');
    if (loopEl) {
      const i = Number(loopEl.dataset.i);
      const card = under.closest('.cd-card');
      return { loop: i, index: card ? Number(card.dataset.j) : Infinity };
    }
    const card = under?.closest?.('#cd-program > .cd-card');
    if (card) {
      const b = card.getBoundingClientRect();
      const i = Number(card.dataset.i);
      return { loop: -1, index: x < b.left + b.width / 2 ? i : i + 1 };
    }
    return { loop: -1, index: Infinity };
  }

  function markDrop(target) {
    document.querySelectorAll('#cd-program .drop').forEach((el) => el.classList.remove('drop'));
    if (!target) return;
    const el = target.loop >= 0 ? $(`#cd-program .cd-loop[data-i="${target.loop}"]`) : $('#cd-program');
    el?.classList.add('drop');
  }

  // ---------- running ----------

  function clearTimers() {
    for (const id of timers) clearTimeout(id);
    timers = [];
  }

  function later(ms, fn) {
    const g = game;
    timers.push(
      setTimeout(() => {
        if (game === g) fn();
      }, ms),
    );
  }

  function stopRun() {
    clearTimers();
    if (game) {
      game.running = false;
      game.cur = null;
    }
  }

  $('#cd-run').addEventListener('click', () => {
    if (!game || game.done) return;
    tap();
    if (game.running) {
      stopRun();
      toStart();
      placeHog(true);
      setLine(null);
      render();
      return;
    }
    go();
  });

  function go() {
    sfx.unlock();
    toStart();
    placeHog(true);
    const result = run(game.board, game.program);
    if (result.end === 'empty') {
      setLine('codeer.why.empty');
      render();
      return;
    }
    game.running = true;
    setLine(null);
    render();
    result.steps.forEach((s, k) => later(STEP_MS * (k + 1) - STEP_MS / 2, () => step(s)));
    later(STEP_MS * result.steps.length + STEP_MS / 2, () => ended(result));
  }

  function step(s) {
    game.cur = { at: s.at, round: s.round };
    const side = s.face === 'L' || s.face === 'R' ? s.face : game.hog.side;
    game.hog = { r: s.r, c: s.c, face: s.face, side, mood: s.kind === 'jump' ? 'jump' : s.kind === 'look' ? 'look' : s.kind === 'stop' ? 'stop' : '' };
    if (s.apple !== undefined) {
      game.picked.add(s.apple);
      sfx.plink(1.2);
    } else if (s.kind === 'stop') sfx.boop();
    else sfx.plink(0.6);
    const el = $('#cd-board .cd-hog');
    if (el) {
      el.classList.remove('jump', 'look', 'stop');
      void el.offsetWidth;
      if (s.kind !== 'step') el.classList.add(s.kind);
    }
    placeHog();
    renderProgram();
    $('#cd-board').setAttribute('aria-label', boardLabel());
  }

  function ended(result) {
    game.running = false;
    game.cur = null;
    game.result = result;
    if (result.end === 'win') {
      finish();
      return;
    }
    game.misses++;
    game.stopAt = result.at;
    const many = game.board.apples.length > 1;
    if (hulp()) game.bump = bumpOf(result); // 'codeer-hulp': the orange star, and the short lines
    const why = missKey(game.set, game.program, { ...result, many }, hulp());
    const help = helpAfter(game.set, game.misses);
    if (help > game.help) {
      game.help = help; // the footprints, or the whole way: shown with the line, Egeltje stays where it stopped
      renderBoard();
      setLine(why, {}, help === 2 ? 'codeer.show' : hintKey());
    } else {
      placeBump();
      setLine(why);
    }
    render();
  }

  // acceptance only: the red marks of the 'test' flags of Mark's check of 22 Dec 2026 (release.js)
  markTest($('#cd-status'), HULP);
  markTest($('#cd-board'), 'egeltje-stekels');
  $('#cd-help').innerHTML = icon(BULB_PATH);
  $('#cd-help').addEventListener('click', () => {
    if (!game || game.done || game.help >= 2) return;
    tap();
    if (game.running) {
      stopRun();
      toStart();
    }
    game.help++;
    if (game.help >= 2) $('#cd-run').focus(); // the bulb rests now: the focus goes on, never to nothing
    game.asked = game.help; // help asked for counts for the stars; the footprints that come by themselves do not
    setLine(game.help === 2 ? 'codeer.show' : hintKey());
    renderBoard();
    render();
  });

  const hintKey = () => (hulp() ? 'codeer.oops.hint' : 'codeer.hint');

  function finish() {
    game.done = true;
    const g = game;
    const n = starsFor(g.misses, g.asked);
    store.recordStars(meta.id, g.id, n);
    g.hog.mood = 'happy';
    placeHog();
    $('#cd-board .cd-hog')?.classList.add('happy');
    sfx.chime();
    setLine(g.board.apples.length > 1 ? 'codeer.winTextMany' : 'codeer.winText');
    render();
    const buttons = [];
    let text = t(g.board.apples.length > 1 ? 'codeer.winTextMany' : 'codeer.winText');
    const next = nextPuzzleId(g.id);
    if (next && !locked(next.split('-')[0])) buttons.push([t('codeer.next'), 'big primary', () => (shell.hideOverlay(), startPuzzle(next))]);
    else if (next) {
      text = `${text} ${t('codeer.lastFree')}`;
      buttons.push([t('codeer.more'), 'big primary', () => (shell.show('codeer-menu'), offer())]);
    }
    buttons.push([t('codeer.again'), 'big secondary', () => (shell.hideOverlay(), startPuzzle(g.id))]);
    buttons.push([t('codeer.levels'), 'big secondary', () => shell.show('codeer-menu')]);
    later(reducedMotion() ? 300 : WIN_CARD_MS, () => {
      if (!onScreen('codeer')) return;
      shell.showOverlay({
        art: `<div class="cd-ov-end"><div class="cd-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</div><div class="cd-ov-hog">${hogPicture()}<svg viewBox="0 0 60 60" aria-hidden="true">${appleSvg(30, 32, 22)}</svg></div></div>`,
        title: t(`codeer.win${n}`),
        text,
        buttons,
      });
    });
  }

  function nextPuzzleId(id) {
    const [set, n] = id.split('-');
    if (Number(n) < PUZZLES_PER_SET) return `${set}-${Number(n) + 1}`;
    const k = SET_IDS.indexOf(set);
    return k >= 0 && k + 1 < SET_IDS.length ? `${SET_IDS[k + 1]}-1` : null;
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('codeer-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            id: game.id,
            set: game.set,
            n: game.n,
            rows: game.pz.rows.slice(),
            min: game.pz.min,
            slots: game.pz.slots,
            way: copyProgram(game.pz.way),
            program: copyProgram(game.program),
            text: programText(game.program),
            cursor: { ...game.cursor },
            misses: game.misses,
            help: game.help,
            asked: game.asked,
            running: game.running,
            done: game.done,
            end: game.result?.end || null,
            stopAt: game.stopAt,
            hog: { ...game.hog },
            picked: game.picked.size,
            line: game.line?.[0] || null,
          },
        start: (id) => startPuzzle(id),
        stars: () => stars(),
      };
    },
  };
}
