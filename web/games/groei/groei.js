// Groeitegels (Grow Tiles): a calm sliding board. A swipe (or a big arrow button, or an arrow key) slides every tile
// that way; two tiles of the same stage that meet become one tile of the next stage. 3-5 plays on 3 by 3 with dots
// that grow (1, 2, 4, 8: a pebble, a leaf, a bud, a flower) and can never get stuck (rules.js); 6-7 and 8-10 play on
// 4 by 4 with numbers up to 64 and 256. Every slide can be taken back (Stap terug, as often as you like); when the
// board is full from 6, a calm card offers Stap terug (glowing) or Opnieuw, never an end. No timers, no score, no
// voice; the sounds are the shell's. Stars count only the steps taken back from 6 (3-5 always three).
//
// Vrij spelen (Mark, 19 Dec 2026: "moet ook een vrije modus hebben die oneindig doorgaat"): 4 by 4 with numbers, no
// goal and no stars, never stuck (rules.js), so it goes on as long as the child likes; at the top the biggest tile.
//
// Saved (games.groei): boards finished per age (`random`, through recordRandomSolved), the how-to cards seen
// (`howSeen`) and the last age (`lastAge`; Vrij spelen is never one). Nothing of Vrij spelen's board is saved. The
// board in hand is kept while the app stays open ("keep playing").
import { meta } from './meta.js';
import { TIERS, TIER_IDS, FREE_ID, DIRS, valueOf, starsFor, newGame, move, movesNow, stuck, hint, best } from './rules.js';
import { tileSvgOf, emptySvg, arrowSvg, undoSvg, ageArt, howSvg } from './art.js';
import * as store from '../../js/storage.js';
import { newSeed } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, optionCard } from '../../js/menu.js';
import { uiScale } from '../../js/groot.js';
import { tagAges } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const SAY_MS = 2200;
const SWIPE_PX = 24; // a finger that travels this far is a swipe
const GAP = 8; // px between two squares
const MAX_CELL = 110;
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

