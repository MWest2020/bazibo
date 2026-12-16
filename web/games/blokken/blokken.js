// Blokkenregen (Block Rain): chunky shapes fall slowly into a narrow well; a tap turns the shape, a
// swipe sideways slides it, a swipe down drops it (the four buttons under the well and the arrow keys
// do the same). A full row floats away; a round is a number of rows per age. Nothing is ever lost:
// when a new shape has no room the well gently empties and play goes on (rules.js `lock`). The fall
// is FALL_MS a row for every age and never speeds up; it stops whenever the well is not in view (a
// card, the menu, the app in the background). No voice; the sounds are the shell's.
//
// Saved (games.blokken): rounds finished per age (`random`, through recordRandomSolved), the how-to
// card seen (`howSeen`) and the last age (`lastAge`). The round in hand is kept while the app stays
// open ("keep playing").
import { meta } from './meta.js';
import { AGES, AGE_IDS, FALL_MS, SHAPE_IDS, starsFor, newGame, move, rotate, landingY, tick, drop, squares, bestPlacement, cellsOf } from './rules.js';
import { U, wellSvg, boardSvg, pieceSvg, ghostSvg, shapeSvg, ageArt, howSvg, PAD_ICONS } from './art.js';
import * as store from '../../js/storage.js';
import { newSeed } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, optionCard } from '../../js/menu.js';
import { uiScale } from '../../js/groot.js';
import { tagAges } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const MIN_CELL = 22;
const MAX_CELL = 72;
const POP_MS = 420; // a full row floating away
const EMPTY_MS = 1100; // the whole well emptying
const SAY_MS = 1800;
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function createBlokken(shell) {
  const { t, tap } = shell;
  const solved = () => store.loadRandomSolved(meta.id);
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const lastAge = () => {
    const v = store.loadGameOption(meta.id, 'lastAge', 'a3');
    return AGE_IDS.includes(v) ? v : 'a3';
  };
  const locked = (age) => meta.isLocked({ age }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;

  // { age, st (rules state), n (its number in the HUD), busy (an animation runs), said (a line) }
  let game = null;
  let plays = 0; // counts rounds started, so a late timer never acts on a newer one
  let fallTimer = null;
  let busyTimer = null;
  let sayTimer = null;
  let cell = MIN_CELL;
  let drag = null;

  shell.unlock.onChange(() => {
    if (onScreen('blokken-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'blokken-menu') renderMenu();
    if (name === 'blokken') {
      layout();
      schedule();
    } else {
      stopFall();
      drag = null;
    }
  });
  shell.onLangChange(() => {
    if (onScreen('blokken-menu')) renderMenu();
    if (game) renderTexts();
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('blokken')) layout();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopFall();
    else schedule();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#blokken-menu');
    box.textContent = '';
    if (game && !game.st.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'blokken-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('blokken.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    box.appendChild(menuHead(t('blokken.pick')));
    const row = document.createElement('div');
    row.className = 'option-row';
    const done = solved();
    const last = lastAge();
    for (const age of AGE_IDS) {
      const isLocked = locked(age);
      const n = done[age] || 0;
      const card = optionCard({
        art: ageArt(age),
        title: t(`blokken.age.${age}`),
        sub: t(`blokken.sub.${age}`),
        age: !isLocked && n ? t('blokken.solved', { n }) : '',
        locked: isLocked,
        cls: `wide bk-age${!isLocked && age === last ? ' lead' : ''}`,
        label: isLocked ? t('blokken.lockedAria', { age: t(`blokken.age.${age}`) }) : t('blokken.cardAria', { age: t(`blokken.age.${age}`), sub: t(`blokken.sub.${age}`), n }),
      });
      card.dataset.age = age;
      tagAges({ a3: '3-5', a6: '6-7', a8: '8-10' }[age], card); // Leeftijden (ages.js): an age outside a parent's ages hides
      card.addEventListener('click', () => {
        tap();
        sfx.unlock();
        if (locked(age)) shell.offerUnlock(t('blokken.lockedLead'));
        else begin(age, newSeed());
      });
      row.appendChild(card);
    }
    box.appendChild(row);
    foldLocked(box);
  }

  $('#blokken-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- a round ----------

  function begin(age, seed) {
    if (!AGES[age]) return;
    if (locked(age)) {
      shell.offerUnlock(t('blokken.lockedLead'));
      return;
    }
    plays++;
    stopFall();
    clearTimeout(busyTimer);
    clearTimeout(sayTimer);
    sayTimer = null;
    if (store.loadGameOption(meta.id, 'lastAge', null) !== age) store.saveGameOption(meta.id, 'lastAge', age);
    game = { age, st: newGame(age, seed >>> 0), n: (solved()[age] || 0) + 1, busy: false, seed };
    drag = null;
    shell.show('blokken');
    $('#bk-well').setAttribute('viewBox', `0 0 ${game.st.w * U} ${game.st.h * U}`);
    $('#bk-base').innerHTML = wellSvg(game.st.w, game.st.h);
    render();
    layout();
    if (!seenHow()[age]) {
      shell.showOverlay({
        art: howSvg(),
        title: t('blokken.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t('blokken.how'),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [age]: true });
              shell.hideOverlay();
              schedule();
            },
          ],
        ],
      });
    }
    schedule();
  }

  function resume() {
    if (!game || game.st.done) return;
    shell.show('blokken');
    render();
  }

  /** Android back and the menu button: to the menu, the round is kept ("keep playing"). */
  function leave() {
    stopFall();
    drag = null;
    shell.hideOverlay();
    shell.show('blokken-menu');
  }
  $('#blokken-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- the fall ----------

  const playing = () => game && !game.st.done && !game.busy && onScreen('blokken') && !overlayUp() && !document.hidden;

  function stopFall() {
    clearTimeout(fallTimer);
    fallTimer = null;
  }

  /** The next row of the fall, FALL_MS from now (only while the well is in view). */
  function schedule() {
    stopFall();
    if (!playing()) return;
    const token = plays;
    fallTimer = setTimeout(() => {
      fallTimer = null;
      if (token !== plays || !playing()) return;
      const r = tick(game.st);
      if (r.locked) landed(r);
      else {
        game.st = r.st;
        render();
        schedule();
      }
    }, FALL_MS);
  }

  /** The board as it was the moment the piece stopped (before full rows float away). */
  function withPiece(st) {
    const b = st.board.slice();
    for (const i of squares(st, st.piece) || []) b[i] = SHAPE_IDS.indexOf(st.piece.kind) + 1;
    return b;
  }

  /** After a piece stopped: rows float away, or the well empties, then the next shape comes. */
  function landed({ st, cleared, emptied }, before = null) {
    const token = plays;
    const prev = before || game.st;
    const stopped = withPiece(prev);
    game.st = st;
    if (!cleared.length && !emptied) {
      sfx.thud(0.5);
      render();
      if (st.done) finish();
      else schedule();
      return;
    }
    // show the stopped board with the full rows (or everything) floating away, then the new one
    game.busy = true;
    const marks = {};
    if (emptied) marks.all = 'bk-float';
    for (const y of cleared) marks[y] = 'bk-pop';
    $('#bk-blocks').innerHTML = boardSvg(stopped, prev.w, marks);
    $('#bk-piece').innerHTML = '';
    $('#bk-ghost').innerHTML = '';
    if (cleared.length) {
      sfx.chime();
      say(cleared.length > 1 ? t('blokken.clearedMany', { n: cleared.length }) : t('blokken.cleared'));
    }
    if (emptied) say(t('blokken.emptied'), EMPTY_MS + SAY_MS);
    renderDots();
    const ms = reduced() ? 120 : emptied ? EMPTY_MS : POP_MS;
    clearTimeout(busyTimer);
    busyTimer = setTimeout(() => {
      if (token !== plays || !game) return;
      game.busy = false;
      render();
      if (game.st.done) finish();
      else schedule();
    }, ms);
  }

  // ---------- drawing ----------

  function render() {
    if (!game) return;
    const { st } = game;
    $('#bk-blocks').innerHTML = boardSvg(st.board, st.w);
    $('#bk-ghost').innerHTML = st.piece ? ghostSvg(st.piece, landingY(st)) : '';
    $('#bk-piece').innerHTML = pieceSvg(st.piece);
    $('#bk-next').innerHTML = st.next && !st.done ? shapeSvg(st.next, { box: 4 }) : '';
    $('#screen-blokken').dataset.age = game.age;
    renderDots();
    renderTexts();
  }

  function renderDots() {
    const { st } = game;
    const dots = $('#bk-dots');
    let s = '';
    for (let k = 0; k < st.goal; k++) s += `<i class="${k < st.rows ? 'on' : ''}"></i>`;
    dots.innerHTML = s;
    dots.setAttribute('aria-label', t('blokken.rows', { done: Math.min(st.rows, st.goal), goal: st.goal }));
  }

  function renderTexts() {
    if (!game) return;
    $('#bk-sub').textContent = t(`blokken.age.${game.age}`);
    $('#bk-title').textContent = t('blokken.title', { n: game.n });
    $('#bk-next-label').textContent = t('blokken.next');
    $('#bk-well').setAttribute('aria-label', t('blokken.board'));
    for (const b of document.querySelectorAll('#bk-pad button')) b.setAttribute('aria-label', t(`blokken.${b.dataset.act}`));
    if (!sayTimer) $('#bk-status').textContent = t('blokken.lead');
  }

  function say(text, ms = SAY_MS) {
    $('#bk-status').textContent = text;
    $('#bk-status').classList.add('said');
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => {
      sayTimer = null;
      $('#bk-status').classList.remove('said');
      if (game) $('#bk-status').textContent = t('blokken.lead');
    }, ms);
  }

  /** The well as big as fits between the line above it and the buttons under it. */
  function layout() {
    if (!game) return;
    const box = $('#bk-wellbox');
    const w = box.clientWidth - 8;
    const h = box.clientHeight - 8;
    if (w <= 0 || h <= 0) return;
    const { st } = game;
    cell = Math.max(MIN_CELL, Math.min(MAX_CELL * uiScale(), Math.floor(Math.min(w / st.w, h / st.h))));
    $('#bk-well').style.width = `${cell * st.w}px`;
    $('#bk-well').style.height = `${cell * st.h}px`;
  }

  // ---------- what the child does ----------

  function act(kind) {
    if (!playing()) return false;
    const st = game.st;
    if (kind === 'left' || kind === 'right') {
      const next = move(st, kind === 'left' ? -1 : 1);
      if (next === st) return false;
      game.st = next;
      sfx.tick();
      render();
      return true;
    }
    if (kind === 'turn') {
      const next = rotate(st);
      if (next === st) {
        sfx.bounce();
        return false;
      }
      game.st = next;
      sfx.click();
      render();
      return true;
    }
    if (kind === 'drop') {
      stopFall();
      landed(drop(st), { ...st, piece: { ...st.piece, y: landingY(st) } }); // drawn where it landed
      return true;
    }
    return false;
  }

  // the buttons act when pressed (Chrome sends no click for the first touch after a swipe on the
  // well); the click that follows a press is eaten, a click without a press (the keyboard) acts
  let pressed = false;
  for (const b of document.querySelectorAll('#bk-pad button')) {
    b.innerHTML = PAD_ICONS[b.dataset.act];
    b.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      sfx.unlock();
      pressed = true;
      act(b.dataset.act);
    });
    b.addEventListener('click', () => {
      if (pressed) {
        pressed = false;
        return;
      }
      sfx.unlock();
      act(b.dataset.act);
    });
  }
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest?.('#bk-pad')) pressed = false;
  }, true);
  document.addEventListener('keydown', () => (pressed = false), true); // a key's click always acts

  // the finger on the well (and the space around it): a tap turns, a slide moves square by square,
  // a quick swipe down drops
  const wellbox = $('#bk-wellbox');
  wellbox.addEventListener('pointerdown', (e) => {
    if (!playing() || drag) return;
    e.preventDefault();
    sfx.unlock();
    wellbox.setPointerCapture?.(e.pointerId);
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, px: game.st.piece.x, moved: false, dropped: false, far: 0 };
  });
  wellbox.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || !playing()) return;
    e.preventDefault();
    const dx = (e.clientX - drag.x0) / cell;
    const dy = (e.clientY - drag.y0) / cell;
    drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0));
    if (!drag.dropped && dy > 1.6 && dy > 2 * Math.abs(dx)) {
      drag.dropped = true;
      act('drop');
      return;
    }
    if (drag.dropped) return;
    const want = drag.px + Math.round(dx);
    let guard = 0;
    while (game.st.piece && game.st.piece.x !== want && guard++ < 12) {
      if (!act(want < game.st.piece.x ? 'left' : 'right')) break;
      drag.moved = true;
    }
  });
  const lift = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    if (!d.moved && !d.dropped && d.far < Math.max(14, cell * 0.45)) act('turn');
  };
  // no scroll or fling ever starts on the well: a fling would eat the click of the next tap
  for (const type of ['touchstart', 'touchmove']) wellbox.addEventListener(type, (e) => e.cancelable && e.preventDefault(), { passive: false });
  wellbox.addEventListener('pointerup', lift);
  wellbox.addEventListener('pointercancel', () => (drag = null));

  document.addEventListener('keydown', (e) => {
    if (!playing()) return;
    const kind = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'turn', ArrowDown: 'drop', ' ': 'drop' }[e.key];
    if (!kind) return;
    e.preventDefault();
    act(kind);
  });

  // ---------- the end of a round ----------

  function finish() {
    stopFall();
    drag = null;
    const n = store.recordRandomSolved(meta.id, game.age);
    if (!onScreen('blokken')) return; // left during the last row: saved, no card over the menu
    const stars = starsFor(game.st.helps);
    const age = game.age;
    const goal = game.st.goal;
    sfx.win();
    shell.showOverlay({
      art: [0, 1, 2].map((k) => `<svg class="star ${k < stars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
      title: t(`blokken.win${stars}`),
      text: t('blokken.winText', { goal, n }),
      buttons: [
        [t('blokken.again'), 'big primary', () => (shell.hideOverlay(), begin(age, newSeed()))],
        [t('blokken.toMenu'), 'big secondary', () => shell.show('blokken-menu')],
      ],
    });
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('blokken-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            age: game.age,
            w: game.st.w,
            h: game.st.h,
            board: game.st.board.slice(),
            piece: game.st.piece && { ...game.st.piece, cells: cellsOf(game.st.piece.kind, game.st.piece.rot) },
            next: game.st.next,
            rows: game.st.rows,
            goal: game.st.goal,
            helps: game.st.helps,
            done: game.st.done,
            busy: game.busy,
            falling: !!fallTimer,
            landing: game.st.piece ? landingY(game.st) : null,
            cell,
            n: game.n,
          },
        start: (age, seed) => {
          if (locked(age)) return false;
          begin(age, seed >>> 0);
          return true;
        },
        /** Where a careful child would put the piece ({ rot, x }). */
        best: () => (game?.st.piece ? bestPlacement(game.st) : null),
        /** The middle of square (x, y) on screen (CSS px). */
        at: (x, y) => {
          const r = $('#bk-well').getBoundingClientRect();
          return [r.left + (x + 0.5) * (r.width / game.st.w), r.top + (y + 0.5) * (r.height / game.st.h)];
        },
        /** A full well (every row one short), so the next landing empties it: for the smoke test. */
        fill: () => {
          if (!game) return false;
          const { w, h } = game.st;
          const board = new Array(w * h).fill(0);
          for (let y = 0; y < h; y++) for (let x = 0; x < w - 1; x++) board[y * w + x] = 1 + (y % 3);
          board[0] = board[1] = 0; // room for a two in the top left corner, and nowhere else
          game.st = { ...game.st, board, piece: { kind: 'duo', rot: 0, x: 0, y: 0 } };
          render();
          return true;
        },
        solved: () => solved(),
      };
    },
  };
}
