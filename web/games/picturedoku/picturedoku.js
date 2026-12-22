// Picturedoku: a sudoku with pictures. Every picture goes once in every row, column and box.
// 4×4 for the youngest (pictures only), 6×6 and 9×9 for older children (who may switch to numbers).
// Two ways to play: tap a square, then a picture in the palette; or (from 6×6) pick a picture
// first and tap empty squares with it. On 4×4 only the first way. What a tap does is decided in
// input.js; a picture tap never changes a filled square the child did not just choose. The rules live in rules.js, the pictures in art.js; the shell (web/js/main.js)
// owns the overlay card, the sound settings and the purchase, and passes them in as `shell`.
//
// Always finishable (Mark, 3 Dec 2026: "games moeten altijd uitspeelbaar zijn"): a picture can break
// no rule and still not be the solution's, and then a square is left where nothing fits while the
// board shows no clash. In that position the pictures that do not belong get an orange ring and the
// line says to take them away (rules.js `stuckCells`), until the board can be finished again.
import { meta } from './meta.js';
import { parse, conflicts, candidates, peers, isSolved, nextHint, starsFor, boxOf, stuckCells, FOUR_PLUS, AGE_4PLUS, shownPuzzles } from './rules.js';
import { pictureSvg, numberSvg } from './art.js';
import * as input from './input.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { makeRandom, newSeed, randomCard, freeSizeDone } from '../../js/random.js';
import { isOn, markTest } from '../../js/release.js';
import { RANDOM_TIERS } from './generate.js';
import { foldLocked } from '../../js/fold.js';
import { levelCell, menuHead } from '../../js/menu.js';
import { uiScale } from '../../js/groot.js';
import { tagAges, levelShown } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';

// Willekeurig per age (the design round of 22 Dec 2026, docs/plans/designs-2026-12.md: "Willekeurige puzzels, ook voor de
// jongste"): each size's Willekeurig card at the end of its puzzles, named by its age; the 4×4's is a very easy 4×4
// (RANDOM_TIERS 's4e') and free like the free 4×4s, the 6×6's and 9×9's as before. Off: the cards of before.
const WILLEKEURIG = 'picturedoku-willekeurig';
export const AGE = Object.freeze({ 4: 3, 6: 6, 9: 8 }); // board size -> from what age (rules.js AGE_4PLUS with 'picturedoku-4plus')
export const HINTS = Object.freeze({ tiny: Infinity, small: 3, full: 3 }); // hints per puzzle

// Small pictures for the rule chips under the board.
const RULE_ART = {
  row: '<rect x="2" y="9" width="20" height="6" rx="2" fill="#fff" stroke="currentColor" stroke-width="1.6"/><circle cx="7" cy="12" r="1.8" fill="#e5484d"/><circle cx="12" cy="12" r="1.8" fill="#ffc531"/><circle cx="17" cy="12" r="1.8" fill="#8e5bd6"/>',
  col: '<rect x="9" y="2" width="6" height="20" rx="2" fill="#fff" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="7" r="1.8" fill="#e5484d"/><circle cx="12" cy="12" r="1.8" fill="#ffc531"/><circle cx="12" cy="17" r="1.8" fill="#8e5bd6"/>',
  box: '<rect x="4" y="4" width="16" height="16" rx="2.5" fill="#fff" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="9" r="1.9" fill="#e5484d"/><circle cx="15" cy="9" r="1.9" fill="#ffc531"/><circle cx="9" cy="15" r="1.9" fill="#8e5bd6"/><circle cx="15" cy="15" r="1.9" fill="#ff8a3d"/>',
};
const PENCIL = '<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19z" fill="#ffd23f" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M13.5 7l3.5 3.5M4 20l4.5-1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
const ERASER = '<path d="M9 20h11M4.6 14.6 13.4 5.8a2 2 0 0 1 2.8 0l3.9 3.9a2 2 0 0 1 0 2.8L12 20H8.6l-4-4a1 1 0 0 1 0-1.4z" fill="#ffb3c7" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M8.5 10.7l5.8 5.8" stroke="currentColor" stroke-width="1.8"/>';
const UNDO = '<path d="M9 7 4.5 11.5 9 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 11.5h9a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>';

