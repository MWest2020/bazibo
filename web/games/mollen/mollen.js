// Mollentuin (Mole Garden): a calm logic garden. Little moles sleep under the lawn; the child lifts
// the grass where no mole sleeps, and every lifted square says how many moles sleep next to it (dots
// for 3-5, a number from 6). A sign marks a sleeping mole: hold a finger on the grass, or pick the
// sign tool. Lifting the grass over a mole only makes it peek out and yawn (a sign goes up, one star
// less); nothing explodes and nothing is lost. The garden is made after the first tap, which is
// always safe; every garden can be solved by looking (rules.js). No timers, no voice; the sounds are
// the shell's. Always finishable (Mark, 3 Dec 2026): a sign on grass without a mole only keeps the
// spade off; when every closed square has a sign and the garden is not done, the line says that one
// sign stands where no mole sleeps and to tap it away (rules.js `signsOnly`), and the signs glow.
//
// Saved (games.mollen): gardens finished per age (`random`, through recordRandomSolved), the how-to
// cards seen (`howSeen`) and the last age (`lastAge`). The garden in hand is kept while the app stays
// open ("keep playing").
import { meta } from './meta.js';
import { AGES, AGE_IDS, starsFor, makeGarden, newPlay, dig, toggleSign, safeStep, signsOnly } from './rules.js';
import { squareSvg, spadeSvg, toolSignSvg, ageArt, moleSvg, howSvg } from './art.js';
import * as store from '../../js/storage.js';
import { newSeed } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, optionCard } from '../../js/menu.js';
import { uiScale } from '../../js/groot.js';
import { tagAges } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const HOLD_MS = 700; // a finger held this long puts up a sign (long enough that a slow tap is a tap)
const SAY_MS = 2200;
const MIN_CELL = 32;
const MAX_CELL = 84;

