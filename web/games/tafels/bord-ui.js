// Tafelbord (Times board), the screen: a calm board game with the tables for two, against Bol or together. The rules
// are pure in bord.js; this file draws the board, the two strips with their arrows and the line under them.
//
// A turn: tap a number on one of the strips (that strip's arrow moves there), the sum of the two arrows shows
// ("3 × 4 = ?"), and the child taps its answer on the board: the sign goes there. A square that is not the answer
// only rests (dashed, quiet), the line says "3 × 4 is 3 groups of 4", and after a second miss the right square
// glows; a taken answer sends the arrow back with a friendly line. Never red, never a buzzer, no clock. Bol's turn
// comes after a short pause, one step at a time so a child can follow it (the arrow, then the square).
//
// Nothing is saved but `howSeen.bord` (the how-to card). An unfinished game is kept while the app stays open.
import { meta } from './meta.js';
import { BOARDS, GLOW_AFTER, newGame, movesOf, stuck, play, takeFree, computerMove, rng, indexOf } from './bord.js';
import { signSvg, arrowSvg } from './art.js';
import * as store from '../../js/storage.js';
import { newSeed } from '../../js/random.js';
import * as sfx from '../../js/audio.js';

const $ = (sel) => document.querySelector(sel);
const BOL_THINK_MS = 900; // Bol "picks a number": the arrow moves after this
const BOL_PUT_MS = 1000; // then its sign goes on the square
const WHO = ['blokje', 'bol'];

