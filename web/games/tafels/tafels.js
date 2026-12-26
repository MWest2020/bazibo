// Tafels (Times Tables): the tables 1 to 10 without a clock. The child (or a parent) picks which
// tables to practise; a round is ten sums from them, each answered by tapping one of four numbers.
// No timer, no speed, never "wrong": a number that is not the answer rests quietly, and the support
// opens: the sum as dots (a rows of b, with a gap after every fifth row and column), a helping sum
// from a table the child knows (6 × 7 is 5 × 7 and one more 7), and a Draai button that turns the dots
// so 3 × 8 and 8 × 3 are plainly the same. After a second miss the answer glows. The light bulb opens
// the same support at any moment. Stars count misses and help, never time.
//
// Saved (games.tafels): stars per table (`t1` … `t10`, only ever raised), the chosen tables
// (`tables`) and whether the how-to card was seen. An unfinished round is kept while the app stays
// open ("keep playing"). The rules are pure (rules.js), the pictures in art.js; the shell
// (web/js/main.js) owns the card, the sound setting and the purchase, passed in as `shell`.
import { meta } from './meta.js';
import { growHandle } from '../../js/groeibeloning.js';
import { TABLES, ROUND_LEN, GLOW_AFTER, cleanChoice, toggleChoice, makeRound, isRight, starsFor, tableStars, support, supportValue, gridOf, hashSeed } from './rules.js';
import { gridSvg, menuArt, boardArt, blikMenuArt } from './art.js';
import { BOARDS, cellsOf } from './bord.js';
import { createBord } from './bord-ui.js';
import { createBlik } from './blik-ui.js';
import * as store from '../../js/storage.js';
import { newSeed } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, menuLine, levelCell, optionCard } from '../../js/menu.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const GOOD_MS = 1100; // the right answer stays in sight this long before the next sum