export function createPicturedoku(shell) {
  const { t, tap } = shell;
  // { stars: { id: 1-3 } }, read from the save each time (a kept copy could be older than the save)
  let progress = store.loadProgress(meta.id);
  const refresh = () => (progress = store.loadProgress(meta.id));
  // options are read from the save when used (a kept copy could be older than the save, after a
  // failed read that a later read recovered)
  const numbersOn = () => store.loadGameOption(meta.id, 'numbers', false) === true;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  let all = []; // every puzzle of puzzles.json
  // the ones a child sees, in the list's order (rules.js shownPuzzles): with 'picturedoku-4plus' the starters first
  const puzzles = () => shownPuzzles(all, isOn(FOUR_PLUS));
  const ageOf = (n) => (isOn(FOUR_PLUS) ? AGE_4PLUS : AGE)[n];
  let loadFailed = false;
  let current = null; // the puzzle on the board
  let board = []; // n*n: 0 empty, 1..n a picture
  let given = []; // n*n booleans: fixed pictures
  let notes = []; // n*n bitmasks of pencil pictures
  let undo = []; // [[{ i, v, notes }, ...], ...] one entry per action
  let selected = -1; // the chosen square
  let brush = 0; // a picture picked first (1..n), or -1 for the eraser, 0 for none
  let pencil = false;
  let hintsUsed = 0;
  let solved = false;
  let flash = -1; // the last hint's square, highlighted for a moment
  let notice = ''; // a short line under the board until the next action (fixed picture, hint, ...)
  let plays = 0; // counts boards opened, so a late win card never lands on a newer board
  const boards = new Map(); // unfinished boards of this session, so leaving a puzzle loses nothing
  let cells = [];
  const randomKept = new Map(); // tier key -> this session's unfinished random puzzle
  let randomBusy = false;
  let nav = 0; // counts screen changes: a random puzzle that arrives after the child left is dropped

  const locked = (p) => !p.free && !shell.unlock.owned;
  // fresh puzzles of size n: the full version, or (flag 'doku-meer', #269) every free puzzle of that size has stars (the
  // starters of 'picturedoku-4plus' not counted: a card that was open never closes because the flag came on)
  const freshOpen = (n) => shell.unlock.owned || (isOn('doku-meer') && freeSizeDone(shownPuzzles(all, false), store.loadProgress(meta.id).stars, n));
  const sizeOf = (key) => RANDOM_TIERS.find((x) => x.key === key)?.n;
  const perAge = () => isOn(WILLEKEURIG);
  // the random kind of a size's card: per age the 4×4's is the youngest's very easy one
  const randomKey = (n) => RANDOM_TIERS.find((x) => x.n === n && !!x.easy === (perAge() && n === 4))?.key;
  // the age a size's card names (per age): the 4×4 from 3 (from 4 with 'picturedoku-4plus') to 5
  const bandOf = (n) => (n === 4 ? `${ageOf(4)}-5` : n === 6 ? '6-7' : '8-10');
  // a random puzzle open: the youngest's very easy 4×4 like the free 4×4s; the rest as fresh puzzles of their size
  const randomOpen = (key) => (RANDOM_TIERS.find((x) => x.key === key)?.easy ? puzzles().some((p) => p.n === 4 && !locked(p)) : freshOpen(sizeOf(key)));
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const asNumbers = () => numbersOn() && current && current.n > 4;
  const art = (v, opts) => (asNumbers() ? numberSvg(v, opts) : pictureSvg(v, opts));
  const picName = (v) => (asNumbers() ? String(v) : t(`pdoku.pic.${v}`));

  shell.unlock.onChange(() => {
    if (onScreen('picturedoku-levels')) renderLevels();
  });
  shell.onShow((name) => {
    nav++;
    if (name === 'picturedoku-levels') renderLevels();
    if (name === 'picturedoku') requestAnimationFrame(fitBoard);
  });
  shell.onLangChange(() => {
    if (onScreen('picturedoku-levels')) renderLevels();
    if (current) {
      renderHud();
      renderRules();
      renderPalette();
      updateBoard();
    }
  });
  window.addEventListener('resize', () => onScreen('picturedoku') && fitBoard());

  // ---------- puzzle list ----------

  function renderLevels() {
    const box = $('#pdoku-levels');
    box.textContent = '';
    refresh();
    const list = puzzles();
    const sizes = [...new Set(list.map((p) => p.n))];
    const nextOpen = list.find((p) => !progress.stars[p.id] && !locked(p) && levelShown(ageOf(p.n)));
    for (const n of sizes) {
      const head = box.appendChild(menuHead(t('pdoku.size', { n }), { age: t('pdoku.age', { age: ageOf(n) }) }));
      const grid = document.createElement('div');
      tagAges(ageOf(n), head, grid); // Leeftijden (ages.js): a size for older children than a parent's ages hides
      // acceptance only (release.js): "vanaf 4 jaar" on the 4×4 is there because of 'picturedoku-4plus'
      if (AGE[n] !== AGE_4PLUS[n]) markTest(head, FOUR_PLUS);
      grid.className = 'level-grid dogu-grid';
      const tier = RANDOM_TIERS.find((x) => x.n === n);
      if (tier && !perAge()) {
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
      for (const p of list.filter((q) => q.n === n)) {
        const isLocked = locked(p);
        const stars = isLocked ? 0 : progress.stars[p.id] || 0;
        // the number a child sees is the puzzle's place in the list (its id with the flag off; with the starters first
        // they are 1-3); the save keys stars by id (data-puzzle)
        const num = list.indexOf(p) + 1;
        const b = levelCell({ num, stars, locked: isLocked, next: !!(nextOpen && nextOpen.id === p.id) });
        b.dataset.puzzle = String(p.id);
        if (p.starter) markTest(b, FOUR_PLUS); // acceptance only: the three starters of 'picturedoku-4plus'
        if (isLocked) {
          b.setAttribute('aria-label', t('pdoku.puzzleLocked', { n: num }));
          b.addEventListener('click', () => {
            tap();
            offer();
          });
        } else {
          b.setAttribute('aria-label', stars ? t('pdoku.puzzleStars', { n: num, stars }) : t('pdoku.puzzleOpen', { n: num }));
          b.addEventListener('click', () => {
            tap();
            play(p.id);
          });
        }
        grid.appendChild(b);
      }
      const key = perAge() && randomKey(n);
      if (key) {
        // Willekeurig for this age, at the end of its size's puzzles
        const card = randomCard({
          t,
          tap,
          title: `${t('random.play')} · ${bandOf(n)}`,
          locked: !randomOpen(key),
          solved: store.loadRandomSolved(meta.id)[key] || 0,
          onPlay: () => playRandom(key),
          onLocked: () => shell.offerUnlock(t('random.lead')),
        });
        card.dataset.tier = key;
        grid.appendChild(markTest(card, WILLEKEURIG)); // acceptance only: the red mark while the flag is 'test'
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  /** The app-wide offer, with a line about what it opens here. */
  function offer() {
    const list = puzzles();
    shell.offerUnlock(t('pdoku.lockedLead', { free: list.filter((p) => p.free).length || meta.free, total: list.length || 60 }));
  }

  // ---------- playing ----------

  function keep() {
    if (current && !solved) boards.set(current.id, { board: board.slice(), notes: notes.slice(), undo: undo.slice(), hintsUsed });
  }

  function play(id) {
    const p = puzzles().find((q) => q.id === id); // with the flag off never a starter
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
    if (!randomOpen(key)) {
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
      const p = await makeRandom(shell, 'picturedoku', 'randomPuzzle', [key, seed ?? newSeed()], { stillWanted: () => nav === token && randomOpen(key) });
      if (!p) return;
      p.random = key;
      randomKept.set(key, p);
      start(p);
    } finally {
      randomBusy = false;
    }
  }

  function start(p) {
    keep();
    plays++;
    current = p;
    const start = parse(p.givens);
    given = start.map(Boolean);
    const kept = boards.get(p.id);
    board = kept ? kept.board.slice() : start;
    notes = kept ? kept.notes.slice() : new Array(start.length).fill(0);
    undo = kept ? kept.undo.slice() : [];
    hintsUsed = kept ? kept.hintsUsed : 0;
    solved = false;
    selected = -1;
    brush = 0;
    pencil = false;
    flash = -1;
    notice = '';
    buildBoard();
    renderHud();
    renderRules();
    renderPalette();
    updateBoard();
    shell.show('picturedoku');
    if (!seenHow()[p.tier]) showHow();
  }

  function showHow() {
    store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [current.tier]: true });
    const text = current.tier === 'tiny' ? t('pdoku.howTiny') : t('pdoku.how');
    shell.showOverlay({ art: pictureSvg(1, { cls: 'ov-pic' }), title: t('pdoku.howTitle'), speak: true, text, buttons: [[t('common.ok'), 'big primary', shell.hideOverlay]] });
  }

  function buildBoard() {
    const el = $('#pdoku-board');
    const { n } = current;
    const [bh, bw] = boxOf(n);
    el.textContent = '';
    el.style.setProperty('--n', String(n));
    el.dataset.n = String(n);
    el.classList.remove('won');
    cells = [];
    for (let i = 0; i < n * n; i++) {
      const r = Math.floor(i / n);
      const c = i % n;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pcell';
      b.dataset.i = String(i);
      // thick lines between boxes (the board's own border draws the outside)
      if (c < n - 1 && (c + 1) % bw === 0) b.classList.add('er');
      if (r < n - 1 && (r + 1) % bh === 0) b.classList.add('eb');
      if (given[i]) b.classList.add('given');
      b.style.setProperty('--i', String(r + c)); // stagger for the happy bounce
      el.appendChild(b);
      cells.push(b);
    }
  }

  function notesHtml(mask) {
    const { n } = current;
    let html = '';
    for (let v = 1; v <= n; v++) html += `<span class="note">${mask & (1 << v) ? art(v) : ''}</span>`;
    return `<span class="notes n${n}">${html}</span>`;
  }

  function updateBoard() {
    if (!current) return;
    const { n } = current;
    const bad = conflicts(n, board);
    const badCells = new Set(bad.flatMap((x) => x.cells));
    const stuck = new Set(solved ? [] : stuckCells(current, board));
    const zone = new Set(bad.length ? zoneOf(bad[0]) : []);
    const peer = selected >= 0 ? new Set(peers(n)[selected]) : new Set();
    const sameValue = selected >= 0 ? board[selected] : brush > 0 ? brush : 0;
    for (let i = 0; i < n * n; i++) {
      const b = cells[i];
      const v = board[i];
      const want = v ? `v${v}${asNumbers() ? 'n' : ''}` : notes[i] ? `m${notes[i]}${asNumbers() ? 'n' : ''}` : '';
      if (b.dataset.show !== want) {
        b.dataset.show = want;
        b.innerHTML = v ? art(v) : notes[i] ? notesHtml(notes[i]) : '';
      }
      b.classList.toggle('sel', i === selected);
      b.classList.toggle('peer', peer.has(i));
      b.classList.toggle('same', !!sameValue && v === sameValue && i !== selected);
      b.classList.toggle('bad', badCells.has(i));
      b.classList.toggle('wayback', stuck.has(i));
      b.classList.toggle('zone', zone.has(i));
      b.classList.toggle('hinted', i === flash);
      b.setAttribute('aria-label', stuck.has(i) ? `${cellLabel(i)}, ${t('pdoku.cellWayback')}` : cellLabel(i));
      b.setAttribute('aria-pressed', String(i === selected));
    }
    // the first broken rule lights up under the board, with a short line
    const first = bad[0]?.rule || '';
    for (const chip of document.querySelectorAll('#pdoku-rules .rule')) chip.classList.toggle('oops', chip.dataset.rule === first);
    // a line about the last action (fixed picture, hint) wins; a clash keeps its red outline either way
    $('#pdoku-status').textContent = notice || (first ? t(`pdoku.oops.${first}`) : stuck.size ? t(stuck.size === 1 ? 'pdoku.stuck1' : 'pdoku.stuck') : '');
    $('#pdoku-status').classList.toggle('wayback', !notice && !first && stuck.size > 0);
    renderPaletteState();
    renderHint();
    $('#pdoku-undo').disabled = !undo.length || solved;
    $('#pdoku-erase').disabled = solved;
    $('#pdoku-pencil').disabled = solved;
  }

  /** Every square of the row, column or box a conflict is in. */
  function zoneOf(conflict) {
    const { n } = current;
    const a = conflict.cells[0];
    if (conflict.rule === 'row') return [...Array(n).keys()].map((c) => Math.floor(a / n) * n + c);
    if (conflict.rule === 'col') return [...Array(n).keys()].map((r) => r * n + (a % n));
    return [a, ...peers(n)[a]].filter((j) => sameBox(a, j));
  }

  function sameBox(a, b) {
    const { n } = current;
    const [bh, bw] = boxOf(n);
    return Math.floor(a / n / bh) === Math.floor(b / n / bh) && Math.floor((a % n) / bw) === Math.floor((b % n) / bw);
  }

  function cellLabel(i) {
    const { n } = current;
    const pos = { r: Math.floor(i / n) + 1, c: (i % n) + 1 };
    if (board[i]) return t(given[i] ? 'pdoku.cellGiven' : 'pdoku.cellPic', { ...pos, pic: picName(board[i]) });
    if (notes[i]) {
      const pics = [];
      for (let v = 1; v <= n; v++) if (notes[i] & (1 << v)) pics.push(picName(v));
      return t('pdoku.cellNotes', { ...pos, pics: pics.join(', ') });
    }
    return t('pdoku.cellEmpty', pos);
  }

  /** Change squares as one undoable action. changes: [[i, value, notesMask], ...] */
  function apply(changes) {
    const before = changes.map(([i]) => ({ i, v: board[i], notes: notes[i] }));
    let changed = false;
    for (const [i, v, m] of changes) {
      if (board[i] !== v || notes[i] !== m) changed = true;
      board[i] = v;
      notes[i] = m;
    }
    if (changed) undo.push(before);
    return changed;
  }

  function afterChange() {
    flash = -1;
    updateBoard();
    if (board.every(Boolean) && isSolved(current, board)) win();
  }

  /** Carry out what input.js decided for a tap. */
  function run(r) {
    selected = r.selected;
    brush = r.brush;
    notice = r.notice ? t(`pdoku.${r.notice}`) : '';
    for (const i of r.wiggle) wiggle(cells[i]);
    const changed = r.changes.length > 0 && apply(r.changes);
    if (r.sound === 'click') sfx.click();
    else if (Array.isArray(r.sound) && changed) sfx.plink(r.sound[1]);
    if (changed) afterChange();
    else updateBoard();
  }

  const inputState = () => ({ n: current.n, tier: current.tier, board, notes, given, selected, brush, pencil });

  function tapCell(i) {
    if (!current || solved) return;
    sfx.unlock();
    run(input.tapCell(inputState(), i));
  }

  function tapPalette(v) {
    if (!current || solved) return;
    sfx.unlock();
    run(input.tapPicture(inputState(), v));
  }

  function erase() {
    if (!current || solved) return;
    run(input.tapEraser(inputState()));
  }

  function undoLast() {
    if (!current || solved || !undo.length) return;
    notice = '';
    selected = -1;
    for (const { i, v, notes: m } of undo.pop()) {
      board[i] = v;
      notes[i] = m;
    }
    sfx.click();
    flash = -1;
    updateBoard();
  }

  function wiggle(el) {
    el.classList.remove('wiggle');
    void el.offsetWidth; // restart the animation
    el.classList.add('wiggle');
  }

  // ---------- palette and tools ----------

  function renderPalette() {
    const box = $('#pdoku-palette');
    box.textContent = '';
    box.dataset.n = String(current.n);
    for (let v = 1; v <= current.n; v++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pick';
      b.dataset.v = String(v);
      b.innerHTML = art(v);
      b.setAttribute('aria-label', t('pdoku.pick', { pic: picName(v) }));
      b.addEventListener('click', () => tapPalette(v));
      box.appendChild(b);
    }
    $('#pdoku-pencil').hidden = current.tier === 'tiny';
  }

  function renderPaletteState() {
    const { n } = current;
    const count = new Array(n + 1).fill(0);
    for (const v of board) if (v) count[v]++;
    for (const b of document.querySelectorAll('#pdoku-palette .pick')) {
      const v = Number(b.dataset.v);
      b.classList.toggle('armed', brush === v);
      b.classList.toggle('done', count[v] >= n); // every one of this picture is placed
      b.setAttribute('aria-pressed', String(brush === v));
    }
    const er = $('#pdoku-erase');
    er.classList.toggle('armed', brush === -1);
    er.setAttribute('aria-pressed', String(brush === -1));
    $('#pdoku-pencil').setAttribute('aria-pressed', String(pencil));
    $('#pdoku-board').classList.toggle('pencil', pencil);
    $('#pdoku-board').classList.toggle('brushing', brush !== 0);
  }

  $('#pdoku-pencil').addEventListener('click', () => {
    tap();
    pencil = !pencil;
    updateBoard();
  });
  $('#pdoku-erase').addEventListener('click', () => {
    sfx.unlock();
    erase();
  });
  $('#pdoku-undo').addEventListener('click', () => {
    sfx.unlock();
    undoLast();
  });

  // squares: every way of pressing a button (finger, mouse, keyboard) ends in a click
  $('#pdoku-board').addEventListener('click', (e) => {
    const cell = e.target.closest('.pcell');
    if (cell) tapCell(Number(cell.dataset.i));
  });

  // ---------- hints ----------

  const hintLimit = () => HINTS[current?.tier] ?? 3;

  function renderHint() {
    const b = $('#pdoku-hint');
    if (!current) return;
    const left = hintLimit() - hintsUsed;
    const unlimited = !Number.isFinite(hintLimit());
    b.querySelector('.count').textContent = unlimited ? '' : String(Math.max(0, left));
    b.classList.toggle('empty', !unlimited && left <= 0);
    b.setAttribute('aria-label', unlimited ? t('pdoku.hintsUnlimited') : t('pdoku.hintsLeft', { n: Math.max(0, left) }));
  }

  function hint() {
    if (!current || solved) return;
    if (hintsUsed >= hintLimit()) {
      notice = t('pdoku.noHints');
      updateBoard();
      wiggle($('#pdoku-hint'));
      return;
    }
    const h = nextHint(current, board);
    if (!h) return;
    hintsUsed++;
    const changes = [[h.cell, h.to, 0]];
    if (h.to > 0) for (const j of peers(current.n)[h.cell]) if (notes[j] & (1 << h.to)) changes.push([j, board[j], notes[j] & ~(1 << h.to)]);
    if (apply(changes)) undo.pop(); // a hint is not undone with the undo button...
    // ...and older undo steps never bring back what was in the squares the hint changed
    const touched = new Set(changes.map(([i]) => i));
    undo = undo.map((step) => step.filter((x) => !touched.has(x.i))).filter((step) => step.length);
    selected = -1; // the hinted square only flashes, so the next picture tap cannot overwrite it
    brush = 0;
    flash = h.cell;
    notice = t(h.why === 'wrong' ? 'pdoku.hintWrong' : h.why === 'only' ? 'pdoku.hintOnly' : 'pdoku.hintFill');
    updateBoard();
    if (h.to > 0) sfx.plink(h.to);
    if (board.every(Boolean) && isSolved(current, board)) win();
    else
      setTimeout(() => {
        if (flash === h.cell) {
          flash = -1;
          updateBoard();
        }
      }, 1800);
  }

  $('#pdoku-hint').addEventListener('click', () => {
    tap();
    hint();
  });

  // ---------- numbers instead of pictures (6×6 and 9×9) ----------

  function renderNumbers() {
    const b = $('#pdoku-numbers');
    b.hidden = !current || current.n === 4;
    b.setAttribute('aria-pressed', String(numbersOn()));
  }
  $('#pdoku-numbers').addEventListener('click', () => {
    tap();
    store.saveGameOption(meta.id, 'numbers', !numbersOn());
    renderNumbers();
    renderPalette();
    updateBoard();
  });

  // ---------- HUD and rules ----------

  function renderHud() {
    // the number the list shows: the puzzle's place (its id with 'picturedoku-4plus' off)
    $('#pdoku-title').textContent = current.random ? t('random.title') : t('pdoku.puzzle', { n: puzzles().indexOf(current) + 1 || current.id });
    $('#pdoku-sub').textContent = t('pdoku.size', { n: current.n });
    renderNumbers();
    renderHint();
  }

  function renderRules() {
    const box = $('#pdoku-rules');
    box.textContent = '';
    box.classList.add('pictures'); // pictures only, to keep the board big (the text stays for screen readers)
    for (const r of ['row', 'col', 'box']) {
      const chip = document.createElement('li');
      chip.className = 'rule';
      chip.dataset.rule = r;
      chip.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${RULE_ART[r]}</svg><span></span>`;
      chip.querySelector('span').textContent = t(`pdoku.rule.${r}`);
      box.appendChild(chip);
    }
  }

  /** The board as large as fits: square, between the HUD and the palette. */
  function fitBoard() {
    const stage = $('#pdoku-stage');
    const side = window.innerWidth > window.innerHeight * 1.2; // sideways phone: palette beside the board
    stage.classList.toggle('side', side);
    const panel = $('#pdoku-stage .pdoku-side');
    const w = stage.clientWidth - 24 - (side ? panel.offsetWidth + 16 : 0);
    const h = stage.clientHeight - 16 - (side ? 0 : panel.offsetHeight + 12);
    const k = uiScale(); // larger on a classroom display (js/groot.js)
    const size = Math.max(160 * k, Math.floor(Math.min(w, h, 640 * k)));
    const el = $('#pdoku-board');
    el.style.width = `${size}px`;
    el.style.height = `${size}px`;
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
    selected = -1;
    brush = 0;
    notice = '';
    updateBoard();
    $('#pdoku-board').classList.add('won');
    sfx.chime();
    const done = current;
    const token = plays;
    setTimeout(() => {
      if (token !== plays || !solved || current !== done || !onScreen('picturedoku')) return;
      showWinCard(done, stars);
    }, 1400);
  }

  function showWinCard(done, stars) {
    if (done.random) {
      shell.showOverlay({
        art: [0, 1, 2].map((k) => `<svg class="star ${k < stars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
        title: t(`pdoku.win${stars}`),
        text: `${t('pdoku.winText')} ${t('random.solved', { n: store.loadRandomSolved(meta.id)[done.random] || 1 })}`,
        buttons: [
          [t('random.new'), 'big primary', () => playRandom(done.random, { fresh: true })],
          [t('pdoku.puzzles'), 'big secondary', () => shell.show('picturedoku-levels')],
        ],
      });
      return;
    }
    const list = puzzles();
    const nextAny = list[list.indexOf(done) + 1];
    const sameSize = nextAny && nextAny.n === done.n; // "Next" never jumps to a bigger board
    const buttons = [];
    let text = t('pdoku.winText');
    if (sameSize && !locked(nextAny)) {
      buttons.push([t('pdoku.next'), 'big primary', () => play(nextAny.id)]);
    } else if (sameSize) {
      // the next one of this size is in the full version; the offer over the puzzle list, so
      // "Later" (or the gate, or the store) lands there and not on the solved board
      text = `${t('pdoku.winText')} ${t('pdoku.lastFree')}`;
      buttons.push([t('pdoku.more'), 'big primary', () => (shell.show('picturedoku-levels'), offer())]);
    }
    // all the free puzzles of this size done (flag 'doku-meer', #269): a fresh one of this size first, free
    const tier = RANDOM_TIERS.find((x) => x.n === done.n);
    if (!shell.unlock.owned && tier && freshOpen(done.n)) {
      for (const b of buttons) b[1] = 'big secondary';
      buttons.unshift([t('random.new'), 'big primary', () => playRandom(tier.key, { fresh: true })]);
    }
    buttons.push([t('pdoku.puzzles'), buttons.length ? 'big secondary' : 'big primary', () => shell.show('picturedoku-levels')]);
    shell.showOverlay({
      art: [0, 1, 2].map((k) => `<svg class="star ${k < stars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
      title: t(`pdoku.win${stars}`),
      text,
      buttons,
    });
  }

  $('#pdoku-back').addEventListener('click', () => {
    tap();
    leave();
  });

  function leave() {
    keep();
    shell.show('picturedoku-levels');
  }

  // the tool buttons' pictures
  $('#pdoku-pencil').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${PENCIL}</svg>`);
  $('#pdoku-erase').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${ERASER}</svg>`);
  $('#pdoku-undo').insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${UNDO}</svg>`);

  return {
    open() {
      if (loadFailed) {
        shell.showOverlay({ title: t('error.title'), text: t('pdoku.loadError'), buttons: [[t('error.retry'), 'big primary', () => location.reload()]] });
        return;
      }
      shell.show('picturedoku-levels');
    },
    leave,
    /** Load the puzzles; false if that failed (the tile then explains). */
    async init() {
      try {
        const res = await fetch(new URL('./puzzles.json', import.meta.url));
        if (!res.ok) throw new Error(`puzzles.json: HTTP ${res.status}`);
        all = await res.json();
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
        puzzle: () => (current ? { id: current.id, n: current.n, tier: current.tier, givens: current.givens, solution: current.solution, random: current.random || null } : null),
        state: () => ({ solved, hintsUsed, board: board.slice(), selected, brush, pencil, status: $('#pdoku-status').textContent, stuck: solved ? [] : stuckCells(current, board) }),
        hint: () => hint(),
        tapCell: (i) => tapCell(i),
        tapPalette: (v) => tapPalette(v),
        count: () => puzzles().length,
        free: () => puzzles().filter((p) => p.free).map((p) => p.id),
        candidates: (i) => candidates(current.n, board, i),
      };
    },
  };
}
