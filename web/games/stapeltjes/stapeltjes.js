// Tegeltjes (id `stapeltjes`): picture tiles in one or two layers. Tap two tiles with the same picture that are free (no
// tile lies on them, and nothing lies next to them on the left or on the right) and they go away; clear the table.
// Tiles that are not free yet are grey, their picture faint, so the rule shows itself. Each picture is one pair, so a
// child can never get stuck (rules.js); a tap on a grey tile only says it is not free yet, a tap on another picture
// only picks that one. The light bulb rings a pair in orange (it counts for the stars); after a long quiet moment the
// same ring comes by itself (it counts for nothing). No timers, no voice; the sounds are the shell's.
//
// The board is one button per tile, laid out absolutely (the top layer painted last; the layer up lies a little higher, straight up), so the reading order is the layout's. A pair goes
// with a short pop and fade (nothing with reduced motion). Arrow keys move between free tiles, Escape puts a pick down.
//
// Saved (games.stapeltjes): stacks cleared per age (`random`, recordRandomSolved), the how-to cards seen (`howSeen`),
// the last age (`lastAge`). The stack in hand is kept while the app stays open ("Verder spelen").
import { meta } from './meta.js';
import { AGES, AGE_IDS, deal, isFree, freePairs, reshuffle, hintPair, starsFor, layoutOf, covered } from './rules.js';
import { layoutArt, howSvg, BULB } from './art.js';
import { cardPictureSvg } from '../memory/art.js';
import * as store from '../../js/storage.js';
import { newSeed } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, optionCard } from '../../js/menu.js';
import { uiScale } from '../../js/groot.js';
import { tagAges, shownOr, levelShown } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const RATIO = 1.2; // a tile's height to its width
const LIFT = 0.1; // how far a layer up lies higher, in tile widths: straight up and no more than the edge under a face,
// so it never lies over the face of a tile it does not cover
const EDGE = 0.1; // the tile's edge under its face, in tile widths
const MAX_CELL = 110;
const IDLE_MS = { a3: 12000, a6: 20000, a8: 0 }; // a quiet moment this long: the ring comes by itself (not counted);
// 8-10 only by the bulb (a ring by itself would spoil the search on a big table)
const MIN_CELL = 48; // a tile is never narrower: a short screen scrolls the table up and down instead; only where the
// width itself has no room for 48 (a small phone on its side) down to 44, the page's own minimum (docs/games/stapeltjes.md)
const MIN_CELL_NARROW = 44;
const RANGE = { a3: '3-5', a6: '6-7', a8: '8-10' };

