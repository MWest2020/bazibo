// Dogudoku: hide the puppies. A Queens / Star Battle puzzle for children: one puppy per row, per
// column and (from 5×5) per colour, and puppies never touch, not even diagonally (every size). The rules
// live in rules.js, the pictures in art.js; the shell (web/js/main.js) owns the overlay card, the
// sound settings and the purchase, and passes them in as `shell`.
//
// Always finishable (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): a puppy can break no
// rule and still not be the solution's (or a cross can stand on the solution's square), and then a
// row, column or colour that needs a puppy has no free square left while the board shows no clash.
// In that position the puppies off the solution and the crosses of the shut row, column or colour
// get an orange ring and the line says to take them
// away (rules.js `stuckMarks`), until there is room again.
import { meta } from './meta.js';
import { conflicts, isSolved, attacked, nextHint, starsFor, regionGrid, bushSet, rulesOf, stuckMarks, SIX_PLUS, ageOf, sizeOffered, shownPuzzles } from './rules.js';
import { dogSvg, bushSvg, crossSvg, REGIONS, GARDEN, regionBackground } from './art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { generate, makeRandom, newSeed, randomCard, freeSizeDone } from '../../js/random.js';
import { isOn } from '../../js/release.js';
import { RANDOM_TIERS } from './generate.js';
import { foldLocked } from '../../js/fold.js';
import { levelCell, menuHead } from '../../js/menu.js';
import { uiScale } from '../../js/groot.js';
import { tagAges, levelShown } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';

// board size -> from what age: rules.js ageOf (AGE, or AGE_6PLUS with the flag 'dogudoku-6plus')
export const HINTS = Object.freeze({ tiny: Infinity, small: 3, full: 2 }); // hints per puzzle

// Small pictures for the rule chips under the board.
const RULE_ART = {
  row: '<rect x="2" y="9" width="20" height="6" rx="2" fill="#fff" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="12" r="2.2" fill="currentColor"/>',
  col: '<rect x="9" y="2" width="6" height="20" rx="2" fill="#fff" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="9" r="2.2" fill="currentColor"/>',
  region: '<path d="M3 5h10v5h8v9H3z" fill="#ffd8a6" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="8" cy="12" r="2.4" fill="currentColor"/>',
  touch: '<circle cx="8" cy="9" r="3" fill="currentColor"/><circle cx="16" cy="15" r="3" fill="currentColor"/><path d="M4 20 20 4" stroke="#e5484d" stroke-width="2.2" stroke-linecap="round"/>',
  bush: '<circle cx="8" cy="14" r="5" fill="#57a85a"/><circle cx="16" cy="14" r="5" fill="#57a85a"/><circle cx="12" cy="9" r="6" fill="#68b968"/>',
};