export function createMollen(shell) {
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

  // { age, seed, g (the garden, null until the first tap), play, tool, n, peek (square peeking) }
  let game = null;
  let cell = MIN_CELL;
  let hold = null; // { id, i, timer, fired }
  let eat = false; // a tap was handled on pointerup: eat its click
  let sayTimer = null;
  let peekTimer = null;

  shell.unlock.onChange(() => {
    if (onScreen('mollen-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'mollen-menu') renderMenu();
    if (name === 'mollen') layout();
    else cancelHold();
  });
  shell.onLangChange(() => {
    if (onScreen('mollen-menu')) renderMenu();
    if (game) render();
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('mollen')) layout();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#mollen-menu');
    box.textContent = '';
    if (game && !game.play.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'mollen-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('mollen.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('mollen');
        render();
      });
      box.appendChild(cont);
    }
    box.appendChild(menuHead(t('mollen.pick')));
    const row = document.createElement('div');
    row.className = 'option-row';
    const done = solved();
    const last = lastAge();
    for (const age of AGE_IDS) {
      const isLocked = locked(age);
      const n = done[age] || 0;
      const card = optionCard({
        art: ageArt(age),
        title: t(`mollen.age.${age}`),
        sub: t(`mollen.sub.${age}`),
        age: !isLocked && n ? t('mollen.solved', { n }) : '',
        locked: isLocked,
        cls: `wide ml-age${!isLocked && age === last ? ' lead' : ''}`,
        label: isLocked ? t('mollen.lockedAria', { age: t(`mollen.age.${age}`) }) : t('mollen.cardAria', { age: t(`mollen.age.${age}`), sub: t(`mollen.sub.${age}`), n }),
      });
      card.dataset.age = age;
      tagAges({ a3: '3-5', a6: '6-7', a8: '8-10' }[age], card); // Leeftijden (ages.js): an age outside a parent's ages hides
      card.addEventListener('click', () => {
        tap();
        if (locked(age)) shell.offerUnlock(t('mollen.lockedLead'));
        else begin(age, newSeed());
      });
      row.appendChild(card);
    }
    box.appendChild(row);
    foldLocked(box);
  }

  $('#mollen-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- a garden ----------

  function begin(age, seed) {
    if (!AGES[age]) return;
    if (locked(age)) {
      shell.offerUnlock(t('mollen.lockedLead'));
      return;
    }
    const { w, h } = AGES[age];
    if (store.loadGameOption(meta.id, 'lastAge', null) !== age) store.saveGameOption(meta.id, 'lastAge', age);
    clearTimeout(sayTimer);
    clearTimeout(peekTimer);
    sayTimer = null;
    game = { age, seed: seed >>> 0, g: null, play: newPlay(w, h), tool: 'dig', n: (solved()[age] || 0) + 1, peek: -1, w, h };
    shell.show('mollen');
    buildBoard();
    render();
    layout();
    if (!seenHow()[age]) {
      shell.showOverlay({
        art: howSvg(),
        title: t('mollen.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t(`mollen.how.${age === 'a3' ? 'a3' : 'a6'}`),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [age]: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function leave() {
    cancelHold();
    shell.hideOverlay();
    shell.show('mollen-menu');
  }
  $('#mollen-back').addEventListener('click', () => {
    tap();
    leave();
  });
  $('#mollen-new').addEventListener('click', () => {
    tap();
    if (game) begin(game.age, newSeed());
  });

  // the two tools
  for (const b of document.querySelectorAll('#ml-tools button')) {
    b.querySelector('.ml-tool-art').innerHTML = b.dataset.tool === 'dig' ? spadeSvg() : toolSignSvg();
    b.addEventListener('click', () => {
      tap();
      if (!game) return;
      game.tool = b.dataset.tool;
      renderTools();
      if (!sayTimer) renderLead();
    });
  }

  // ---------- drawing ----------

  function buildBoard() {
    const board = $('#ml-board');
    board.textContent = '';
    board.style.setProperty('--ml-cols', String(game.w));
    for (let i = 0; i < game.w * game.h; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ml-sq';
      b.dataset.i = String(i);
      board.appendChild(b);
    }
  }

  function render() {
    if (!game) return;
    const { g, play } = game;
    const pips = AGES[game.age].pips;
    const won = play.done;
    const buttons = $('#ml-board').children;
    for (let i = 0; i < buttons.length; i++) {
      const b = buttons[i];
      const open = play.opened[i];
      const isMole = !!g?.moles[i];
      const mole = i === game.peek ? 'peek' : won && isMole ? 'asleep' : '';
      const key = `${open ? `o${g.counts[i]}` : 'g'}${play.signs[i] ? 's' : ''}${mole}`;
      if (b.dataset.k !== key) {
        b.dataset.k = key;
        b.innerHTML = squareSvg({ i, open, count: open ? g.counts[i] : 0, pips, sign: play.signs[i], mole });
        b.classList.toggle('open', open);
        b.classList.toggle('signed', play.signs[i] && !open);
        b.classList.toggle('peeked', play.peeks.includes(i)); // its sign stays: it never glows
      }
      const r = Math.floor(i / game.w) + 1;
      const c = (i % game.w) + 1;
      const label = mole ? t('mollen.sq.mole', { r, c }) : open ? t('mollen.sq.open', { n: g.counts[i], r, c }) : play.signs[i] ? t('mollen.sq.sign', { r, c }) : t('mollen.sq.grass', { r, c });
      b.setAttribute('aria-label', label);
      b.disabled = won;
    }
    $('#screen-mollen').dataset.age = game.age;
    $('#ml-board').classList.toggle('ml-signs-only', signsOnly(g, play));
    $('#ml-sub').textContent = t(`mollen.age.${game.age}`);
    $('#ml-title').textContent = t('mollen.title', { n: game.n });
    $('#ml-board').setAttribute('aria-label', t('mollen.board'));
    renderCount();
    renderTools();
    if (!sayTimer) renderLead();
  }

  function renderCount() {
    const n = AGES[game.age].moles;
    const signs = game.play.signs.filter(Boolean).length;
    let s = '';
    for (let k = 0; k < n; k++) s += `<i class="${k < signs ? 'on' : ''}"></i>`;
    const box = $('#ml-count');
    box.innerHTML = `<span class="ml-count-mole" aria-hidden="true"><svg viewBox="0 0 100 100">${moleSvg('asleep')}</svg></span><span class="ml-count-dots" aria-hidden="true">${s}</span>`;
    box.setAttribute('aria-label', t('mollen.count', { n }));
  }

  function renderTools() {
    for (const b of document.querySelectorAll('#ml-tools button')) {
      b.setAttribute('aria-pressed', String(game.tool === b.dataset.tool));
      b.querySelector('.ml-tool-name').textContent = t(`mollen.tool.${b.dataset.tool}`);
    }
  }

  function renderLead() {
    const stuck = signsOnly(game.g, game.play);
    $('#ml-status').textContent = t(stuck ? 'mollen.signsOnly' : game.tool === 'sign' ? 'mollen.leadSign' : 'mollen.lead');
    $('#ml-status').classList.remove('said');
  }

  function say(text) {
    $('#ml-status').textContent = text;
    $('#ml-status').classList.add('said');
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => {
      sayTimer = null;
      if (game) renderLead();
    }, SAY_MS);
  }

  /** The lawn as big as fits (each square MIN_CELL to MAX_CELL px). */
  function layout() {
    if (!game) return;
    const box = $('#ml-boardbox');
    const w = box.clientWidth - 4;
    const h = box.clientHeight - 4;
    if (w <= 0 || h <= 0) return;
    cell = Math.max(MIN_CELL, Math.min(MAX_CELL * uiScale(), Math.floor(Math.min(w / game.w, h / game.h))));
    $('#ml-board').style.setProperty('--ml-cell', `${cell}px`);
  }

  // ---------- what a tap does ----------

  const playing = () => game && !game.play.done && onScreen('mollen') && !overlayUp();

  function press(i, tool) {
    if (!playing()) return;
    if (tool === 'sign') {
      if (game.play.opened[i]) return;
      game.play = toggleSign(game.play, i);
      sfx.click();
      render();
      return;
    }
    if (game.play.opened[i]) return;
    if (game.play.signs[i]) {
      // the spade on a sign takes the sign away (a sign put up by mistake never blocks the garden);
      // a mole that peeked keeps its sign
      const before = game.play;
      game.play = toggleSign(game.play, i);
      if (game.play === before) sfx.boop();
      else {
        sfx.click();
        say(t('mollen.signGone'));
      }
      render();
      return;
    }
    if (!game.g) game.g = makeGarden(game.age, game.seed, i); // the first tap is always safe
    const r = dig(game.g, game.play, i);
    game.play = r.play;
    if (r.kind === 'peek') {
      game.peek = i;
      sfx.boop();
      say(t('mollen.peek'));
      clearTimeout(peekTimer);
      peekTimer = setTimeout(() => {
        if (!game || game.peek !== i) return;
        game.peek = -1;
        render();
      }, 1600);
    } else if (r.kind === 'open') sfx.plink(r.cells.length > 1 ? 0.9 : 0.6);
    render();
    if (game.play.done) finish();
  }

  const board = $('#ml-board');
  function cancelHold() {
    if (hold) clearTimeout(hold.timer);
    hold = null;
  }
  board.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.ml-sq');
    if (!b || !playing() || (e.button ?? 0) > 0) return;
    sfx.unlock();
    cancelHold();
    const i = Number(b.dataset.i);
    hold = { id: e.pointerId, i, x: e.clientX, y: e.clientY, fired: false };
    hold.timer = setTimeout(() => {
      if (!hold || hold.i !== i) return;
      hold.fired = true;
      press(i, 'sign'); // a held finger puts up (or takes down) a sign, whatever the tool
    }, HOLD_MS);
  });
  board.addEventListener('pointermove', (e) => {
    if (hold && hold.id === e.pointerId && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 14) cancelHold();
  });
  board.addEventListener('pointerup', (e) => {
    if (!hold || hold.id !== e.pointerId) return;
    const h = hold;
    cancelHold();
    if (!h.fired) press(h.i, game.tool);
    eat = true;
  });
  board.addEventListener('pointercancel', cancelHold);
  board.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('keydown', () => (eat = false), true); // a key's click always acts
  // a tap is handled on pointerup; its click is eaten, a click without a pointer (the keyboard) taps
  board.addEventListener('click', (e) => {
    const b = e.target.closest('.ml-sq');
    if (eat) {
      eat = false;
      return;
    }
    if (b) press(Number(b.dataset.i), game.tool);
  });

  // ---------- the end ----------

  function finish() {
    cancelHold();
    game.peek = -1;
    render();
    const n = store.recordRandomSolved(meta.id, game.age);
    const stars = starsFor(game.play.peeks.length);
    const age = game.age;
    sfx.chime();
    setTimeout(() => {
      if (!game || !game.play.done || !onScreen('mollen')) return;
      shell.showOverlay({
        art: [0, 1, 2].map((k) => `<svg class="star ${k < stars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
        title: t(`mollen.win${stars}`),
        text: t('mollen.winText', { n }),
        buttons: [
          [t('mollen.again'), 'big primary', () => (shell.hideOverlay(), begin(age, newSeed()))],
          [t('mollen.toMenu'), 'big secondary', () => shell.show('mollen-menu')],
        ],
      });
    }, 900);
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('mollen-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            age: game.age,
            w: game.w,
            h: game.h,
            made: !!game.g,
            moles: game.g ? game.g.moles.map((m, i) => (m ? i : -1)).filter((i) => i >= 0) : [],
            counts: game.g ? game.g.counts.slice() : [],
            opened: game.play.opened.map((o, i) => (o ? i : -1)).filter((i) => i >= 0),
            signs: game.play.signs.map((o, i) => (o ? i : -1)).filter((i) => i >= 0),
            peeks: game.play.peeks.slice(),
            signsOnly: signsOnly(game.g, game.play),
            done: game.play.done,
            tool: game.tool,
            cell,
            n: game.n,
          },
        start: (age, seed) => {
          if (locked(age)) return false;
          begin(age, seed >>> 0);
          return true;
        },
        /** A safe square a careful child can see next (or null). */
        next: () => (game?.g ? safeStep(game.g, game.play) : null),
        at: (i) => {
          const r = $('#ml-board').children[i].getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2];
        },
        solved: () => solved(),
      };
    },
  };
}