export function createGroei(shell) {
  const { t, tap } = shell;
  const solved = () => store.loadRandomSolved(meta.id);
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const lastAge = () => {
    const v = store.loadGameOption(meta.id, 'lastAge', 'a3');
    return TIER_IDS.includes(v) ? v : 'a3';
  };
  const locked = (age) => meta.isLocked({ age }, shell.unlock.owned);
  const endless = (age) => !!TIERS[age]?.endless;
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  const still = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // { age, st, hist (the states before, for Stap terug), undos, n }
  let game = null;
  let cell = 60;
  let sayTimer = null;
  let swipe = null; // { id, x, y }

  shell.unlock.onChange(() => {
    if (onScreen('groei-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'groei-menu') renderMenu();
    if (name === 'groei') layout();
    else swipe = null;
  });
  shell.onLangChange(() => {
    if (onScreen('groei-menu')) renderMenu();
    if (game) render(null, true);
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('groei')) layout();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#groei-menu');
    box.textContent = '';
    if (game && !game.st.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'groei-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('groei.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('groei');
        render(null, true);
      });
      box.appendChild(cont);
    }
    box.appendChild(menuHead(t('groei.pick')));
    const row = document.createElement('div');
    row.className = 'option-row';
    const done = solved();
    const last = lastAge();
    for (const age of TIER_IDS) {
      const isLocked = locked(age);
      const n = done[age] || 0;
      const card = optionCard({
        art: ageArt(age),
        title: t(`groei.age.${age}`),
        sub: t(`groei.sub.${age}`),
        age: !isLocked && n ? t('groei.solved', { n }) : '',
        locked: isLocked,
        cls: `wide gr-age${!isLocked && age === last ? ' lead' : ''}`,
        label: isLocked ? t('groei.lockedAria', { age: t(`groei.age.${age}`) }) : '', // a free card is named by its words
      });
      card.dataset.age = age;
      tagAges({ a3: '3-5', a6: '6-7', a8: '8-10' }[age], card); // Leeftijden (ages.js): an age outside a parent's ages hides
      card.addEventListener('click', () => {
        tap();
        if (locked(age)) shell.offerUnlock(t('groei.lockedLead'));
        else begin(age, newSeed());
      });
      row.appendChild(card);
    }
    box.appendChild(row);
    // Vrij spelen: one board that goes on for ever
    box.appendChild(menuHead(t('groei.freeHead')));
    const freeRow = document.createElement('div');
    freeRow.className = 'option-row';
    const free = optionCard({
      art: ageArt(FREE_ID),
      title: t('groei.age.vrij'),
      sub: t('groei.sub.vrij'),
      locked: locked(FREE_ID),
      cls: 'wide gr-age gr-free',
      label: locked(FREE_ID) ? t('groei.lockedAria', { age: t('groei.age.vrij') }) : '',
    });
    free.dataset.age = FREE_ID;
    free.addEventListener('click', () => {
      tap();
      if (locked(FREE_ID)) shell.offerUnlock(t('groei.lockedLead'));
      else begin(FREE_ID, newSeed());
    });
    freeRow.appendChild(free);
    box.appendChild(freeRow);
    foldLocked(box);
  }

  $('#groei-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- a board ----------

  function begin(age, seed) {
    if (!TIERS[age]) return;
    if (locked(age)) {
      shell.offerUnlock(t('groei.lockedLead'));
      return;
    }
    if (!endless(age) && store.loadGameOption(meta.id, 'lastAge', null) !== age) store.saveGameOption(meta.id, 'lastAge', age);
    clearTimeout(sayTimer);
    sayTimer = null;
    game = { age, st: newGame(age, seed >>> 0), hist: [], undos: 0, n: (solved()[age] || 0) + 1 };
    shell.hideOverlay();
    shell.show('groei');
    buildBoard();
    render(null, true);
    layout();
    const kind = age === 'a3' ? 'a3' : endless(age) ? FREE_ID : 'a6';
    if (!seenHow()[kind]) {
      shell.showOverlay({
        art: howSvg(age === 'a3'),
        title: t('groei.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t(`groei.how.${kind}`),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [kind]: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function leave() {
    swipe = null;
    shell.hideOverlay();
    shell.show('groei-menu');
  }
  $('#groei-back').addEventListener('click', () => {
    tap();
    leave();
  });
  $('#groei-new').addEventListener('click', () => {
    tap();
    if (game) begin(game.age, newSeed());
  });

  // The arrows and Stap terug act on pointerup (a tap right after a swipe on the board can lose its click on a
  // phone); the click that follows a handled pointerup on the same button is skipped, a click without a pointer
  // (the keyboard, a switch) always acts.
  let lastUp = null; // { el, at }
  let downOn = null; // the button a finger went down on: a press counts only where it started
  function button(el, fn) {
    el.addEventListener('pointerdown', () => (downOn = el));
    el.addEventListener('pointerup', (e) => {
      const started = downOn === el;
      downOn = null;
      if (!started || (e.button ?? 0) > 0 || el.disabled) return;
      const r = el.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      lastUp = { el, at: e.timeStamp };
      tap();
      fn();
    });
    el.addEventListener('click', (e) => {
      if (e.detail > 0 && lastUp && lastUp.el === el && e.timeStamp - lastUp.at < 1000) {
        lastUp = null;
        return;
      }
      tap();
      fn();
    });
  }
  for (const b of document.querySelectorAll('#gr-pad [data-dir]')) {
    b.innerHTML = arrowSvg(b.dataset.dir);
    button(b, () => slide(b.dataset.dir));
  }
  $('#gr-undo .gr-undo-art').innerHTML = undoSvg();
  button($('#gr-undo'), () => undo());

  // ---------- drawing ----------

  function buildBoard() {
    const board = $('#gr-board');
    board.textContent = '';
    const n = game.st.size;
    board.style.setProperty('--gr-n', String(n));
    for (let i = 0; i < n * n; i++) {
      const sq = document.createElement('span');
      sq.className = 'gr-sq';
      sq.setAttribute('aria-hidden', 'true');
      sq.innerHTML = `<svg viewBox="0 0 100 100">${emptySvg()}</svg>`;
      board.appendChild(sq);
    }
  }

  const xy = (i) => {
    const n = game.st.size;
    return [GAP + (i % n) * (cell + GAP), GAP + Math.floor(i / n) * (cell + GAP)];
  };
  const place = (el, i) => {
    const [x, y] = xy(i);
    el.style.transform = `translate(${x}px, ${y}px)`;
  };

  /** Draw the board as the state says. `anim`: the last slide's moves, merges and new tile, so tiles glide. */
  function render(anim, fresh = false) {
    if (!game) return;
    const { st } = game;
    const pips = TIERS[game.age].pips;
    const board = $('#gr-board');
    const els = new Map([...board.querySelectorAll('.gr-tile:not(.gr-gone)')].map((e) => [Number(e.dataset.id), e]));
    const keep = new Set();
    const squares = board.querySelectorAll('.gr-sq');
    squares.forEach((sq, i) => place(sq, i));
    // the tiles that merged into another glide onto it and go
    if (anim && !fresh) {
      for (const m of anim.merges) {
        const el = els.get(m.gone);
        if (!el) continue;
        els.delete(m.gone);
        el.classList.add('gr-gone');
        place(el, m.to);
        const drop = () => el.remove();
        if (still()) drop();
        else setTimeout(drop, 170);
      }
    }
    st.cells.forEach((c, i) => {
      if (!c) return;
      keep.add(c.id);
      let el = els.get(c.id);
      if (!el) {
        el = document.createElement('span');
        el.className = 'gr-tile';
        el.dataset.id = String(c.id);
        el.setAttribute('aria-hidden', 'true');
        board.appendChild(el);
        place(el, i);
        if (anim && i === anim.at && !fresh) el.classList.add('gr-new');
      }
      if (el.dataset.s !== String(c.s) || el.dataset.pips !== String(pips)) {
        const grew = el.dataset.s && Number(el.dataset.s) < c.s;
        el.dataset.s = String(c.s);
        el.dataset.pips = String(pips);
        el.innerHTML = `<svg viewBox="0 0 100 100">${tileSvgOf(c.s, pips)}</svg>`;
        if (grew && !fresh) {
          el.classList.remove('gr-pop');
          void el.offsetWidth;
          el.classList.add('gr-pop');
        }
      }
      el.dataset.i = String(i);
      place(el, i);
    });
    for (const [id, el] of els) if (!keep.has(id)) el.remove();
    board.setAttribute('aria-label', describe());
    if (endless(game.age)) {
      // no goal: the biggest tile so far, beside Omhoog where the goal is
      const top = best(st);
      $('#gr-goal-art').innerHTML = `<svg viewBox="0 0 100 100">${tileSvgOf(top, false)}</svg>`;
      $('#gr-goal-text').textContent = t('groei.best');
      $('#gr-goal').setAttribute('aria-label', t('groei.bestNum', { n: valueOf(top) }));
      $('#gr-sub').textContent = t('groei.sub.vrij');
      $('#gr-title').textContent = t('groei.age.vrij');
    } else {
      const goal = TIERS[game.age].goal;
      $('#gr-goal-art').innerHTML = `<svg viewBox="0 0 100 100">${tileSvgOf(goal, pips)}</svg>`;
      $('#gr-goal-text').textContent = t('groei.goal');
      $('#gr-goal').setAttribute('aria-label', pips ? t('groei.goalDots', { n: valueOf(goal) }) : t('groei.goalNum', { n: valueOf(goal) }));
      $('#gr-sub').textContent = t(`groei.age.${game.age}`);
      $('#gr-title').textContent = t('groei.title', { n: game.n });
    }
    $('#screen-groei').dataset.age = game.age;
    for (const b of document.querySelectorAll('#gr-pad [data-dir]')) b.setAttribute('aria-label', t(`groei.dir.${b.dataset.dir}`));
    $('#gr-undo').setAttribute('aria-label', t('groei.undo'));
    $('#gr-undo').disabled = !game.hist.length || st.done;
    $('#gr-undo').classList.toggle('gr-glow', stuck(st));
    if (!sayTimer) renderLead();
  }

  /** The board in words, row by row (for a screen reader). */
  function describe() {
    const { st } = game;
    const pips = TIERS[game.age].pips;
    const rows = [];
    for (let r = 0; r < st.size; r++) {
      const cells = [];
      for (let c = 0; c < st.size; c++) {
        const tile = st.cells[r * st.size + c];
        if (!tile) cells.push(t('groei.cell.empty'));
        else if (pips) cells.push(tile.s === 1 ? t('groei.cell.dot') : t('groei.cell.dots', { n: valueOf(tile.s) }));
        else cells.push(t('groei.cell.num', { n: valueOf(tile.s) }));
      }
      rows.push(t('groei.row', { r: r + 1, cells: cells.join(', ') }));
    }
    return `${t('groei.board')}. ${rows.join('. ')}.`;
  }

  function renderLead() {
    $('#gr-status').textContent = t('groei.lead');
    $('#gr-status').classList.remove('said');
  }

  function say(text) {
    $('#gr-status').textContent = text;
    $('#gr-status').classList.add('said');
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => {
      sayTimer = null;
      if (game) renderLead();
    }, SAY_MS);
  }

  /** The board as big as fits (each square up to MAX_CELL px). */
  function layout() {
    if (!game) return;
    const box = $('#gr-boardbox');
    const w = box.clientWidth - 4;
    const h = box.clientHeight - 4;
    if (w <= 0 || h <= 0) return;
    const n = game.st.size;
    const side = Math.min(w, h);
    cell = Math.max(40, Math.min(MAX_CELL * uiScale(), Math.floor((side - GAP * (n + 1)) / n)));
    const board = $('#gr-board');
    board.style.setProperty('--gr-cell', `${cell}px`);
    board.style.width = `${cell * n + GAP * (n + 1)}px`;
    board.style.height = `${cell * n + GAP * (n + 1)}px`;
    board.classList.add('gr-still'); // no glide while the board changes size
    render(null, true);
    void board.offsetWidth;
    board.classList.remove('gr-still');
  }

  // ---------- what a slide does ----------

  const playing = () => game && !game.st.done && onScreen('groei') && !overlayUp();

  function slide(dir) {
    if (!playing() || !DIRS.includes(dir)) return;
    sfx.unlock();
    const r = move(game.st, dir);
    if (!r.moved) {
      say(t('groei.noMove'));
      return;
    }
    game.hist.push(game.st);
    game.st = r.st;
    if (r.merges.length) {
      const top = Math.max(...r.merges.map((m) => m.s));
      sfx.plink(Math.min(1, 0.5 + top * 0.06));
      say(TIERS[game.age].pips ? t('groei.grewDots', { n: valueOf(top) }) : t('groei.grewNum', { n: valueOf(top) }));
    } else sfx.click();
    render(r);
    if (game.st.done) finish();
    else if (stuck(game.st)) full();
  }

  function undo() {
    if (!game || !game.hist.length || game.st.done) return;
    shell.hideOverlay();
    game.st = game.hist.pop();
    game.undos++;
    render(null, true);
    say(t('groei.undone'));
  }

  /** From 6 the board can fill up: a calm card, Stap terug first (it glows on the screen too), or a new board. */
  function full() {
    const age = game.age;
    shell.showOverlay({
      title: t('groei.fullTitle'),
      text: t('groei.fullText'),
      buttons: [
        [t('groei.undo'), 'big primary', () => undo()],
        [t('groei.again'), 'big secondary', () => begin(age, newSeed())],
      ],
    });
  }

  // a swipe on the board (or anywhere in its box)
  const box = $('#gr-boardbox');
  box.addEventListener('pointerdown', (e) => {
    if (!playing() || (e.button ?? 0) > 0) return;
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
    downOn = null;
    try {
      box.setPointerCapture(e.pointerId); // a swipe that ends over an arrow is still the board's, never the arrow's
    } catch {
      // the pointer is already gone
    }
  });
  box.addEventListener('lostpointercapture', (e) => {
    if (swipe && swipe.id === e.pointerId && !swipe.up) swipe = null;
  });
  box.addEventListener('pointerup', (e) => {
    if (!swipe || swipe.id !== e.pointerId) return;
    swipe.up = true;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    swipe = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
    slide(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  });
  box.addEventListener('pointercancel', () => (swipe = null));
  document.addEventListener('keydown', (e) => {
    const dir = KEYS[e.key];
    if (!dir || !playing() || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    slide(dir);
  });

  // ---------- the end ----------

  function finish() {
    swipe = null;
    const n = store.recordRandomSolved(meta.id, game.age);
    const stars = starsFor(game.age, game.undos);
    const age = game.age;
    const goal = valueOf(TIERS[age].goal);
    const pips = TIERS[age].pips;
    sfx.chime();
    setTimeout(() => {
      if (!game || !game.st.done || !onScreen('groei')) return;
      shell.showOverlay({
        art: [0, 1, 2].map((k) => `<svg class="star ${k < stars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
        title: t(`groei.win${stars}`),
        text: pips ? t('groei.winDots', { n }) : t('groei.winNum', { goal, n }),
        buttons: [
          [t('groei.nextBoard'), 'big primary', () => begin(age, newSeed())],
          [t('groei.toMenu'), 'big secondary', () => shell.show('groei-menu')],
        ],
      });
    }, 700);
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('groei-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            age: game.age,
            size: game.st.size,
            stages: game.st.cells.map((c) => (c ? c.s : 0)),
            done: game.st.done,
            stuck: stuck(game.st),
            undos: game.undos,
            steps: game.hist.length,
            slides: game.st.slides,
            n: game.n,
            best: best(game.st),
            cell,
          },
        start: (age, seed) => {
          if (locked(age)) return false;
          begin(age, seed >>> 0);
          return true;
        },
        /** The helper's slide now (or null). */
        hint: () => (game ? hint(game.st) : null),
        /** The slides that would move something now. */
        moves: () => (game ? movesNow(game.st) : []),
        /** A board of these stages (0 empty), for the tests only (the hook exists only with ?test). */
        setBoard: (stages) => {
          if (!game) return false;
          let id = game.st.nextId;
          const cells = Object.freeze(stages.map((s) => (s ? { id: id++, s } : null)));
          game.hist.push(game.st);
          game.st = Object.freeze({ ...game.st, cells, nextId: id });
          render(null, true);
          if (stuck(game.st)) full();
          return true;
        },
        /** The middle of the board on screen. */
        centre: () => {
          const r = $('#gr-board').getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2, r.width];
        },
        solved: () => solved(),
      };
    },
  };
}