export function createTafels(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => !!(store.loadGameOption(meta.id, 'howSeen', {}) || {}).play;
  const chosen = () => cleanChoice(store.loadGameOption(meta.id, 'tables', null), shell.unlock.owned);

  // { tables, seed, qs, i, misses, tried (the numbers missed on this sum), helped, slips, shown, turned,
  //   results: [{ tables, slips }], waiting, done }
  let game = null;
  let plays = 0; // counts rounds started, so a late timer never acts on a newer round
  let timer = null;

  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  // Tafelbord, the board game with the tables (a part of Tafels, behind its flag 'tafels')
  const bord = createBord(shell, { offer: () => shell.offerUnlock(t('tafels.bord.lockedLead')) });
  // Blikjes spuiten, the cans on the fence with the chosen tables (a part of Tafels, behind its flag 'tafels')
  const blik = createBlik(shell, { tables: () => chosen(), listOf: (list) => listOf(list), offer: () => offer() });
  const q = () => game.qs[game.i];
  const x = () => t('tafels.times');
  // Groeiend plantje of diertje (flag 'ouders-groeien'): does nothing unless the shell gives it (groeibeloning.js)
  const grow = growHandle(shell, 'tafels');

  shell.unlock.onChange(() => {
    // the full version gone (a refund) while a round of its tables waits: that round is not kept
    if (game && !game.done && game.tables.some((n) => meta.isLocked(n, shell.unlock.owned))) {
      plays++;
      clearTimer();
      game = null;
      if (onScreen('tafels')) shell.show('tafels-menu');
    }
    bord.onUnlockChange();
    blik.onUnlockChange();
    if (onScreen('tafels-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'tafels-menu') renderMenu();
    if (name !== 'tafels') clearTimer();
    bord.onShow(name);
    blik.onShow(name);
  });
  shell.onLangChange(() => {
    if (onScreen('tafels-menu')) renderMenu();
    if (game && !game.done && onScreen('tafels')) renderAll();
    bord.onLangChange();
    blik.onLangChange();
  });

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  /** One step of the round after `ms`, dropped when another round started or the screen changed. */
  function later(ms, fn) {
    clearTimer();
    const token = plays;
    timer = setTimeout(() => {
      timer = null;
      if (token === plays && game && onScreen('tafels')) fn();
    }, ms);
  }

  /** "2, 5 en 10" in the language of the moment. */
  function listOf(tables) {
    if (tables.length === 1) return String(tables[0]);
    return `${tables.slice(0, -1).join(', ')} ${t('tafels.and')} ${tables[tables.length - 1]}`;
  }

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#tafels-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'tafels-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('tafels.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    const head = document.createElement('div');
    head.className = 'tf-menu-art';
    head.innerHTML = menuArt();
    box.appendChild(head);
    box.appendChild(menuHead(t('tafels.pick')));
    box.appendChild(menuLine(t('tafels.pickLine')));
    const got = stars();
    const pick = chosen();
    const grid = document.createElement('div');
    grid.className = 'level-grid tf-tables';
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', t('tafels.pick'));
    for (const n of TABLES) {
      const isLocked = meta.isLocked(n, shell.unlock.owned);
      const s = isLocked ? 0 : got[`t${n}`] || 0;
      const b = levelCell({ num: n, stars: s, locked: isLocked, cls: 'tf-table' });
      b.dataset.table = String(n);
      if (isLocked) {
        b.setAttribute('aria-label', t('tafels.tableLocked', { n }));
        b.addEventListener('click', () => {
          tap();
          offer();
        });
      } else {
        b.setAttribute('aria-pressed', String(pick.includes(n)));
        b.setAttribute('aria-label', s ? t('tafels.tableStars', { n, stars: s }) : t('tafels.table', { n }));
        b.addEventListener('click', () => {
          tap();
          toggle(n);
        });
      }
      grid.appendChild(b);
    }
    box.appendChild(grid);
    const line = document.createElement('p');
    line.id = 'tf-chosen';
    line.className = 'menu-line tf-chosen';
    line.setAttribute('aria-live', 'polite');
    box.appendChild(line);
    const start = document.createElement('button');
    start.type = 'button';
    start.id = 'tf-start';
    start.className = 'btn big primary tf-start';
    start.textContent = t('tafels.start');
    start.addEventListener('click', () => {
      tap();
      begin({ tables: chosen(), seed: newSeed() });
    });
    box.appendChild(start);
    syncChoice();
    renderBlikMenu(box);
    renderBordMenu(box);
    foldLocked(box);
  }

  /** Blikjes spuiten in the menu: one card, with the tables chosen above (free: 1, 2, 5 and 10). */
  function renderBlikMenu(box) {
    box.appendChild(menuHead(t('tafels.blik.head'), { cls: 'tk-head' }));
    box.appendChild(menuLine(t('tafels.blik.line')));
    if (blik.running()) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'tk-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('tafels.blik.continue');
      cont.addEventListener('click', () => {
        tap();
        blik.resume();
      });
      box.appendChild(cont);
    }
    const row = document.createElement('div');
    row.className = 'option-row tk-cards';
    const b = optionCard({ art: blikMenuArt(), title: t('tafels.blik.card'), sub: t('tafels.blik.cardSub'), cls: 'tk-card wide' });
    b.id = 'tk-start';
    b.addEventListener('click', () => {
      tap();
      blik.begin();
    });
    row.appendChild(b);
    box.appendChild(row);
  }

  /** Tafelbord in the menu: a game against Bol or together, on the small board (free) or the big one. */
  function renderBordMenu(box) {
    box.appendChild(menuHead(t('tafels.bord.head'), { cls: 'tb-head' }));
    box.appendChild(menuLine(t('tafels.bord.line')));
    if (bord.running()) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'tb-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('tafels.bord.continue');
      cont.addEventListener('click', () => {
        tap();
        bord.resume();
      });
      box.appendChild(cont);
    }
    const row = document.createElement('div');
    row.className = 'option-row tb-cards';
    for (const id of ['klein', 'groot']) {
      const { cols, rows } = cellsOf(id);
      const isLocked = !BOARDS[id].free && !shell.unlock.owned;
      for (const vs of ['bol', 'samen']) {
        const who = t(vs === 'bol' ? 'tafels.bord.vsBol' : 'tafels.bord.samen');
        const b = optionCard({ art: boardArt(cols, rows, vs), title: who, sub: t(`tafels.bord.${id}Sub`), locked: isLocked, cls: `tb-card tb-${id}-${vs}` });
        b.dataset.board = id;
        b.dataset.vs = vs;
        b.addEventListener('click', () => {
          tap();
          bord.begin(id, vs); // a locked board offers the full version instead
        });
        row.appendChild(b);
      }
    }
    box.appendChild(row);
  }

  /** The pressed tables and the line under them, without rebuilding the menu (the focus stays). */
  function syncChoice(note = '') {
    const pick = chosen();
    for (const b of document.querySelectorAll('#tafels-menu .tf-table[aria-pressed]')) b.setAttribute('aria-pressed', String(pick.includes(Number(b.dataset.table))));
    const line = $('#tf-chosen');
    if (line) line.textContent = note || t(pick.length === 1 ? 'tafels.chosen' : 'tafels.chosenMany', { list: listOf(pick) });
  }

  function toggle(n) {
    const before = chosen();
    const after = toggleChoice(before, n);
    if (after.length === before.length && after.every((v, k) => v === before[k])) {
      syncChoice(t('tafels.keepOne')); // the last table stays on
      return;
    }
    store.saveGameOption(meta.id, 'tables', after);
    syncChoice();
  }

  $('#tafels-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('tafels.lockedLead'));
  }

  // ---------- a round ----------

  function begin({ tables, seed }) {
    plays++;
    clearTimer();
    const clean = cleanChoice(tables, shell.unlock.owned);
    const qs = makeRound({ tables: clean, seed });
    game = { tables: clean, seed, qs, i: 0, misses: 0, tried: [], helped: false, slips: 0, shown: false, turned: false, results: [], waiting: false, done: false };
    shell.show('tafels');
    renderAll();
    grow.start(ROUND_LEN, $('#tf-dots')); // Groeiend plantje of diertje: a step per sum done (groeibeloning.js)
    if (!seenHow()) {
      shell.showOverlay({
        art: `<span class="tf-ov">${menuArt()}</span>`,
        title: t('tafels.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t('tafels.how'),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { play: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function resume() {
    if (!game || game.done || game.tables.some((n) => meta.isLocked(n, shell.unlock.owned))) return;
    shell.show('tafels');
    if (game.waiting) next();
    else renderAll();
  }

  /** Android back and the menu button: to the menu, the round is kept ("keep playing"). */
  function leave() {
    clearTimer();
    shell.hideOverlay();
    shell.show('tafels-menu');
  }
  $('#tafels-back').addEventListener('click', () => {
    tap();
    leave();
  });
  $('#tf-help').addEventListener('click', () => {
    sfx.unlock();
    help();
  });
  $('#tf-turn').addEventListener('click', () => {
    sfx.unlock();
    turn();
  });

  // ---------- one sum ----------

  function renderAll() {
    if (!game) return;
    $('#tf-sub').textContent = t('tafels.menu');
    $('#tf-title').textContent = listOf(game.tables); // under the name: which tables ("2, 5 en 10")
    $('#tf-help').setAttribute('aria-label', t('tafels.help'));
    $('#tf-turn-label').textContent = t('tafels.turn');
    $('#tf-turn').setAttribute('aria-label', t('tafels.turnAria'));
    renderSum();
    renderOptions();
    renderSupport();
    renderDots();
    setStatus(statusNow());
  }

  /** The line under the numbers as the sum stands now (after Menu and Verder spelen, or a new language). */
  function statusNow() {
    const it = q();
    if (game.waiting) return t('tafels.good', { a: it.a, b: it.b, x: x(), n: it.answer });
    if (game.misses >= GLOW_AFTER) return t('tafels.glow');
    if (game.misses > 0) return t('tafels.notYet');
    if (game.shown) return t('tafels.helpOpen');
    return '';
  }

  function renderSum() {
    const it = q();
    const sum = $('#tf-sum');
    sum.textContent = `${it.a} ${x()} ${it.b} = ${game.waiting ? it.answer : '?'}`;
    sum.setAttribute('aria-label', game.waiting ? t('tafels.sumDone', { a: it.a, b: it.b, n: it.answer }) : t('tafels.sumAria', { a: it.a, b: it.b }));
    $('#tf-prompt').classList.toggle('happy', game.waiting);
  }

  function renderOptions() {
    const box = $('#tf-answer');
    box.textContent = '';
    box.setAttribute('aria-label', t('tafels.options'));
    for (const n of q().options) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tf-option';
      b.dataset.n = String(n);
      b.textContent = String(n);
      // a number already missed keeps resting; the answer keeps its green or its glow
      if (game.tried.includes(n)) {
        b.classList.add('tried');
        b.setAttribute('aria-disabled', 'true');
      }
      if (n === q().answer && game.waiting) b.classList.add('right');
      else if (n === q().answer && game.misses >= GLOW_AFTER) b.classList.add('glow');
      b.addEventListener('click', () => {
        sfx.unlock();
        pick(n, b);
      });
      box.appendChild(b);
    }
  }

  function renderSupport() {
    const it = q();
    const panel = $('#tf-support');
    panel.hidden = !game.shown;
    $('#tf-help').setAttribute('aria-pressed', String(game.shown));
    $('#screen-tafels').classList.toggle('tf-open', game.shown);
    if (!game.shown) return;
    const s = support(it.a, it.b);
    const vars = { a: it.a, b: it.b, x: x(), sa: s.sa, sb: s.sb, base: s.base, extra: s.extra, first: s.first, second: s.second };
    $('#tf-help-text').textContent = t(`tafels.support.${s.kind}`, vars);
    $('#tf-turned').textContent = game.turned ? t('tafels.turned', vars) : '';
    $('#tf-turned').hidden = !game.turned;
    const { rows, cols } = gridOf(it.a, it.b, game.turned);
    let parts = null;
    let drawRows = rows;
    if (!game.turned && s.kind === 'plus') parts = { base: s.base, extra: s.extra };
    if (!game.turned && s.kind === 'minus') {
      parts = { base: s.base, extra: s.extra, minus: true };
      drawRows = s.base; // ten rows, the last ones hollow: ten groups and a few taken away
    }
    const grid = $('#tf-grid');
    grid.classList.remove('tf-turning'); // only a tap on Draai turns (turn() adds it again)
    grid.innerHTML = gridSvg(drawRows, cols, parts);
    grid.dataset.rows = String(rows);
    grid.dataset.cols = String(cols);
    grid.setAttribute('aria-label', t('tafels.grid', { rows, cols }));
    $('#tf-turn').classList.toggle('tf-nudge', s.kind === 'swap' && !game.turned);
    $('#tf-turn').setAttribute('aria-pressed', String(game.turned));
  }

  function renderDots() {
    const box = $('#tf-dots');
    box.textContent = '';
    for (let k = 0; k < ROUND_LEN; k++) {
      const d = document.createElement('span');
      d.className = `tf-dot${k < game.results.length ? ' done' : ''}${k === game.i && !game.done ? ' now' : ''}`;
      box.appendChild(d);
    }
    box.setAttribute('aria-label', t('tafels.progress', { done: game.results.length, total: ROUND_LEN }));
  }

  function setStatus(text) {
    $('#tf-status').textContent = text;
  }

  function pick(n, button) {
    if (!game || game.waiting || game.done || button.getAttribute('aria-disabled') === 'true') return;
    const it = q();
    if (isRight(it, n)) {
      game.waiting = true;
      game.results.push({ tables: it.tables.slice(), slips: game.slips });
      button.classList.add('right');
      for (const b of document.querySelectorAll('#tf-answer .tf-option')) b.classList.remove('glow');
      renderSum();
      renderDots();
      setStatus(t('tafels.good', { a: it.a, b: it.b, x: x(), n: it.answer }));
      grow.step(); // after the game's own words, so a screen reader hears the sum first
      sfx.chime();
      later(GOOD_MS, next);
      return;
    }
    // not this one: it rests (never red, never a buzzer), the dots open, the second miss lights the way
    game.misses += 1;
    game.slips += 1;
    game.tried.push(n);
    button.classList.add('tried');
    button.setAttribute('aria-disabled', 'true');
    sfx.boop();
    if (!game.shown) {
      game.shown = true;
      renderSupport();
    }
    if (game.misses >= GLOW_AFTER) {
      document.querySelector(`#tf-answer .tf-option[data-n="${it.answer}"]`)?.classList.add('glow');
      setStatus(t('tafels.glow'));
    } else setStatus(t('tafels.notYet'));
  }

  /** The light bulb: the support at any moment (counted once a sum, like a miss); again closes it. */
  function help() {
    if (!game || game.waiting || game.done) return;
    if (game.shown) {
      game.shown = false;
      renderSupport();
      return;
    }
    game.shown = true;
    if (!game.helped && game.misses === 0) game.slips += 1;
    game.helped = true;
    renderSupport();
    setStatus(t('tafels.helpOpen'));
  }

  /** Draai: the same dots turned a quarter (b rows of a). */
  function turn() {
    if (!game || game.done || !game.shown) return;
    game.turned = !game.turned;
    renderSupport();
    const grid = $('#tf-grid');
    grid.classList.remove('tf-turning');
    void grid.offsetWidth; // restart the animation
    grid.classList.add('tf-turning');
  }

  function next() {
    if (!game) return;
    game.i += 1;
    Object.assign(game, { misses: 0, tried: [], helped: false, slips: 0, shown: false, turned: false, waiting: false });
    if (game.i >= ROUND_LEN) {
      finish();
      return;
    }
    const focusIn = $('#tf-answer').contains(document.activeElement);
    renderAll();
    if (focusIn) $('#tf-answer .tf-option')?.focus();
  }

  function finish() {
    game.done = true;
    game.i = ROUND_LEN - 1;
    const per = tableStars(game.results);
    for (const [id, n] of Object.entries(per)) store.recordStars(meta.id, id, n);
    const slips = game.results.reduce((s, r) => s + r.slips, 0);
    const n = starsFor(slips);
    const right = game.results.filter((r) => r.slips === 0).length;
    renderDots();
    sfx.chime();
    const g = game;
    let text = t('tafels.winText', { right, total: ROUND_LEN });
    const buttons = [[t('tafels.again'), 'big primary', () => (shell.hideOverlay(), begin({ tables: g.tables, seed: newSeed() }))]];
    if (!shell.unlock.owned) {
      text = `${text} ${t('tafels.lastFree')}`;
      buttons.push([t('tafels.more'), 'big secondary', () => (shell.show('tafels-menu'), offer())]);
    }
    buttons.push([t('tafels.other'), 'big secondary', () => shell.show('tafels-menu')]);
    shell.showOverlay(
      grow.endCard({
        art: [0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
        title: t(`tafels.win${n}`),
        text,
        buttons,
      }),
    );
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('tafels-menu');
    },
    leave,
    leaveBord: () => bord.leave(),
    leaveBlik: () => blik.leave(),
    testHook() {
      return {
        state: () =>
          game && {
            tables: game.tables.slice(),
            i: game.i,
            q: { ...q(), options: q().options.slice() },
            shown: game.shown,
            turned: game.turned,
            misses: game.misses,
            slips: game.slips,
            waiting: game.waiting,
            done: game.done,
            results: game.results.map((r) => ({ ...r })),
          },
        /** A round from these tables with a fixed seed (the smoke test plays it by real taps). */
        start: (tables, seed = hashSeed('tafels:smoke')) => begin({ tables, seed }),
        support: () => game && supportValue(support(q().a, q().b)),
        bord: bord.testHook,
        blik: blik.testHook,
      };
    },
  };
}