export function createDogudoku(shell) {
  const { t, tap } = shell;
  // { stars: { id: 1-3 } }, read from the save each time (a kept copy could be older than the save)
  let progress = store.loadProgress(meta.id);
  const refresh = () => (progress = store.loadProgress(meta.id));
  // options are read from the save when used (a kept copy could be older than the save, after a
  // failed read that a later read recovered)
  const autoOn = () => store.loadGameOption(meta.id, 'autoCross', false) === true;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  let plays = 0; // counts boards opened, so a late win card never lands on a newer board
  let all = []; // every puzzle of puzzles.json
  let puzzles = []; // the ones a child sees (rules.js shownPuzzles): all, or with 'dogudoku-6plus' from 5×5 up
  let picked = null; // the flag's value `puzzles` was picked for
  let loadFailed = false;
  let current = null; // the puzzle on the board
  let marks = new Map(); // 'r,c' -> 'dog' | 'cross'
  let hintsUsed = 0;
  let solved = false;
  const boards = new Map(); // unfinished boards of this session, so leaving a puzzle loses nothing
  let cells = []; // the buttons, row by row
  let flash = null; // the last hint's cell, highlighted for a moment
  const randomKept = new Map(); // tier key -> this session's unfinished random puzzle
  let randomBusy = false;
  // the next random puzzle per size, made in the background while the child plays this one, so
  // "another one" is there at once even for an 8×8 on a slow phone
  const ahead = new Map();
  const recent = []; // boards seen this session (4×4 has few), so a repeat is skipped
  let nav = 0; // counts screen changes: a random puzzle that arrives after the child left is dropped

  // Dogudoku from 6 (flag 'dogudoku-6plus', Mark's chat of 16 Dec 2026): no 4×4, the free part from 5×5 up
  const sixPlus = () => isOn(SIX_PLUS);
  function pick() {
    const on = sixPlus();
    if (on === picked) return;
    picked = on;
    puzzles = shownPuzzles(all, on);
  }
  const locked = (p) => !p.free && !shell.unlock.owned;
  // fresh puzzles of size n: the full version, or (flag 'doku-meer', #269) every free puzzle of that size has stars
  const freshOpen = (n) => shell.unlock.owned || (isOn('doku-meer') && freeSizeDone(puzzles, store.loadProgress(meta.id).stars, n));
  const sizeOf = (key) => RANDOM_TIERS.find((x) => x.key === key)?.n;
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const key = (r, c) => `${r},${c}`;
  const dogs = () => [...marks].filter(([, v]) => v === 'dog').map(([k]) => k.split(',').map(Number));

  shell.unlock.onChange(() => {
    if (onScreen('dogudoku-levels')) renderLevels();
  });
  shell.onShow((name) => {
    nav++;
    if (name === 'dogudoku-levels') renderLevels();
    if (name === 'dogudoku') requestAnimationFrame(fitBoard);
  });
  shell.onLangChange(() => {
    if (onScreen('dogudoku-levels')) renderLevels();
    if (current) {
      renderHud();
      renderRules();
      updateBoard();
    }
  });
  window.addEventListener('resize', () => onScreen('dogudoku') && fitBoard());

  // ---------- puzzle list ----------

  function renderLevels() {
    const box = $('#dogu-levels');
    box.textContent = '';
    refresh();
    pick();
    const six = sixPlus();
    const sizes = [...new Set(puzzles.map((p) => p.n))];
    const nextOpen = puzzles.find((p) => !progress.stars[p.id] && !locked(p) && levelShown(ageOf(p.n, six)));
    for (const n of sizes) {
      const head = box.appendChild(menuHead(t('dogudoku.size', { n }), { age: t('dogudoku.age', { age: ageOf(n, six) }) }));
      const grid = document.createElement('div');
      tagAges(ageOf(n, six), head, grid); // Leeftijden (ages.js): a size for older children than a parent's ages hides
      grid.className = 'level-grid dogu-grid';
      const tier = RANDOM_TIERS.find((x) => x.n === n);
      if (tier) {
        grid.appendChild(
          randomCard({
            t,
            tap,
            locked: !freshOpen(n),
            solved: store.loadRandomSolved(meta.id)[tier.key] || 0,
            onPlay: () => playRandom(tier.key),
            onLocked: () => shell.offerUnlock(t('random.lead')),
          }),
        );
      }
      for (const p of puzzles.filter((q) => q.n === n)) {
        const isLocked = locked(p);
        const stars = isLocked ? 0 : progress.stars[p.id] || 0;
        const b = levelCell({ num: p.id, stars, locked: isLocked, next: !!(nextOpen && nextOpen.id === p.id) });
        b.dataset.puzzle = String(p.id);
        if (isLocked) {
          b.setAttribute('aria-label', t('dogudoku.puzzleLocked', { n: p.id }));
          b.addEventListener('click', () => {
            tap();
            offer();
          });
        } else {
          b.setAttribute('aria-label', stars ? t('dogudoku.puzzleStars', { n: p.id, stars }) : t('dogudoku.puzzleOpen', { n: p.id }));
          b.addEventListener('click', () => {
            tap();
            play(p.id);
          });
        }
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  /** The app-wide offer, with a line about what it opens here. */
  function offer() {
    shell.offerUnlock(t('dogudoku.lockedLead', { free: puzzles.filter((p) => p.free).length || meta.free, total: puzzles.length || 60 }));
  }

  // ---------- playing ----------

  function play(id) {
    pick();
    const p = puzzles.find((q) => q.id === id); // with 'dogudoku-6plus' never a 4×4
    if (!p) return;
    if (locked(p)) {
      offer();
      return;
    }
    start(p);
  }

  /**
   * A random puzzle of one size (full version only). The unfinished one of this session comes
   * back first; `fresh` makes a new one, `seed` a given one (tests).
   */
  async function playRandom(key, { fresh = false, seed = null } = {}) {
    pick();
    if (!sizeOffered(sizeOf(key), sixPlus())) return; // 'dogudoku-6plus': no fresh 4×4 either
    if (!freshOpen(sizeOf(key))) {
      shell.offerUnlock(t('random.lead'));
      return;
    }
    if (randomBusy) return;
    const kept = !fresh && seed == null ? randomKept.get(key) : null;
    if (kept) {
      start(kept);
      return;
    }
    randomBusy = true;
    try {
      const token = nav;
      const stillWanted = () => nav === token && freshOpen(sizeOf(key));
      let p = null;
      for (let tries = 0; tries < 6; tries++) {
        const ready = seed == null ? ahead.get(key) : null;
        ahead.delete(key);
        p = await makeRandom(shell, 'dogudoku', 'randomPuzzle', [key, tries === 0 && seed != null ? seed : newSeed()], { ready, stillWanted });
        if (!p || seed != null || !seenBefore(p)) break; // a repeat of this session: make another
      }
      if (!p) return;
      remember(p);
      p.random = key;
      randomKept.set(key, p);
      start(p);
      // the next one of this size, made while the child plays (not while the app is in the background)
      if (seed == null && !document.hidden) ahead.set(key, generate('dogudoku', 'randomPuzzle', [key, newSeed()]).catch(() => null));
    } finally {
      randomBusy = false;
    }
  }

  const boardKey = (p) => JSON.stringify([p.n, p.regions, p.bushes, p.solution]);
  const seenBefore = (p) => recent.includes(boardKey(p));
  function remember(p) {
    recent.push(boardKey(p));
    if (recent.length > 30) recent.shift();
  }

  function start(p) {
    if (current && !solved) boards.set(current.id, { marks, hintsUsed });
    plays++;
    current = p;
    const kept = boards.get(p.id);
    marks = kept ? new Map(kept.marks) : new Map();
    hintsUsed = kept ? kept.hintsUsed : 0;
    solved = false;
    flash = null;
    buildBoard();
    renderHud();
    renderRules();
    updateBoard();
    shell.show('dogudoku');
    if (!seenHow()[p.tier]) showHow();
  }

  function showHow() {
    store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [current.tier]: true });
    const text = current.tier === 'tiny' ? t('dogudoku.howTiny') : t('dogudoku.how');
    shell.showOverlay({ art: dogSvg(3, { cls: 'ov-dog' }), title: t('dogudoku.howTitle'), speak: true, text, buttons: [[t('common.ok'), 'big primary', shell.hideOverlay]] });
  }

  function buildBoard() {
    const board = $('#dogu-board');
    const { n } = current;
    const regions = regionGrid(current);
    const bushes = bushSet(current);
    board.textContent = '';
    board.style.setProperty('--n', String(n));
    board.classList.toggle('tiny', current.tier === 'tiny');
    board.classList.remove('won');
    cells = [];
    for (let r = 0; r < n; r++) {
      const row = [];
      for (let c = 0; c < n; c++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dcell';
        b.dataset.r = String(r);
        b.dataset.c = String(c);
        const region = regions ? REGIONS[regions[r][c] % REGIONS.length] : GARDEN;
        b.style.background = regionBackground(region);
        if (regions) {
          const id = regions[r][c];
          // a thick line on the right/bottom where the next square is another colour (the board's
          // own border draws the outside)
          if (c < n - 1 && regions[r][c + 1] !== id) b.classList.add('er');
          if (r < n - 1 && regions[r + 1][c] !== id) b.classList.add('eb');
        }
        if (bushes.has(r * n + c)) {
          b.classList.add('bush');
          b.innerHTML = bushSvg();
        }
        b.style.setProperty('--i', String(r + c)); // stagger for the happy bounce
        board.appendChild(b);
        row.push(b);
      }
      cells.push(row);
    }
  }

  /** Breed per cell: by colour region, or by row on the youngest boards. */
  function breedAt(r, c) {
    const regions = regionGrid(current);
    return regions ? regions[r][c] : r;
  }

  function updateBoard() {
    if (!current) return;
    const { n } = current;
    const placed = dogs();
    const bad = conflicts(current, placed);
    const badCells = new Set(bad.flatMap((x) => x.cells.map(([r, c]) => key(r, c))));
    const sure = placed.filter(([r, c]) => !badCells.has(key(r, c)));
    // always finishable (Mark, 3 Dec 2026): no clash, but a row, column or colour has no free square
    // left; the wrong puppies and the shut unit's crosses get an orange ring and the line says so
    const stuck = new Set((solved ? [] : stuckMarks(current, marks)).map((m) => key(m.r, m.c)));
    const autoCross = autoOn();
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const b = cells[r][c];
        if (b.classList.contains('bush')) {
          b.setAttribute('aria-label', t('dogudoku.cellBush', { r: r + 1, c: c + 1 }));
          continue;
        }
        const m = marks.get(key(r, c));
        const ruled = !m && autoCross && current.tier !== 'tiny' && attacked(current, sure, r, c);
        const want = m === 'dog' ? `dog${breedAt(r, c)}` : m === 'cross' ? 'cross' : ruled ? 'ruled' : '';
        if (b.dataset.show !== want) {
          b.dataset.show = want;
          b.innerHTML = m === 'dog' ? dogSvg(breedAt(r, c)) : m === 'cross' ? crossSvg() : ruled ? crossSvg('auto') : '';
        }
        b.classList.toggle('bad', badCells.has(key(r, c)));
        b.classList.toggle('wayback', stuck.has(key(r, c)));
        b.classList.toggle('hinted', flash === key(r, c));
        const label = m === 'dog' ? 'dogudoku.cellDog' : m === 'cross' ? 'dogudoku.cellCross' : 'dogudoku.cellEmpty';
        b.setAttribute('aria-label', t(label, { r: r + 1, c: c + 1 }) + (stuck.has(key(r, c)) ? `, ${t('dogudoku.cellWayback')}` : ''));
      }
    }
    // the first broken rule lights up under the board, with a short line
    const first = bad[0]?.rule || '';
    for (const chip of document.querySelectorAll('#dogu-rules .rule')) chip.classList.toggle('oops', chip.dataset.rule === first);
    $('#dogu-status').textContent = first ? t(`dogudoku.oops.${first}`) : stuck.size ? t('dogudoku.stuck') : '';
    $('#dogu-status').classList.toggle('wayback', !first && stuck.size > 0);
    renderHint();
  }

  /** One tap: the youngest boards toggle a puppy; the others cycle empty -> cross -> puppy -> empty. */
  function cycle(r, c) {
    if (solved) return;
    const b = cells[r][c];
    if (b.classList.contains('bush')) {
      wiggle(b);
      flashRule('bush');
      return;
    }
    const k = key(r, c);
    const m = marks.get(k);
    let next;
    if (current.tier === 'tiny') next = m === 'dog' ? null : 'dog';
    else next = !m ? 'cross' : m === 'cross' ? 'dog' : null;
    set(r, c, next);
    if (next === 'dog') sfx.yip();
    else sfx.click();
    afterChange();
  }

  function set(r, c, v) {
    if (v) marks.set(key(r, c), v);
    else marks.delete(key(r, c));
  }

  function afterChange() {
    flash = null;
    updateBoard();
    if (isSolved(current, dogs())) win();
  }

  function wiggle(el) {
    el.classList.remove('wiggle');
    void el.offsetWidth; // restart the animation
    el.classList.add('wiggle');
  }

  function flashRule(rule) {
    const chip = document.querySelector(`#dogu-rules .rule[data-rule="${rule}"]`);
    if (chip) wiggle(chip);
    $('#dogu-status').textContent = t(`dogudoku.oops.${rule}`);
    $('#dogu-status').classList.remove('wayback');
  }

  // ---------- pointer: tap to cycle, drag over empty squares to cross them ----------

  let press = null; // { r, c, dragging, id }
  const board = $('#dogu-board');
  const cellAt = (x, y) => document.elementFromPoint(x, y)?.closest?.('.dcell');

  board.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.dcell');
    if (!cell || !current) return;
    press = { r: +cell.dataset.r, c: +cell.dataset.c, dragging: false, id: e.pointerId };
    sfx.unlock();
  });
  board.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id || current.tier === 'tiny' || solved) return;
    const cell = cellAt(e.clientX, e.clientY);
    if (!cell) return;
    const r = +cell.dataset.r;
    const c = +cell.dataset.c;
    if (!press.dragging && (r !== press.r || c !== press.c)) {
      press.dragging = true;
      crossIfEmpty(press.r, press.c);
    }
    if (press.dragging) crossIfEmpty(r, c);
  });
  const release = (e) => {
    if (!press || e.pointerId !== press.id) return;
    const p = press;
    press = null;
    if (e.type === 'pointerup' && !p.dragging) cycle(p.r, p.c);
    else if (p.dragging) afterChange();
  };
  board.addEventListener('pointerup', release);
  board.addEventListener('pointercancel', release);
  // keyboard (Enter/Space on a focused square) gives a click with detail 0; pointer clicks are handled above
  board.addEventListener('click', (e) => {
    const cell = e.target.closest('.dcell');
    if (cell && e.detail === 0) cycle(+cell.dataset.r, +cell.dataset.c);
  });

  function crossIfEmpty(r, c) {
    if (cells[r][c].classList.contains('bush') || marks.has(key(r, c))) return;
    marks.set(key(r, c), 'cross');
    updateBoard();
  }

  // ---------- hints ----------

  const hintLimit = () => HINTS[current?.tier] ?? 2;

  function renderHint() {
    const b = $('#dogu-hint');
    if (!current) return;
    const left = hintLimit() - hintsUsed;
    const unlimited = !Number.isFinite(hintLimit());
    b.querySelector('.count').textContent = unlimited ? '' : String(Math.max(0, left));
    b.classList.toggle('empty', !unlimited && left <= 0);
    b.setAttribute('aria-label', unlimited ? t('dogudoku.hintsUnlimited') : t('dogudoku.hintsLeft', { n: Math.max(0, left) }));
  }

  function hint() {
    if (!current || solved) return;
    if (hintsUsed >= hintLimit()) {
      $('#dogu-status').textContent = t('dogudoku.noHints');
      $('#dogu-status').classList.remove('wayback');
      wiggle($('#dogu-hint'));
      return;
    }
    const h = nextHint(current, marks, { autoCross: autoOn() });
    if (!h) return;
    hintsUsed++;
    set(h.r, h.c, h.to === 'empty' ? null : h.to);
    updateBoard();
    flash = key(h.r, h.c);
    updateBoard();
    if (h.to === 'dog') sfx.yip();
    if (isSolved(current, dogs())) win();
    else
      setTimeout(() => {
        if (flash === key(h.r, h.c)) {
          flash = null;
          updateBoard();
        }
      }, 1800);
  }

  $('#dogu-hint').addEventListener('click', () => {
    tap();
    hint();
  });

  // ---------- auto-cross ----------

  function renderAuto() {
    const b = $('#dogu-auto');
    b.hidden = !current || current.tier === 'tiny';
    b.setAttribute('aria-pressed', String(autoOn()));
  }
  $('#dogu-auto').addEventListener('click', () => {
    tap();
    store.saveGameOption(meta.id, 'autoCross', !autoOn());
    renderAuto();
    updateBoard();
  });

  // ---------- HUD and rules ----------

  function renderHud() {
    $('#dogu-title').textContent = current.random ? t('random.title') : t('dogudoku.puzzle', { n: current.id });
    $('#dogu-sub').textContent = t('dogudoku.size', { n: current.n });
    renderAuto();
    renderHint();
  }

  function renderRules() {
    const rules = rulesOf(current);
    const list = ['row', 'col'];
    if (rules.regions) list.push('region');
    if (rules.touch) list.push('touch');
    if (current.tier === 'tiny') list.push('bush');
    const box = $('#dogu-rules');
    box.textContent = '';
    box.classList.toggle('pictures', current.tier === 'tiny');
    for (const r of list) {
      const chip = document.createElement('li');
      chip.className = 'rule';
      chip.dataset.rule = r;
      chip.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${RULE_ART[r]}</svg><span></span>`;
      chip.querySelector('span').textContent = t(`dogudoku.rule.${r}`);
      box.appendChild(chip);
    }
  }

  /** The board as large as fits: square, between the HUD and the rule chips. */
  function fitBoard() {
    const stage = $('#dogu-stage');
    const rules = $('#dogu-rules');
    const side = window.innerWidth > window.innerHeight * 1.2; // sideways phone: rules beside the board
    stage.classList.toggle('side', side);
    const w = stage.clientWidth - 24 - (side ? rules.offsetWidth + 16 : 0);
    const h = stage.clientHeight - 16 - (side ? 0 : rules.offsetHeight + $('#dogu-status').offsetHeight + 16);
    const k = uiScale(); // larger on a classroom display (js/groot.js)
    const size = Math.max(160 * k, Math.floor(Math.min(w, h, 640 * k)));
    board.style.width = `${size}px`;
    board.style.height = `${size}px`;
  }

  // ---------- winning ----------

  function win() {
    solved = true;
    boards.delete(current.id);
    const stars = starsFor(hintsUsed);
    if (current.random) {
      // random puzzles keep no stars per board, only how many were solved
      store.recordRandomSolved(meta.id, current.random);
      randomKept.delete(current.random);
    } else store.recordStars(meta.id, current.id, stars);
    refresh();
    $('#dogu-status').textContent = '';
    board.classList.add('won');
    sfx.woof();
    const done = current;
    const token = plays;
    setTimeout(() => {
      if (token !== plays || !solved || current !== done || !onScreen('dogudoku')) return;
      showWinCard(done, stars);
    }, 1400);
  }

  function showWinCard(done, stars) {
    if (done.random) {
      shell.showOverlay({
        art: [0, 1, 2].map((k) => `<svg class="star ${k < stars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
        title: t(`dogudoku.win${stars}`),
        text: `${t('dogudoku.winText')} ${t('random.solved', { n: store.loadRandomSolved(meta.id)[done.random] || 1 })}`,
        buttons: [
          [t('random.new'), 'big primary', () => playRandom(done.random, { fresh: true })],
          [t('dogudoku.puzzles'), 'big secondary', () => shell.show('dogudoku-levels')],
        ],
      });
      return;
    }
    const nextAny = puzzles[puzzles.findIndex((q) => q.id === done.id) + 1];
    const sameSize = nextAny && nextAny.n === done.n; // "Next" never jumps to a bigger board
    const buttons = [];
    let text = t('dogudoku.winText');
    if (sameSize && !locked(nextAny)) {
      buttons.push([t('dogudoku.next'), 'big primary', () => play(nextAny.id)]);
    } else if (sameSize) {
      // the next one of this size is in the full version; the offer over the puzzle list, so
      // "Later" (or the gate, or the store) lands there and not on the solved board
      text = `${t('dogudoku.winText')} ${t('dogudoku.lastFree')}`;
      buttons.push([t('dogudoku.more'), 'big primary', () => (shell.show('dogudoku-levels'), offer())]);
    }
    // all the free puzzles of this size done (flag 'doku-meer', #269): a fresh one of this size first, free
    const tier = RANDOM_TIERS.find((x) => x.n === done.n);
    if (!shell.unlock.owned && tier && freshOpen(done.n)) {
      for (const b of buttons) b[1] = 'big secondary';
      buttons.unshift([t('random.new'), 'big primary', () => playRandom(tier.key, { fresh: true })]);
    }
    buttons.push([t('dogudoku.puzzles'), buttons.length ? 'big secondary' : 'big primary', () => shell.show('dogudoku-levels')]);
    shell.showOverlay({
      art: [0, 1, 2].map((k) => `<svg class="star ${k < stars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
      title: t(`dogudoku.win${stars}`),
      text,
      buttons,
    });
  }

  $('#dogu-back').addEventListener('click', () => {
    tap();
    leave();
  });

  function leave() {
    if (current && !solved) boards.set(current.id, { marks: new Map(marks), hintsUsed });
    shell.show('dogudoku-levels');
  }

  return {
    open() {
      if (loadFailed) {
        shell.showOverlay({ title: t('error.title'), text: t('dogudoku.loadError'), buttons: [[t('error.retry'), 'big primary', () => location.reload()]] });
        return;
      }
      pick();
      shell.show('dogudoku-levels');
    },
    leave,
    /** Load the puzzles; false if that failed (the tile then explains). */
    async init() {
      try {
        const res = await fetch(new URL('./puzzles.json', import.meta.url));
        if (!res.ok) throw new Error(`puzzles.json: HTTP ${res.status}`);
        all = await res.json();
        picked = null;
        pick();
        return true;
      } catch (err) {
        console.error(err);
        loadFailed = true;
        return false;
      }
    },
    testHook() {
      return {
        play: (id) => play(id),
        playRandom: (key, seed) => playRandom(key, { fresh: true, seed }),
        randomSolved: () => store.loadRandomSolved(meta.id),
        puzzle: () => (current ? { id: current.id, n: current.n, tier: current.tier, solution: current.solution.slice(), random: current.random || null } : null),
        state: () => ({ solved, hintsUsed, marks: Object.fromEntries(marks), status: $('#dogu-status').textContent, stuck: solved ? [] : stuckMarks(current, marks) }),
        hint: () => hint(),
        tapCell: (r, c) => cycle(r, c),
        count: () => (pick(), puzzles.length),
        free: () => (pick(), puzzles.filter((p) => p.free).map((p) => p.id)),
        sizes: () => (pick(), [...new Set(puzzles.map((p) => p.n))]),
      };
    },
  };
}