export function createStapeltjes(shell) {
  const { t, tap } = shell;
  const solvedCount = () => store.loadRandomSolved(meta.id);
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (age) => meta.isLocked({ age }, shell.unlock.owned);
  const chosenAge = () => {
    const v = store.loadGameOption(meta.id, 'lastAge', 'a3');
    const open = AGE_IDS.filter((a) => !locked(a));
    // Leeftijden (ages.js): never an age outside a parent's ages
    return shownOr(open.includes(v) ? v : 'a3', open, (a) => RANGE[a]);
  };
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  const picName = (id) => t(`memory.pic.${id}`);
  const reduced = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // { age, layout, seed, places, geo, pics, order, on, picked, hint, hints, idleHint, done, n, line, lineVars, shuffles }
  let game = null;
  let cell = 56;
  let winTimer = null;
  let idleTimer = null;
  let noteTimer = null; // the second note of a pair
  let pickedAt = 0; // when the pick was made (a quick second tap on it is not a put-down)
  let showTimer = null; // the outline on the tiles that hold a grey one in
  let sayTimer = null;

  shell.unlock.onChange(() => {
    if (onScreen('stapeltjes-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'stapeltjes-menu') renderMenu();
    if (name === 'stapeltjes') layout();
    if (name !== 'stapeltjes') {
      clearTimeout(winTimer);
      quiet();
    }
  });
  shell.onLangChange(() => {
    if (onScreen('stapeltjes-menu')) renderMenu();
    if (game) render();
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('stapeltjes')) layout();
  });
  // the table's box changes size without a window resize (a third line above it, the side column on a phone on its
  // side): the table fits again
  if (globalThis.ResizeObserver) {
    let last = '';
    new ResizeObserver(() => {
      const box = $('#st-boardbox');
      const size = `${box.clientWidth}x${box.clientHeight}`;
      if (size !== last && game && onScreen('stapeltjes')) { last = size; layout(); }
    }).observe($('#st-boardbox'));
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) quiet();
    else if (playing()) idle();
  });

  /** No sound or ring waiting to come (leaving, the background). */
  function quiet() {
    clearShow();
    clearTimeout(idleTimer);
    clearTimeout(noteTimer);
    clearTimeout(sayTimer);
  }

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#stapeltjes-menu');
    box.textContent = '';
    if (game && !game.done && !locked(game.age) && levelShown(RANGE[game.age])) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'stapeltjes-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('stapeltjes.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('stapeltjes');
        render();
        // a child who left before the how-to card was read gets it now; else the keyboard goes back to the table
        if (!howFirst()) (game.picked >= 0 ? boardButtons()[game.picked] : firstFree())?.focus({ preventScroll: true });
      });
      box.appendChild(cont);
    }
    const age = chosenAge();
    box.appendChild(menuHead(t('stapeltjes.pick')));
    const row = document.createElement('div');
    row.className = 'option-row st-ages';
    const done = solvedCount();
    for (const a of AGE_IDS) {
      const isLocked = locked(a);
      const k = done[a] || 0;
      const card = optionCard({
        art: layoutArt(AGES[a].layouts[0]),
        title: t(`stapeltjes.age.${a}`),
        sub: t(`stapeltjes.sub.${a}`),
        age: !isLocked && k ? t('stapeltjes.solved', { n: k }) : '',
        pressed: isLocked ? undefined : a === age,
        locked: isLocked,
        cls: 'wide st-age',
        // locked: the visible words too (the age and what it holds), then that it is the full version
        label: isLocked ? t('stapeltjes.lockedAria', { age: `${t(`stapeltjes.age.${a}`)}, ${t(`stapeltjes.sub.${a}`)}` }) : '',
      });
      card.dataset.age = a;
      tagAges(RANGE[a], card); // Leeftijden (ages.js): an age outside a parent's ages hides
      card.addEventListener('click', () => {
        tap();
        if (locked(a)) {
          shell.offerUnlock(t('stapeltjes.lockedLead'));
          return;
        }
        store.saveGameOption(meta.id, 'lastAge', a);
        renderMenu();
        $(`#stapeltjes-menu .st-age[data-age='${a}']`)?.focus();
      });
      row.appendChild(card);
    }
    box.appendChild(row);
    box.appendChild(menuHead(t('stapeltjes.layoutHead')));
    const grid = document.createElement('div');
    grid.className = 'option-row st-layouts';
    for (const l of AGES[age].layouts) {
      const b = optionCard({ art: layoutArt(l), title: t(`stapeltjes.layout.${l.id}`), cls: 'st-layout', label: t('stapeltjes.layoutAria', { name: t(`stapeltjes.layout.${l.id}`) }) });
      b.dataset.layout = l.id;
      b.addEventListener('click', () => {
        tap();
        begin(chosenAge(), l.id, newSeed());
      });
      grid.appendChild(b);
    }
    box.appendChild(grid);
    foldLocked(box);
  }

  $('#stapeltjes-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- a stack ----------

  function begin(age, layoutId, seed) {
    if (!AGES[age] || !layoutOf(age, layoutId)) return;
    if (locked(age)) {
      shell.offerUnlock(t('stapeltjes.lockedLead'));
      return;
    }
    clearTimeout(winTimer);
    quiet();
    const d = deal(age, layoutId, seed >>> 0);
    game = { ...d, on: d.places.map(() => true), picked: -1, hint: null, hints: 0, idleHint: false, done: false, n: (solvedCount()[age] || 0) + 1, line: 'stapeltjes.lead', lineVars: {}, shuffles: 0 };
    buildBoard(); // before the screen shows: its onShow lays out these tiles
    if (onScreen('stapeltjes')) layout();
    else shell.show('stapeltjes');
    say('');
    if (!howFirst()) {
      // the keyboard starts on the table (after Nog een keer, too)
      if (document.activeElement === document.body || document.activeElement?.closest?.('#overlay, #st-board, #screen-stapeltjes-menu')) firstFree()?.focus({ preventScroll: true });
    }
  }

  /** The how-to card when this kind of stack (flat, or two layers) was never explained; else the ring's clock starts. */
  function howFirst() {
    const how = game.age === 'a3' ? 'a3' : 'a6';
    if (!seenHow()[how]) {
      shell.showOverlay({
        art: howSvg(how === 'a6'),
        title: t('stapeltjes.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t(`stapeltjes.how.${how}`),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [how]: true });
              shell.hideOverlay();
              idle();
              firstFree()?.focus({ preventScroll: true });
            },
          ],
        ],
      });
      return true;
    }
    idle();
    return false;
  }

  const firstFree = () => [...boardButtons()].find((el) => el.tabIndex === 0);

  function leave() {
    clearTimeout(winTimer);
    quiet();
    shell.hideOverlay();
    shell.show('stapeltjes-menu');
  }
  $('#stapeltjes-back').addEventListener('click', () => {
    tap();
    leave();
  });
  $('#stapeltjes-new').addEventListener('click', () => {
    tap();
    if (game) begin(game.age, game.layout, newSeed());
  });

  $('#st-hint').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${BULB}</svg>`;
  $('#st-hint').addEventListener('click', () => {
    tap();
    if (!game || game.done) return;
    showHint(true);
  });

  /**
   * The ring on a pair: by the bulb (counted once per new ring) or by itself after a quiet moment (never counted). A
   * tile already picked keeps its pick: when its partner is free the ring shows that partner with it, else another pair.
   */
  function showHint(asked) {
    let pair = null;
    const p = game.picked;
    if (p >= 0) {
      const partner = game.pics.findIndex((x, i) => i !== p && game.on[i] && x === game.pics[p]);
      if (partner >= 0 && isFree(partner, game.on, game.geo)) pair = [p, partner];
    }
    if (!pair) pair = hintPair(game.on, game.pics, game.geo, game.order);
    if (!pair) return;
    const same = !!game.hint && game.hint.includes(pair[0]) && game.hint.includes(pair[1]);
    // a pick whose partner is held in is put down: the ring shows another pair, and only that
    if (!pair.includes(game.picked)) game.picked = -1;
    if (asked && !same) game.hints++;
    if (!same) game.idleHint = !asked;
    game.hint = pair;
    line(pair.includes(game.picked) ? 'stapeltjes.leadHintPicked' : 'stapeltjes.leadHint');
    say(t('stapeltjes.sayHint', { name: picName(game.pics[pair[0]]) }));
    render();
    // the keyboard goes to the tile still to tap (with one picked: its partner)
    if (asked) boardButtons()[pair[0] === game.picked ? pair[1] : pair[0]]?.focus({ preventScroll: true });
  }

  /** After a quiet moment the ring comes by itself (only on the board, no card open, the page in view). */
  function idle() {
    clearTimeout(idleTimer);
    if (!game || game.done || !IDLE_MS[game.age]) return;
    idleTimer = setTimeout(() => {
      if (playing() && !document.hidden && !game.hint) showHint(false);
      else if (game && !game.done && !game.hint) idle(); // a card was open: wait for another quiet moment
    }, IDLE_MS[game.age]);
  }

  // ---------- drawing ----------

  const boardButtons = () => $('#st-board').children;

  function buildBoard() {
    const board = $('#st-board');
    board.textContent = '';
    // painted bottom layer first; within a layer row by row (each tile's edge under the next one's face)
    const order = game.places.map((_, i) => i).sort((a, b) => {
      const p = game.places[a];
      const q = game.places[b];
      return p.z - q.z || p.y - q.y || p.x - q.x;
    });
    const rank = new Map(order.map((i, k) => [i, k]));
    game.places.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = p.z > 0 ? 'st-tile st-up' : 'st-tile';
      b.dataset.i = String(i);
      b.dataset.z = String(1 + rank.get(i));
      b.style.zIndex = b.dataset.z;
      b.innerHTML = `<span class="st-face">${cardPictureSvg(game.pics[i], { cls: 'st-pic' })}</span>`;
      board.appendChild(b);
    });
  }

  /** Puts the pictures back after a reshuffle (the safety net). */
  function repaint() {
    [...boardButtons()].forEach((b, i) => {
      b.querySelector('.st-face').innerHTML = cardPictureSvg(game.pics[i], { cls: 'st-pic' });
    });
  }

  function render() {
    if (!game) return;
    const { on, pics, geo, places, picked, hint, done } = game;
    const buttons = boardButtons();
    for (let i = 0; i < buttons.length; i++) {
      const b = buttons[i];
      const free = isFree(i, on, geo);
      b.hidden = !on[i] && !b.classList.contains('st-going');
      b.classList.toggle('st-free', free);
      b.classList.toggle('st-stuck', on[i] && !free);
      b.classList.toggle('st-picked', i === picked);
      b.classList.toggle('st-hint', !!hint && hint.includes(i) && !done);
      b.tabIndex = on[i] && free && !done ? 0 : -1;
      // a ringed or picked tile above its neighbours (it is free: nothing lies on it), so no ring is cut off
      b.style.zIndex = String(Number(b.dataset.z) + ((i === picked || (hint && hint.includes(i))) && !done ? 1000 : 0));
      const name = picName(pics[i]);
      const p = places[i];
      const hidden = on[i] && covered(i, on, geo, places);
      const why = geo.above[i].some((j) => on[j]) ? 'stapeltjes.tile.stuckTop' : 'stapeltjes.tile.stuckSides';
      let label = hidden ? t('stapeltjes.tile.covered') : !free ? t(why, { name }) : i === picked ? t('stapeltjes.tile.picked', { name }) : t('stapeltjes.tile.free', { name });
      if (p.z > 0) label += ` ${t('stapeltjes.tile.top')}`;
      if (hint && hint.includes(i) && i !== picked && !done) label += ` ${t('stapeltjes.tile.hint')}`;
      b.setAttribute('aria-label', label);
      if (!on[i]) b.setAttribute('aria-hidden', 'true');
      else b.removeAttribute('aria-hidden');
      b.removeAttribute('aria-pressed'); // the name says 'gekozen' (said once, not twice)
    }
    const screen = $('#screen-stapeltjes');
    screen.dataset.age = game.age;
    screen.classList.toggle('st-done', done);
    $('#st-board').setAttribute('aria-label', t('stapeltjes.board'));
    $('#st-sub').textContent = t(`stapeltjes.age.${game.age}`);
    $('#st-title').textContent = t(`stapeltjes.layout.${game.layout}`);
    const left = on.filter(Boolean).length / 2;
    $('#st-left').textContent = t('stapeltjes.left', { n: left });
    const bulb = $('#st-hint');
    bulb.setAttribute('aria-label', t('stapeltjes.hint'));
    bulb.disabled = done;
    // a picture's name is looked up now, so a language switched in between is followed
    const vars = game.lineVars.pic ? { name: picName(game.lineVars.pic) } : game.lineVars;
    const text = t(game.line, vars);
    const status = $('#st-status');
    if (status.textContent !== text) status.textContent = text;
  }

  function line(key, vars = {}) {
    game.line = key;
    game.lineVars = vars;
  }

  /** What a screen reader hears after a tap (the visible line is not live: it would be heard twice). The same words
   *  again are heard again (a second grey tile): emptied first, then set. */
  function say(text) {
    const el = $('#st-say');
    clearTimeout(sayTimer);
    if (el.textContent === text && text) {
      el.textContent = '';
      sayTimer = setTimeout(() => { el.textContent = text; }, 60);
    } else el.textContent = text;
  }

  /** The board as big as fits: each tile at most MAX_CELL wide (scaled on large screens), the layers' lift included. */
  function layout() {
    if (!game) return;
    const box = $('#st-boardbox');
    const w = box.clientWidth - 16 * uiScale(); // room for the rings round an edge tile
    const h = box.clientHeight - 16 * uiScale();
    if (w <= 0 || h <= 0) return;
    const { geo } = game;
    const cols = geo.w / 2;
    const rows = (geo.h / 2) * RATIO + LIFT * (geo.depth - 1) + EDGE;
    // as big as fits, never under MIN_CELL wide: a short screen scrolls the table up and down (never sideways)
    const floor = Math.max(MIN_CELL_NARROW * uiScale(), Math.min(MIN_CELL * uiScale(), Math.floor(w / cols)));
    cell = Math.max(floor, Math.floor(Math.min(w / cols, h / rows, MAX_CELL * uiScale())));
    box.classList.toggle('st-scroll', rows * cell > h + 1);
    const board = $('#st-board');
    board.style.width = `${Math.ceil(cols * cell)}px`;
    board.style.height = `${Math.ceil(rows * cell)}px`;
    board.style.setProperty('--st-cell', `${cell}px`);
    const lift = (geo.depth - 1) * LIFT * cell;
    [...boardButtons()].forEach((b, i) => {
      const p = game.places[i];
      b.style.left = `${Math.round((p.x / 2) * cell)}px`;
      b.style.top = `${Math.round((p.y / 2) * cell * RATIO + lift - p.z * LIFT * cell)}px`;
      b.style.width = `${cell}px`;
      b.style.height = `${Math.round(cell * RATIO)}px`;
    });
    render();
  }

  // ---------- what a tap does ----------

  const playing = () => game && !game.done && onScreen('stapeltjes') && !overlayUp();

  function press(i) {
    if (!playing() || !game.on[i]) return;
    idle();
    clearShow();
    const name = picName(game.pics[i]);
    if (!isFree(i, game.on, game.geo)) {
      sfx.boop();
      wiggle(i);
      // why: a tile lies on it, or it has neighbours on both sides
      const top = game.geo.above[i].filter((j) => game.on[j]);
      const key = top.length ? 'stapeltjes.leadStuckTop' : 'stapeltjes.leadStuckSides';
      line(key);
      say(t(key));
      render();
      // what holds it in, outlined for a moment: the tile on it, or its neighbours on both sides
      show(top.length ? top : [...game.geo.left[i], ...game.geo.right[i]].filter((j) => game.on[j]));
      return;
    }
    const p = game.picked;
    if (p === i) {
      // a quick double tap is one tap (small fingers often tap twice): the pick stays
      if (Date.now() - pickedAt < 350) return;
      putDown();
      return;
    }
    if (p >= 0 && game.pics[p] === game.pics[i]) {
      take(p, i);
      return;
    }
    game.picked = i;
    pickedAt = Date.now();
    sfx.plink(3);
    // the second tile of this picture still held in: say so, so the child takes another pair first
    const partner = game.pics.findIndex((x, k) => k !== i && game.on[k] && x === game.pics[i]);
    // a partner with any tile on it is 'under another tile' (most of its face is hidden); else held in by its sides
    const key = partner < 0 || isFree(partner, game.on, game.geo) ? 'stapeltjes.leadPicked'
      : game.geo.above[partner].some((j) => game.on[j]) ? 'stapeltjes.leadPickedCovered' : 'stapeltjes.leadPickedStuck';
    line(key, { pic: game.pics[i] });
    say(t(key, { name }));
    render();
    // the partner held in but in sight: outlined on the table for a moment (the line says why), with a tiny shake
    if (key === 'stapeltjes.leadPickedStuck') {
      show([partner]);
      wiggle(partner);
    }
  }

  function take(a, b) {
    const name = picName(game.pics[a]);
    const inBoard = !!document.activeElement?.closest?.('#st-board'); // before the pair goes (with reduced motion at once)
    game.on[a] = false;
    game.on[b] = false;
    game.picked = -1;
    // any pair taken: the ring goes (the child goes on alone; the bulb rings again when asked)
    game.hint = null;
    game.idleHint = false;
    goAway([a, b]);
    sfx.plink(5);
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => sfx.plink(7), 110); // two notes going up: a pair
    say(t('stapeltjes.taken', { name }));
    if (!game.on.some(Boolean)) {
      finish();
      return;
    }
    line('stapeltjes.leadTaken');
    // the safety net: never needed with one pair per picture, but a child must never be left without a pair
    if (!freePairs(game.on, game.pics, game.geo).length) {
      const next = reshuffle(game.on, game.pics, game.geo, newSeed());
      if (next) {
        game.pics = next.pics;
        game.order = next.order;
        game.shuffles++;
        repaint();
        line('stapeltjes.leadShuffle');
        say(t('stapeltjes.leadShuffle'));
      }
    }
    render();
    // the focus goes on to a free tile, so the keyboard keeps playing
    if (inBoard) nearestFree(b)?.focus({ preventScroll: true });
  }

  /** The free tile nearest to place i (the keyboard goes on where it was). */
  function nearestFree(i) {
    const at = game.places[i];
    let best = null;
    let dist = Infinity;
    [...boardButtons()].forEach((el, k) => {
      if (el.tabIndex !== 0) return;
      const p = game.places[k];
      const d = (p.x - at.x) ** 2 + (p.y - at.y) ** 2;
      if (d < dist) { dist = d; best = el; }
    });
    return best;
  }

  /** The pair pops together for a moment, then fades away (at once with reduced motion). */
  function goAway(list) {
    const buttons = boardButtons();
    for (const i of list) {
      const el = buttons[i];
      if (reduced()) continue;
      el.classList.add('st-going');
      setTimeout(() => {
        el.classList.remove('st-going');
        el.hidden = !game || !game.on[i];
      }, 380);
    }
  }

  /** A grey tile gives a tiny shake (nothing with reduced motion). */
  function wiggle(i) {
    if (reduced()) return;
    const el = boardButtons()[i];
    el.classList.remove('st-wiggle');
    void el.offsetWidth;
    el.classList.add('st-wiggle');
  }

  /** No outline left from a moment before. */
  function clearShow() {
    clearTimeout(showTimer);
    for (const el of boardButtons()) el.classList.remove('st-show');
  }

  /** Outlines tiles for a moment (what holds a grey tile in, or a held-in partner); standing still with reduced motion. */
  function show(list) {
    clearShow();
    for (const j of list) boardButtons()[j]?.classList.add('st-show');
    showTimer = setTimeout(() => { for (const el of boardButtons()) el.classList.remove('st-show'); }, 1500);
  }

  /** The pick put down (a second tap on it, or Escape). */
  function putDown() {
    game.picked = -1;
    line('stapeltjes.lead');
    say(t('stapeltjes.lead'));
    render();
  }

  /** The free tile nearest from tile i in the arrow's direction (the keyboard walks the table as it looks). */
  function freeToward(i, dx, dy) {
    const at = game.places[i];
    let best = null;
    let score = Infinity;
    [...boardButtons()].forEach((el, k) => {
      if (el.tabIndex !== 0 || k === i) return;
      const p = game.places[k];
      const ax = p.x - at.x;
      const ay = p.y - at.y;
      const along = ax * dx + ay * dy;
      if (along <= 0) return;
      const across = Math.abs(ax * dy) + Math.abs(ay * dx);
      const s = along + 2 * across;
      if (s < score) { score = s; best = el; }
    });
    return best;
  }

  const board = $('#st-board');
  // Escape puts a pick down from anywhere on the play screen (the bulb, the bar)
  $('#screen-stapeltjes').addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && playing() && game.picked >= 0) {
      e.preventDefault();
      putDown();
    }
  });
  board.addEventListener('keydown', (e) => {
    if (!playing() || e.altKey || e.ctrlKey || e.metaKey) return;
    const el = e.target.closest?.('.st-tile');
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!dir || !el) return;
    e.preventDefault();
    freeToward(Number(el.dataset.i), dir[0], dir[1])?.focus({ preventScroll: false });
  });
  board.addEventListener('click', (e) => {
    const b = e.target.closest('.st-tile');
    if (b) press(Number(b.dataset.i));
  });
  board.addEventListener('contextmenu', (e) => e.preventDefault());
  board.addEventListener('animationend', (e) => e.target.classList?.remove('st-wiggle'));

  // ---------- the end ----------

  function finish() {
    // the keyboard leaves the last tile before it goes (never focus on a hidden tile)
    // to the line (focusable only from here): never a button a second Enter would press before the end card
    if (document.activeElement?.closest?.('#st-board')) {
      $('#st-status').tabIndex = -1;
      $('#st-status').focus({ preventScroll: true });
    }
    game.done = true;
    game.hint = null;
    game.picked = -1;
    clearTimeout(idleTimer);
    clearTimeout(sayTimer);
    line('stapeltjes.leadWon');
    render();
    const n = store.recordRandomSolved(meta.id, game.age);
    const stars = starsFor(game.hints);
    const { age, layout: lay } = game;
    sfx.chime();
    clearTimeout(winTimer);
    winTimer = setTimeout(() => {
      if (!game || !game.done || !onScreen('stapeltjes')) return;
      shell.showOverlay({
        art: [0, 1, 2].map((k) => `<svg class="star ${k < stars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
        title: t(`stapeltjes.win${stars}`),
        text: t('stapeltjes.winText', { n }),
        buttons: [
          [t('stapeltjes.again'), 'big primary', () => (shell.hideOverlay(), begin(age, lay, newSeed()))],
          [t('stapeltjes.toMenu'), 'big secondary', () => shell.show('stapeltjes-menu')],
        ],
      });
    }, 700);
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('stapeltjes-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            age: game.age,
            layout: game.layout,
            seed: game.seed,
            pics: game.pics.slice(),
            on: game.on.slice(),
            free: game.on.map((_, i) => isFree(i, game.on, game.geo)),
            picked: game.picked,
            hint: game.hint ? game.hint.slice() : null,
            hints: game.hints,
            idleHint: game.idleHint,
            shuffles: game.shuffles,
            done: game.done,
            cell,
            n: game.n,
          },
        start: (age, layoutId, seed) => {
          if (locked(age)) return false;
          begin(age, layoutId, seed >>> 0);
          return true;
        },
        /** The pair the bulb would ring now. */
        next: () => (game ? hintPair(game.on, game.pics, game.geo, game.order) : null),
        at: (i) => {
          const r = boardButtons()[i].getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2];
        },
        /** Shortens the quiet moment before the ring comes by itself (smoke test only). */
        idleSoon: (ms) => {
          clearTimeout(idleTimer);
          idleTimer = setTimeout(() => { if (playing() && !game.hint) showHint(false); }, ms);
        },
        solved: () => solvedCount(),
      };
    },
  };
}