export function createBord(shell, { offer }) {
  const { t, tap } = shell;
  const x = () => t('tafels.times');
  const onScreen = () => $('#screen-tafels-bord').classList.contains('active');

  // { g (bord.js state), vs: 'bol' | 'samen', seed, plan: { marker, factor } | null, tried: [index], misses,
  //   note: { key, vars } | null (a line said, translated when shown), rand }
  let s = null;
  let plays = 0;
  let timer = null;

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  function later(ms, fn) {
    clearTimer();
    const token = plays;
    timer = setTimeout(() => {
      timer = null;
      if (token === plays && s && onScreen()) fn();
    }, ms);
  }

  const name = (p) => t(`tafels.bord.${WHO[p]}`);
  const childTurn = () => s && s.g.winner === null && (s.vs === 'samen' || s.g.turn === 0);
  /** The markers as they would stand with the planned move. */
  const shown = () => {
    const m = s.g.markers.slice();
    if (s.plan) m[s.plan.marker] = s.plan.factor;
    return m;
  };

  // ---------- start, leave, continue ----------

  function begin(boardId, vs, seed = newSeed()) {
    if (!BOARDS[boardId] || (!BOARDS[boardId].free && !shell.unlock.owned)) {
      offer();
      return;
    }
    plays++;
    clearTimer();
    s = { g: newGame(boardId, seed), vs: vs === 'samen' ? 'samen' : 'bol', seed, plan: null, tried: [], misses: 0, note: null, rand: rng(seed ^ 0x5bd1e995) };
    shell.show('tafels-bord');
    renderAll();
    const seen = store.loadGameOption(meta.id, 'howSeen', {}) || {};
    if (!seen.bord) {
      shell.showOverlay({
        art: `<span class="tb-ov">${signSvg('blokje')}${signSvg('bol')}</span>`,
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        title: t('tafels.bord.howTitle'),
        text: t('tafels.bord.how', { line: t(`tafels.bord.line${s.g.line}`) }),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...(store.loadGameOption(meta.id, 'howSeen', {}) || {}), bord: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  const running = () => !!(s && s.g.winner === null && (BOARDS[s.g.board].free || shell.unlock.owned));

  function resume() {
    if (!running()) return;
    shell.show('tafels-bord');
    renderAll();
    if (!childTurn()) bolTurn();
  }

  /** Off the board (the back button, any other screen): a waiting step is dropped and a line said is gone; a move
   *  of Bol's that was under way starts again on resume. The child's own planned move stays. */
  function pause() {
    plays++;
    clearTimer();
    if (!s) return;
    s.note = null;
    if (s.g.winner === null && s.vs === 'bol' && s.g.turn === 1) s.plan = null;
  }

  function leave() {
    pause();
    shell.hideOverlay();
    shell.show('tafels-menu');
  }

  /** The full version gone (a refund) while a big board waits: that game is not kept. */
  function onUnlockChange() {
    if (s && !BOARDS[s.g.board].free && !shell.unlock.owned) {
      plays++;
      clearTimer();
      s = null;
      if (onScreen()) shell.show('tafels-menu');
    }
  }

  $('#tafels-bord-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  function renderAll() {
    if (!s) return;
    $('#tb-sub').textContent = t('tafels.bord.head');
    $('#tb-title').textContent = t(`tafels.bord.${s.g.board}`);
    renderPlayers();
    renderSum();
    renderBoard();
    renderStrips();
    setStatus(statusNow());
  }

  function renderPlayers() {
    const box = $('#tb-players');
    box.textContent = '';
    box.setAttribute('aria-label', t('tafels.bord.players'));
    for (const p of [0, 1]) {
      const el = document.createElement('span');
      el.className = `tb-player${s.g.winner === null && s.g.turn === p ? ' now' : ''}`;
      el.dataset.player = WHO[p];
      el.innerHTML = signSvg(WHO[p]);
      const label = document.createElement('span');
      label.textContent = s.vs === 'bol' && p === 0 ? t('tafels.bord.you') : name(p);
      el.appendChild(label);
      box.appendChild(el);
    }
  }

  function renderSum() {
    const sum = $('#tb-sum');
    if (!s.plan) {
      // on the child's turn a hint where to begin; on Bol's turn the line under the board says what Bol does
      sum.textContent = childTurn() ? t('tafels.bord.sumNone') : '';
      sum.removeAttribute('aria-label');
      sum.classList.add('quiet');
      return;
    }
    const [a, b] = shown();
    sum.classList.remove('quiet');
    sum.textContent = t('tafels.bord.sum', { a, b, x: x() });
    sum.setAttribute('aria-label', t('tafels.bord.sumAria', { a, b }));
  }

  function renderBoard() {
    const box = $('#tb-board');
    box.textContent = '';
    box.setAttribute('aria-label', t('tafels.bord.board'));
    box.style.setProperty('--tb-cols', String(s.g.cols));
    box.dataset.board = s.g.board;
    const isStuck = childTurn() && !s.plan && stuck(s.g);
    const product = s.plan ? shown()[0] * shown()[1] : null;
    s.g.cells.forEach((n, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tb-cell';
      b.dataset.i = String(i);
      b.dataset.n = String(n);
      const own = s.g.owner[i];
      if (own !== null) {
        b.classList.add('owned');
        b.dataset.owner = WHO[own];
        b.innerHTML = `${signSvg(WHO[own])}<span class="tb-num">${n}</span>`;
        b.setAttribute('aria-label', t('tafels.bord.cellOf', { n, who: s.vs === 'bol' && own === 0 ? t('tafels.bord.you') : name(own) }));
      } else {
        b.innerHTML = `<span class="tb-num">${n}</span>`;
        b.setAttribute('aria-label', t('tafels.bord.cellFree', { n }));
        if (isStuck) b.classList.add('pickable');
      }
      if (s.tried.includes(i)) {
        b.classList.add('tried');
        b.setAttribute('aria-disabled', 'true');
      }
      if (product !== null && n === product && s.misses >= GLOW_AFTER) b.classList.add('glow');
      if (s.g.won && s.g.won.includes(i)) b.classList.add('won');
      if (s.g.last && s.g.last.index === i && s.g.winner === null) b.classList.add('last');
      b.addEventListener('click', () => {
        sfx.unlock();
        cell(i);
      });
      box.appendChild(b);
    });
  }

  function renderStrips() {
    const m = shown();
    const live = childTurn();
    for (const k of [0, 1]) {
      const box = $(`#tb-strip-${k}`);
      box.textContent = '';
      box.setAttribute('aria-label', t(`tafels.bord.strip${k}`));
      for (const v of BOARDS[s.g.board].factors) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'tb-factor';
        b.dataset.marker = String(k);
        b.dataset.factor = String(v);
        const here = m[k] === v;
        b.setAttribute('aria-pressed', String(here));
        b.innerHTML = `${here ? arrowSvg() : ''}<span class="tb-fnum">${v}</span>`;
        b.setAttribute('aria-label', here ? t('tafels.bord.factorHere', { n: v }) : t('tafels.bord.factor', { n: v }));
        if (!live) b.setAttribute('aria-disabled', 'true');
        b.addEventListener('click', () => {
          sfx.unlock();
          factor(k, v);
        });
        box.appendChild(b);
      }
      box.dataset.count = String(BOARDS[s.g.board].factors.length);
    }
  }

  function setStatus(text) {
    $('#tb-status').textContent = text;
  }

  /** A line for the status, kept as its key (so a new language shows it in that language) until the next step. */
  function say(key, vars = {}) {
    s.note = { key: `tafels.bord.${key}`, vars };
    return s.note;
  }

  /** After `ms`, the line `note` gives way to whose turn it is, unless something else was said since. */
  function fade(note, ms) {
    later(ms, () => {
      if (s.note !== note) return;
      s.note = null;
      setStatus(statusNow());
    });
  }

  function statusNow() {
    if (s.note) return t(s.note.key, { x: x(), ...s.note.vars });
    if (s.g.winner !== null) return '';
    if (!childTurn()) return t('tafels.bord.bolThinks');
    if (stuck(s.g) && !s.plan) return t('tafels.bord.stuck');
    if (s.plan) {
      const [a, b] = shown();
      if (s.misses >= GLOW_AFTER) return t('tafels.bord.glow');
      if (s.misses > 0) return t(a === 1 ? 'tafels.bord.notYet1' : 'tafels.bord.notYet', { a, b, x: x() });
      return t('tafels.bord.find', { a, b, x: x() });
    }
    return s.vs === 'bol' ? t('tafels.bord.yourTurn') : t('tafels.bord.turnOf', { who: name(s.g.turn) });
  }

  // ---------- the child's taps ----------

  function factor(k, v) {
    if (!childTurn()) return;
    tap();
    if (stuck(s.g)) {
      // no move of one arrow reaches a free square: the line says to pick a free square on the board
      s.plan = null;
      say('stuck');
      renderAll();
      return;
    }
    if (s.plan && s.plan.marker === k && s.plan.factor === v) return; // already there
    if (s.g.markers[k] === v) {
      // that arrow stands there: no move (a planned move of either arrow is taken back)
      s.plan = null;
      s.tried = [];
      s.misses = 0;
      say('same');
      renderAll();
      return;
    }
    s.plan = { marker: k, factor: v };
    s.tried = [];
    s.misses = 0;
    s.note = null;
    renderAll();
  }

  function cell(i) {
    if (!s || s.g.winner !== null || !childTurn()) return;
    if (s.tried.includes(i)) return;
    if (!s.plan) {
      if (stuck(s.g)) {
        const next = takeFree(s.g, i);
        if (!next) return; // a taken square: nothing happens, the line already says to pick a free one
        s.g = next;
        sfx.chime();
        afterMove('good', { a: next.markers[0], b: next.markers[1], n: next.cells[i] });
        return;
      }
      say('first');
      setStatus(statusNow());
      return;
    }
    const [a, b] = shown();
    const product = a * b;
    if (s.g.cells[i] !== product) {
      // not the answer: it rests (dashed, quiet); the second miss lights the right square
      s.misses += 1;
      s.tried.push(i);
      s.note = null;
      sfx.boop();
      renderBoard();
      setStatus(statusNow());
      return;
    }
    const next = play(s.g, s.plan.marker, s.plan.factor);
    if (!next) {
      // the right answer, but that square is taken: the arrow goes back, the child picks another number
      s.plan = null;
      s.tried = [];
      s.misses = 0;
      say('taken', { n: product });
      sfx.boop();
      renderAll();
      return;
    }
    s.g = next;
    sfx.chime();
    afterMove('good', { a, b, n: product });
  }

  /** After a move: the end card, or the next turn (Bol's after a pause, or the other child's). */
  function afterMove(key, vars) {
    s.plan = null;
    s.tried = [];
    s.misses = 0;
    const note = say(key, vars);
    renderAll();
    if (s.g.winner !== null) later(700, finish);
    else if (s.vs === 'bol' && s.g.turn === 1) bolTurn();
    else fade(note, 1200);
  }

  // ---------- Bol's turn ----------

  function bolTurn() {
    later(BOL_THINK_MS, () => {
      const mv = computerMove(s.g, s.rand);
      if (!mv) return;
      if (mv.free !== undefined) {
        const next = takeFree(s.g, mv.free);
        if (!next) return;
        s.g = next;
        sfx.boop();
        const note = say('bolFree', { n: next.cells[mv.free] });
        renderAll();
        if (s.g.winner !== null) later(900, finish);
        else fade(note, BOL_PUT_MS);
        return;
      }
      // first the arrow moves and the sum shows ("Bol kiest een getal …"), then the sign goes on the square
      s.plan = { marker: mv.marker, factor: mv.factor };
      const [a, b] = shown();
      s.note = null;
      renderAll();
      later(BOL_PUT_MS, () => {
        const next = play(s.g, mv.marker, mv.factor);
        s.plan = null;
        if (!next) return;
        s.g = next;
        sfx.boop();
        const note = say('bolPut', { a, b, n: a * b });
        renderAll();
        if (s.g.winner !== null) later(900, finish);
        else fade(note, 1400);
      });
    });
  }

  // ---------- the end ----------

  function finish() {
    const g = s.g;
    const vs = s.vs;
    let title;
    let text;
    if (g.winner === 'draw') {
      title = t('tafels.bord.draw');
      text = t('tafels.bord.drawText');
    } else if (vs === 'bol') {
      title = g.winner === 0 ? t('tafels.bord.youWin') : t('tafels.bord.bolWins');
      text = g.winner === 0 ? t('tafels.bord.youWinText', { line: t(`tafels.bord.line${g.line}`) }) : t('tafels.bord.bolWinsText');
    } else {
      title = t('tafels.bord.whoWins', { who: name(g.winner) });
      text = t('tafels.bord.whoWinsText');
    }
    sfx.chime();
    const art = g.winner === 'draw' ? `${signSvg('blokje')}${signSvg('bol')}` : signSvg(WHO[g.winner]);
    const buttons = [[t('tafels.bord.again'), 'big primary', () => (shell.hideOverlay(), begin(g.board, vs))]];
    if (!shell.unlock.owned && BOARDS[g.board].free) {
      text = `${text} ${t('tafelbord.lastFree')}`;
      buttons.push([t('tafelbord.more'), 'big secondary', () => (shell.show('tafels-menu'), offer())]);
    }
    buttons.push([t('tafels.bord.toMenu'), 'big secondary', () => shell.show('tafels-menu')]);
    shell.showOverlay({ art: `<span class="tb-ov">${art}</span>`, title, text, buttons });
  }

  return {
    begin,
    resume,
    leave,
    running,
    onUnlockChange,
    onLangChange() {
      if (s && onScreen()) renderAll();
    },
    onShow(name) {
      if (name !== 'tafels-bord') pause();
    },
    testHook: {
      state: () =>
        s && {
          board: s.g.board,
          vs: s.vs,
          cells: s.g.cells.slice(),
          owner: s.g.owner.slice(),
          markers: s.g.markers.slice(),
          turn: s.g.turn,
          winner: s.g.winner,
          plan: s.plan && { ...s.plan },
          misses: s.misses,
          moves: movesOf(s.g).map((m) => ({ ...m })),
          stuck: stuck(s.g),
        },
      /** A board with a fixed seed (the smoke test plays it by real taps). */
      start: (boardId, vs, seed = 7) => begin(boardId, vs, seed),
      indexOf: (n) => (s ? indexOf(s.g, n) : -1),
    },
  };
}
