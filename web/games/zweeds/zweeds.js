// Zweedse puzzel (Picture Crossword): a small crossword whose clue cells hold a picture (from 8 on
// sometimes a little sentence, read in the clue bar) with an arrow. The child taps a clue or a
// letter square to pick a word and types its letters on the big keys below (or the device's
// keyboard). A word turns green when it is right and is then kept; a word that is full but not right
// only says "Bijna!". Help marks the letters that are not right yet (orange), or gives the next
// letter, so a child is never stuck. Stars count only the help asked. No timers, no voice; the
// sounds are the shell's. Rules and the generator: rules.js.
//
// Saved (games.zweeds): stars per round (only ever raised), random puzzles done per tier, the
// how-to cards seen and the last tier (`lastTier`). The puzzle in hand is kept while the app stays
// open ("Verder puzzelen").
import { meta } from './meta.js';
import { TIERS, TIER_IDS, ROUNDS_PER_TIER, starsFor, makePuzzle, menuSeed, rememberWords, firstWord, emptyFill, wordRight, allRight, wordsAt, typeLetter, wipeLetter, helpFor, nextOpen, cellKey } from './rules.js';
import { tileSvg, howSvg, arrowSvg, bubbleSvg } from './art.js';
import { wordPictureSvg } from '../letters/pictures.js';
import { upper as caps, lower, wordsInCaps, named as nounOf, letterName } from '../letters/alphabet.js';
import { alphabetFor } from '../letters/words.js';
import * as store from '../../js/storage.js';
import { newSeed, randomCard } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { isOn, markTest } from '../../js/release.js';
import { menuLine, levelCell } from '../../js/menu.js';
import { getLang } from '../../js/i18n.js';
import { cameoSvg } from '../aankleden/wardrobe.js'; // the dressed-up friend cheers on the end card

export { tileSvg };
import { uiScale } from '../../js/groot.js';
import { tagAges, shownOr, levelShown } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const END_MS = 900;
// Willekeurig per age (the design round of 22 Dec 2026, docs/plans/designs-2026-12.md: "Willekeurige puzzels, ook voor de
// jongste"): a Willekeurig card under every age's puzzles, as open as that age's random play (4-5 free), each press a new
// mini of that age. Off: the one card for the last age, full version only, as before.
const WILLEKEURIG = 'zweeds-willekeurig';
const WIPE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 9l5 6M17 9l-5 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

/** The biggest square per age: the mini of 4-5 gets the biggest letters. */
const MAX_CELL = { t1: 128, t2: 104, t3: 96 };

export function createZweeds(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const randomDone = () => store.loadRandomSolved(meta.id);
  const lastTier = () => {
    const v = store.loadGameOption(meta.id, 'lastTier', 't1');
    return TIER_IDS.includes(v) ? v : 't1';
  };
  const locked = (tier, id = null) => meta.isLocked({ tier, id }, owned());
  const perAge = () => isOn(WILLEKEURIG); // a Willekeurig card per age, 4-5 free
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  // German with the release flag woorden-de-2 (the words of letters/lexicon-de.js; without it a German app never shows this game)
  // French with the release flag woorden-fr (letters/lexicon-fr.js), the same way
  const lang = () => (getLang() === 'en' ? 'en' : getLang() === 'de' && isOn('woorden-de-2') ? 'de' : getLang() === 'fr' && isOn('woorden-fr') ? 'fr' : 'nl');
  // a written clue: the German lexicon's own sentence, else the strings' clue of an older word
  const clueText = (w) => w.text || t(`zweeds.clue.${w.clue}`);
  // German nouns are written with a capital: the German crossword shows its words in capitals (HUND, KÄSE; the
  // ß stays ß, letters/alphabet.js)
  const shown = (word) => (game && wordsInCaps(game.lang) ? caps(word) : word);
  // and names a word in a sentence the way German writes a noun (Hund)
  const named = (word) => (game ? nounOf(game.lang, word) : word);

  // { tier, roundId, seed, lang, p, fill, given (Set of "r,c"), marks (Set), right (Set of word index),
  //   sel (word index), k (cursor in the word), hints, said, sayArgs, done }
  let game = null;
  let plays = 0;
  let timer = null;
  // the word shown above a picture clue (Mark, 4 Dec 2026: "zweeds een hover met woord als het kan"):
  // on hover with a mouse (CSS), and on touch by a long press or a second tap on the picked clue
  let tipAt = -1;
  let tipTimer = null;
  let pressTimer = null;
  let press = null; // { id, x, y, i, shown } of a finger held on a picture clue
  let eatClick = false; // the click after a long press only showed the word: it picks nothing
  // the words of this session's fresh and random puzzles per age and language, oldest first
  // (zweeds-meer): the next one takes other words first; kept while the app stays open
  const recent = {};
  const more = () => isOn('zweeds-meer');
  /** Every puzzle of this age has stars: from then on a menu puzzle is a fresh one (zweeds-meer). */
  const tierDone = (tier) => Array.from({ length: ROUNDS_PER_TIER }, (_, k) => `${tier}-${k + 1}`).every((id) => (stars()[id] || 0) > 0);

  shell.unlock.onChange(() => {
    if (onScreen('zweeds-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'zweeds-menu') renderMenu();
    if (name === 'zweeds' && game) fitGrid();
  });
  shell.onLangChange(() => {
    if (onScreen('zweeds-menu')) renderMenu();
    if (game && !game.done && game.lang !== lang()) {
      // the words are the language's own: the same round in the new language, from the start
      const L = lang();
      const seed = game.roundId && !game.anew ? menuSeed(game.roundId, L, more()) : game.seed;
      Object.assign(game, fresh(game.tier, L, seed, !game.roundId || game.anew));
    }
    if (game) render();
  });
  // the status line, the clue bar or the keys change height (a sentence clue, another row of keys):
  // the grid is fitted again, so the keys never go off screen
  if (globalThis.ResizeObserver) {
    const ro = new ResizeObserver(() => {
      if (game && onScreen('zweeds')) fitGrid();
    });
    for (const sel of ['#zw-status', '.zw-side']) {
      const el = document.querySelector(sel);
      if (el) ro.observe(el);
    }
  }
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('zweeds')) fitGrid();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#zweeds-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'zweeds-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('zweeds.continue');
      if (TIERS[game.tier]) tagAges(TIERS[game.tier].age, cont); // Leeftijden: a round outside a parent's ages is not offered again
      cont.addEventListener('click', () => {
        tap();
        shell.show('zweeds');
        render();
      });
      box.appendChild(cont);
    }
    if (!perAge()) {
      const rtier = shownOr(lastTier(), TIER_IDS, (k) => TIERS[k].age); // Leeftijden: never a level outside a parent's ages
      const rgrid = document.createElement('div');
      rgrid.className = 'level-grid klok-grid';
      rgrid.appendChild(
        randomCard({
          t,
          tap,
          title: `${t('zweeds.random')} · ${t(`zweeds.short.${rtier}`)}`,
          locked: !owned(),
          solved: randomDone()[rtier] || 0,
          done: true,
          onPlay: () => playRandom(rtier),
          onLocked: () => shell.offerUnlock(t('zweeds.randomLead')),
        }),
      );
      box.appendChild(rgrid);
    }
    const got = stars();
    let nextMarked = false;
    for (const tier of TIER_IDS) {
      const line = box.appendChild(menuLine(t('zweeds.tierLine', { age: TIERS[tier].age, what: t(`zweeds.tier.${tier}`) })));
      const grid = document.createElement('div');
      grid.className = 'level-grid klok-grid';
      grid.dataset.tier = tier;
      tagAges(TIERS[tier].age, line, grid); // Leeftijden (ages.js): a level outside a parent's ages hides
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const id = `${tier}-${r}`;
        const isLocked = locked(tier, id);
        const k = isLocked ? 0 : got[id] || 0;
        const next = !isLocked && !k && !nextMarked && levelShown(TIERS[tier].age);
        if (next) nextMarked = true;
        const b = levelCell({ num: r, stars: k, locked: isLocked, next });
        b.dataset.round = id;
        b.setAttribute('aria-label', isLocked ? t('zweeds.roundLocked', { n: r }) : k ? t('zweeds.roundStars', { n: r, stars: k }) : t('zweeds.roundOpen', { n: r }));
        b.addEventListener('click', () => {
          tap();
          if (locked(tier, id)) offer();
          else startRound(id);
        });
        grid.appendChild(b);
      }
      if (perAge()) {
        // Willekeurig for this age: a new mini every press, at the end of its age's puzzles (random play has no id:
        // 6-7's two free puzzles stay the only free ones of that age)
        const card = randomCard({
          t,
          tap,
          title: `${t('zweeds.random')} · ${t(`zweeds.short.${tier}`)}`,
          locked: locked(tier),
          solved: randomDone()[tier] || 0,
          done: true,
          onPlay: () => playRandom(tier),
          onLocked: offer,
        });
        card.dataset.tier = tier;
        grid.appendChild(markTest(card, WILLEKEURIG)); // acceptance only: the red mark while the flag is 'test'
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  $('#zweeds-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  const offer = () => shell.offerUnlock(t('zweeds.lockedLead'));

  // ---------- puzzles ----------

  /** A puzzle and its empty state. `bag`: a fresh or random puzzle, made with the session's words last (zweeds-meer). */
  function fresh(tier, L, seed, bag = false) {
    const key = `${tier}:${L}`;
    const avoid = more() && bag ? [...(recent[key] || [])] : [];
    const p = makePuzzle({ tier, lang: L, seed, more: more(), avoid });
    // every puzzle shown goes in the bag (the menu ones too), so the first fresh one after puzzle 6 takes other words
    if (more()) recent[key] = rememberWords(tier, L, recent[key] || [], p.words.map((w) => w.word), true);
    $('#zw-bar').dataset.key = '';
    return { lang: L, seed, p, fill: emptyFill(p), given: new Set(), marks: new Set(), right: new Set(), sel: firstWord(p), k: 0, hints: 0, said: null, sayArgs: {} };
  }

  function startRound(id) {
    const [tier, r] = String(id).split('-');
    if (!TIER_IDS.includes(tier) || !(Number(r) >= 1 && Number(r) <= ROUNDS_PER_TIER)) return;
    if (locked(tier, id)) return offer();
    // zweeds-meer (Mark's mail of 8 Dec 2026: "als elke keer een andere puzzel zou als je de levels
    // hebt uitgespeeld de default moeten zijn"): once every puzzle of this age has stars, each play of
    // one of them is a fresh puzzle from a new seed, the session's words last; before that it is the
    // same every time. Its stars stay the puzzle's.
    if (more() && tierDone(tier)) begin(tier, id, newSeed(), true);
    else begin(tier, id, menuSeed(id, lang(), more()));
  }

  function playRandom(tier, seed = null) {
    if (!TIER_IDS.includes(tier)) return;
    // per age (zweeds-willekeurig): as open as that age's random play (4-5); before, the full version's only
    if (perAge() ? locked(tier) : !owned()) return perAge() ? offer() : shell.offerUnlock(t('zweeds.randomLead'));
    begin(tier, null, seed ?? newSeed());
  }

  function begin(tier, roundId, seed, anew = false) {
    plays++;
    clearTimeout(timer);
    hideTip();
    if (lastTier() !== tier) store.saveGameOption(meta.id, 'lastTier', tier);
    game = { tier, roundId, anew, done: false, recorded: false, ...fresh(tier, lang(), seed, !roundId || anew) };
    shell.show('zweeds');
    render();
    if (!seenHow()[tier]) {
      shell.showOverlay({
        art: howSvg(game.lang),
        title: t('zweeds.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t(`zweeds.how.${tier}`),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [tier]: true });
              shell.hideOverlay();
              focusCur();
            },
          ],
        ],
      });
    }
  }

  function leave() {
    clearTimeout(timer);
    hideTip();
    shell.hideOverlay();
    shell.show('zweeds-menu');
  }
  $('#zweeds-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  const word = () => game.p.words[game.sel];
  const curCell = () => word().cells[game.k];
  /** Cells that keep their letter: given by Help, or in a word that is right. */
  const lockedCells = () => {
    const s = new Set(game.given);
    for (const i of game.right) for (const [r, c] of game.p.words[i].cells) s.add(cellKey(r, c));
    return s;
  };
  const dirName = (w) => t(w.dir === 'A' ? 'zweeds.across' : 'zweeds.down');
  const clueLabel = (w) =>
    w.pic ? t('zweeds.cluePic', { word: named(w.word), n: w.word.length, dir: dirName(w) }) : t('zweeds.clueText', { text: clueText(w), n: w.word.length, dir: dirName(w) });

  function render() {
    if (!game) return;
    const scr = $('#screen-zweeds');
    scr.dataset.tier = game.tier;
    $('#zw-sub').textContent = t('zweeds.age', { age: TIERS[game.tier].age });
    $('#zw-title').textContent = game.roundId ? t('zweeds.title', { n: game.roundId.split('-')[1] }) : t('zweeds.random');
    $('#zw-help').textContent = t('zweeds.help');
    renderGrid();
    renderBar();
    renderKeys();
    renderStatus();
    fitGrid();
  }

  function renderStatus() {
    // the line on screen shows the last event or the lead; only events are spoken (#zw-say)
    const el = $('#zw-status');
    const text = game.said ? t(game.said, game.sayArgs) : t('zweeds.lead');
    if (el.textContent !== text) el.textContent = text;
    el.classList.toggle('said', !!game.said);
    if (game.speak) {
      const live = $('#zw-say');
      const words = game.speak;
      game.speak = null;
      if (live.textContent === words) {
        live.textContent = '';
        setTimeout(() => (live.textContent = words), 120); // the same words again: said again
      } else live.textContent = words;
    }
    const prog = t('zweeds.progress', { n: game.right.size, total: game.p.words.length });
    if ($('#zw-progress').textContent !== prog) $('#zw-progress').textContent = prog;
  }

  function renderGrid() {
    const { p } = game;
    const box = $('#zw-grid');
    box.style.setProperty('--w', p.w);
    box.style.setProperty('--h', p.h);
    box.setAttribute('aria-label', t('zweeds.grid', { w: p.w, h: p.h }));
    box.textContent = '';
    const clueAt = new Map(p.words.map((w, i) => [cellKey(...w.clueAt), i]));
    const letters = new Set(Object.keys(game.fill));
    const sel = new Set(word().cells.map(([r, c]) => cellKey(r, c)));
    const cur = cellKey(...curCell());
    const rightCells = new Set();
    for (const i of game.right) for (const [r, c] of p.words[i].cells) rightCells.add(cellKey(r, c));
    for (let r = 0; r < p.h; r++) {
      for (let c = 0; c < p.w; c++) {
        const k = cellKey(r, c);
        if (clueAt.has(k)) {
          const i = clueAt.get(k);
          const w = p.words[i];
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `zw-clue zw-clue-${w.dir}${i === game.sel ? ' on' : ''}${game.right.has(i) ? ' done' : ''}`;
          b.dataset.i = String(i);
          b.tabIndex = -1;
          b.setAttribute('aria-label', clueLabel(w));
          if (w.pic) b.classList.add('has-tip');
          if (w.pic && i === tipAt) b.classList.add('tip');
          // the tip repeats the word of the button's name, so it is hidden from screen readers and
          // never takes a tap or the focus
          b.innerHTML = `${w.pic ? `<span class="zw-pic">${wordPictureSvg(w.pic)}</span>` : bubbleSvg()}${arrowSvg(w.dir)}${w.pic ? '<span class="zw-tip" aria-hidden="true"></span>' : ''}`;
          if (w.pic) b.querySelector('.zw-tip').textContent = shown(w.word);
          box.appendChild(b);
        } else if (letters.has(k)) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'zw-cell';
          b.dataset.r = String(r);
          b.dataset.c = String(c);
          const ch = game.fill[k];
          b.textContent = shown(ch);
          b.classList.toggle('sel', sel.has(k));
          b.classList.toggle('cur', k === cur);
          b.classList.toggle('right', rightCells.has(k));
          b.classList.toggle('given', game.given.has(k));
          b.classList.toggle('off', game.marks.has(k));
          b.tabIndex = k === cur ? 0 : -1;
          const label = !ch ? 'zweeds.cellEmpty' : rightCells.has(k) ? 'zweeds.cellRight' : game.marks.has(k) ? 'zweeds.cellOff' : 'zweeds.cell';
          b.setAttribute('aria-label', t(label, { r: r + 1, c: c + 1, ch: ch && letterName(game.lang, shown(ch)) }));
          box.appendChild(b);
        } else {
          const d = document.createElement('div');
          d.className = 'zw-empty';
          d.setAttribute('aria-hidden', 'true');
          box.appendChild(d);
        }
      }
    }
  }

  /** The clue bar: the picked word's picture (big) or sentence, with its arrow. */
  function renderBar() {
    const w = word();
    const bar = $('#zw-bar');
    bar.dataset.dir = w.dir;
    const text = w.pic ? t('zweeds.barPic', { dir: dirName(w), n: w.word.length, word: named(w.word) }) : t('zweeds.barText', { dir: dirName(w), text: clueText(w), n: w.word.length });
    const key = `${plays}|${game.lang}|${game.sel}|${w.pic || w.clue}|${text}`;
    if (bar.dataset.key === key) return; // the live region speaks only when the word changes
    bar.dataset.key = key;
    bar.innerHTML = `${arrowSvg(w.dir)}${w.pic ? `<span class="zw-bar-pic" aria-hidden="true">${wordPictureSvg(w.pic)}</span>` : ''}<span class="zw-bar-text" aria-hidden="true"></span><span class="zw-sr"></span>`;
    bar.querySelector('.zw-bar-text').textContent = w.pic ? '' : clueText(w);
    bar.querySelector('.zw-sr').textContent = text;
    bar.classList.toggle('text', !w.pic);
  }

  function renderKeys() {
    const box = $('#zw-keys');
    const keys = game.p.keys[game.sel];
    const id = `${keys.join('')}-${t('zweeds.wipe')}`;
    if (box.dataset.for === id && box.childElementCount) return; // the same keys: keep their focus
    const hadFocus = box.contains(document.activeElement);
    box.dataset.for = id;
    box.textContent = '';
    box.setAttribute('aria-label', t('zweeds.keys'));
    for (const ch of keys) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'zw-key';
      b.dataset.ch = ch;
      b.textContent = shown(ch);
      if (letterName(game.lang, ch) !== ch) b.setAttribute('aria-label', letterName(game.lang, shown(ch))); // an accented key by its name (e accent aigu)
      box.appendChild(b);
    }
    const wipe = document.createElement('button');
    wipe.type = 'button';
    wipe.className = 'zw-key zw-wipe';
    wipe.dataset.wipe = '1';
    wipe.setAttribute('aria-label', t('zweeds.wipe'));
    wipe.innerHTML = WIPE_SVG;
    box.appendChild(wipe);
    if (hadFocus) box.firstElementChild.focus({ preventScroll: true }); // a new word's keys: focus stays on the keys
  }

  /**
   * The grid takes all the room left for it, in square cells (Mark, 4 Dec 2026: "zweeds mag de puzzle
   * groter. oogt klein"): as wide and as tall as fits, up to MAX_CELL for the age.
   */
  function fitGrid() {
    if (!game) return;
    const box = $('#zw-gridbox');
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (w <= 0 || h <= 0) return;
    const s = Math.floor(Math.min(w / game.p.w, h / game.p.h, (MAX_CELL[game.tier] || 96) * uiScale())); // larger on a classroom display
    $('#zw-grid').style.setProperty('--s', `${s}px`);
    // a picture clue's word goes above it, or under it when there is no room above (off the stage)
    const top = $('#zw-stage').getBoundingClientRect().top;
    const room = Math.max(15, s * 0.3) * 1.2 + 18;
    for (const el of document.querySelectorAll('#zw-grid .zw-clue.has-tip')) el.classList.toggle('tip-below', el.getBoundingClientRect().top - top < room);
    placeTips();
  }

  // ---------- picking and typing ----------

  const playing = () => game && !game.done && onScreen('zweeds') && !overlayUp();

  /** Pick word i, the cursor on its first square that is not kept yet. */
  function pickWord(i) {
    game.sel = i;
    const lk = lockedCells();
    const k = game.p.words[i].cells.findIndex(([r, c]) => !lk.has(cellKey(r, c)) && !game.fill[cellKey(r, c)]);
    const k2 = game.p.words[i].cells.findIndex(([r, c]) => !lk.has(cellKey(r, c)));
    game.k = k >= 0 ? k : k2 >= 0 ? k2 : 0;
  }

  function pickCell(r, c) {
    const ws = wordsAt(game.p, r, c);
    if (!ws.length) return;
    let i;
    const here = curCell()[0] === r && curCell()[1] === c;
    const open = ws.filter((x) => !game.right.has(x));
    if (here && ws.length > 1) i = ws.find((x) => x !== game.sel);
    else if (ws.includes(game.sel) && !game.right.has(game.sel)) i = game.sel;
    else i = open[0] ?? ws[0];
    game.sel = i;
    game.k = game.p.words[i].cells.findIndex(([a, b]) => a === r && b === c);
  }

  function focusCur() {
    const [r, c] = curCell();
    $(`#zw-grid .zw-cell[data-r="${r}"][data-c="${c}"]`)?.focus({ preventScroll: true });
  }

  /** After a change: words that came right turn green; all right ends the puzzle; a full word that is
   *  not right says "Bijna!" (not after Help, which says what it did). */
  function settle(quiet = false) {
    const p = game.p;
    const newly = [];
    p.words.forEach((_, i) => {
      if (!game.right.has(i) && wordRight(p, game.fill, i)) {
        game.right.add(i);
        newly.push(i);
      }
    });
    if (newly.length) {
      const left = p.words.length - game.right.size;
      game.said = left ? 'zweeds.rightLeft' : 'zweeds.right';
      game.sayArgs = { word: named(p.words[newly[newly.length - 1]].word), n: left };
      game.speak = t(game.said, game.sayArgs);
      sfx.chime();
      if (allRight(p, game.fill)) {
        game.done = true;
        record(game); // saved at once: leaving during the moment before the card keeps the stars
        const token = plays;
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (token === plays && onScreen('zweeds')) finish();
        }, END_MS);
        return;
      }
      if (game.right.has(game.sel)) pickWord(nextOpen(p, game.fill, game.sel));
    } else {
      const w = word();
      const full = w.cells.every(([r, c]) => game.fill[cellKey(r, c)]);
      if (full && !quiet && !game.right.has(game.sel)) {
        game.said = 'zweeds.almost';
        game.sayArgs = {};
        game.speak = t('zweeds.almost');
      }
    }
  }

  function typeCh(ch) {
    if (!playing()) return;
    if (game.right.has(game.sel)) pickWord(nextOpen(game.p, game.fill, game.sel)); // a green word: on to one still open
    const lk = lockedCells();
    const [r, c] = curCell();
    if (lk.has(cellKey(r, c))) {
      // the cursor is on a kept square: start at the word's first open one
      pickWord(game.sel);
      if (lk.has(cellKey(...curCell()))) return;
    }
    const { fill, next } = typeLetter(game.p, game.fill, lk, game.sel, game.k, ch);
    game.marks.delete(cellKey(...curCell()));
    game.fill = fill;
    game.k = next;
    game.said = null;
    sfx.click();
    settle();
    render();
    focusIfKeyboard();
  }

  function wipe() {
    if (!playing()) return;
    const { fill, at } = wipeLetter(game.p, game.fill, lockedCells(), game.sel, game.k);
    game.fill = fill;
    game.k = at;
    game.marks.delete(cellKey(...curCell()));
    game.said = null;
    render();
    focusIfKeyboard();
  }

  let keyboardUsed = false;
  const focusIfKeyboard = () => keyboardUsed && focusCur();

  $('#zw-keys').addEventListener('click', (e) => {
    const b = e.target.closest('.zw-key');
    if (!b || !playing()) return;
    keyboardUsed = false; // the focus stays on the keys (renderKeys keeps it there)
    sfx.unlock();
    if (b.dataset.wipe) {
      tap();
      wipe();
    } else typeCh(b.dataset.ch);
  });

  $('#zw-grid').addEventListener('click', (e) => {
    if (!playing()) return;
    const clue = e.target.closest('.zw-clue');
    const cell = e.target.closest('.zw-cell');
    if (clue && eatClick) {
      eatClick = false; // a long press showed the word; it does not change the word being typed
      return;
    }
    if (clue) {
      tap();
      const i = Number(clue.dataset.i);
      if (i === game.sel && clue.classList.contains('has-tip')) showTip(i); // a second tap: the word, for a moment
      pickWord(i);
    } else if (cell) {
      tap();
      pickCell(Number(cell.dataset.r), Number(cell.dataset.c));
    } else return;
    game.said = null;
    render();
    if (e.detail === 0) focusCur(); // Enter or Space on a square
  });

  const TIP_MS = 2000;
  const PRESS_MS = 400;
  const PRESS_SLIP = 12; // px a finger may move and still be a long press
  /**
   * Keep every word label inside the stage: shifted sideways for a clue near the left or right
   * edge (its little arrow stays over the clue).
   */
  function placeTips() {
    const st = $('#zw-stage').getBoundingClientRect();
    for (const el of document.querySelectorAll('#zw-grid .zw-clue.has-tip')) {
      const tip = el.querySelector('.zw-tip');
      const r = el.getBoundingClientRect();
      const half = tip.offsetWidth / 2;
      const mid = r.left + r.width / 2;
      const dx = Math.max(st.left + 4 + half - mid, Math.min(0, st.right - 4 - half - mid));
      el.style.setProperty('--tip-dx', `${Math.round(dx)}px`);
    }
  }
  /**
   * Show the word of picture clue i in its label (not counted as help; no focus moves). `held`: a
   * finger is still on it, so it stays until the finger lifts, then a moment more.
   */
  function showTip(i, held = false) {
    if (!game || !game.p.words[i]?.pic) return;
    tipAt = i;
    for (const el of document.querySelectorAll('#zw-grid .zw-clue')) el.classList.toggle('tip', Number(el.dataset.i) === i);
    clearTimeout(tipTimer);
    if (!held) tipTimer = setTimeout(hideTip, TIP_MS);
  }
  function hideTip() {
    clearTimeout(tipTimer);
    clearTimeout(pressTimer);
    press = null;
    tipAt = -1;
    for (const el of document.querySelectorAll('#zw-grid .zw-clue.tip')) el.classList.remove('tip');
  }
  // a long press with a finger or a pen on a picture clue: its word while held, and a moment after
  $('#zw-grid').addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    clearTimeout(pressTimer);
    press = null;
    eatClick = false;
    const clue = e.target.closest('.zw-clue.has-tip');
    if (!clue || !playing()) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, i: Number(clue.dataset.i), shown: false };
    pressTimer = setTimeout(() => {
      if (!press || !playing()) return;
      press.shown = true;
      showTip(press.i, true);
    }, PRESS_MS);
  });
  $('#zw-grid').addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id || press.shown) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > PRESS_SLIP) {
      clearTimeout(pressTimer); // the finger slid away: no long press
      press = null;
    }
  });
  const endPress = (e) => {
    if (!press || e.pointerId !== press.id) return;
    clearTimeout(pressTimer);
    if (press.shown) {
      eatClick = e.type === 'pointerup';
      setTimeout(() => (eatClick = false), 600); // no click came (a pen, a cancelled touch)
      clearTimeout(tipTimer);
      tipTimer = setTimeout(hideTip, TIP_MS);
    }
    press = null;
  };
  for (const type of ['pointerup', 'pointercancel']) $('#zw-grid').addEventListener(type, endPress);
  $('#zw-grid').addEventListener('contextmenu', (e) => e.target.closest('.zw-clue') && e.preventDefault());

  // the device's keyboard: letters, Backspace, the arrows (along or across to the next square)
  document.addEventListener('keydown', (e) => {
    if (!playing() || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    // a-z, and the language's accented letters on a keyboard that has them (ä, é; letters/alphabet.js)
    if (/^[a-zA-Z]$/.test(e.key) || (e.key.length === 1 && alphabetFor(game.lang).includes(lower(e.key)))) {
      e.preventDefault();
      keyboardUsed = true;
      typeCh(lower(e.key));
      return;
    }
    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      keyboardUsed = true;
      wipe();
      return;
    }
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!step) return;
    // the arrows move over the grid only from the grid (or nowhere): never taken from the keys or the bar
    const at = document.activeElement;
    if (at && at !== document.body && !$('#zw-grid').contains(at)) return;
    e.preventDefault();
    keyboardUsed = true;
    let [r, c] = curCell();
    for (let n = 0; n < Math.max(game.p.w, game.p.h); n++) {
      r += step[0];
      c += step[1];
      if (r < 0 || c < 0 || r >= game.p.h || c >= game.p.w) return;
      if (cellKey(r, c) in game.fill) break;
    }
    if (!(cellKey(r, c) in game.fill)) return;
    const ws = wordsAt(game.p, r, c);
    const dir = step[0] ? 'D' : 'A';
    game.sel = ws.find((i) => game.p.words[i].dir === dir && !game.right.has(i)) ?? ws.find((i) => !game.right.has(i)) ?? ws.find((i) => game.p.words[i].dir === dir) ?? ws[0];
    game.k = game.p.words[game.sel].cells.findIndex(([a, b]) => a === r && b === c);
    game.said = null;
    render();
    focusCur();
  });

  // ---------- help ----------

  $('#zw-help').addEventListener('click', () => {
    if (!playing()) return;
    tap();
    if (game.right.has(game.sel)) pickWord(nextOpen(game.p, game.fill, game.sel));
    const h = helpFor(game.p, game.fill, game.sel, game.marks);
    if (!h) return;
    game.hints += 1;
    if (h.kind === 'marks') {
      for (const [r, c] of h.cells) game.marks.add(cellKey(r, c));
      game.said = 'zweeds.marks';
      game.k = game.p.words[game.sel].cells.findIndex(([r, c]) => r === h.cells[0][0] && c === h.cells[0][1]);
    } else {
      const k = cellKey(...h.cell);
      game.fill = { ...game.fill, [k]: h.ch };
      game.given.add(k);
      game.marks.delete(k);
      game.said = 'zweeds.give';
      pickWord(game.sel);
    }
    game.sayArgs = {};
    game.speak = t(game.said);
    settle(true);
    render();
  });

  // ---------- the end of a puzzle ----------

  function nextRoundId(id) {
    const [tier, r] = id.split('-');
    if (Number(r) < ROUNDS_PER_TIER) return `${tier}-${Number(r) + 1}`;
    const k = TIER_IDS.indexOf(tier);
    return k >= 0 && k + 1 < TIER_IDS.length ? `${TIER_IDS[k + 1]}-1` : null;
  }

  /** Save a finished puzzle (once). */
  function record(g) {
    if (g.recorded) return;
    g.recorded = true;
    if (g.roundId) store.recordStars(meta.id, g.roundId, starsFor(g.hints));
    else store.recordRandomSolved(meta.id, g.tier);
  }

  function finish() {
    const g = game;
    const k = starsFor(g.hints);
    record(g);
    const buttons = [];
    let text = t('zweeds.winText', { total: g.p.words.length });
    if (!g.roundId) {
      text = `${text} ${t('random.done', { n: randomDone()[g.tier] || 1 })}`;
      buttons.push([t('random.new'), 'big primary', () => (shell.hideOverlay(), playRandom(g.tier))]);
    } else {
      const next = nextRoundId(g.roundId);
      if (next && !locked(next.split('-')[0], next)) buttons.push([t('zweeds.next'), 'big primary', () => (shell.hideOverlay(), startRound(next))]);
      else if (next) {
        text = `${text} ${t('zweeds.lastFree')}`;
        buttons.push([t('zweeds.more'), 'big primary', () => (shell.show('zweeds-menu'), offer())]);
      }
      // once every puzzle of this age has stars (zweeds-meer) another play is a fresh puzzle: "Nog een"
      const anew = more() && tierDone(g.tier);
      buttons.push([t(anew ? 'random.new' : 'zweeds.again'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId))]);
    }
    buttons.push([t('zweeds.rounds'), buttons.length ? 'big secondary' : 'big primary', () => shell.show('zweeds-menu')]);
    sfx.win();
    shell.showOverlay({
      art: `<div class="zw-ov-stars">${[0, 1, 2].map((i) => `<svg class="star ${i < k ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</div>${cameoSvg(owned())}`,
      title: t(`zweeds.win${k}`),
      text,
      buttons,
    });
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('zweeds-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            tier: game.tier,
            roundId: game.roundId,
            anew: game.anew,
            seed: game.seed,
            lang: game.lang,
            w: game.p.w,
            h: game.p.h,
            words: game.p.words.map((w) => ({ word: w.word, pic: w.pic, clue: w.clue, dir: w.dir, cells: w.cells, clueAt: w.clueAt })),
            keys: game.p.keys.map((k) => [...k]),
            fill: { ...game.fill },
            right: [...game.right].sort(),
            given: [...game.given],
            marks: [...game.marks],
            sel: game.sel,
            k: game.k,
            hints: game.hints,
            done: game.done,
          },
        start: (id) => startRound(id),
        random: (tier, seed) => playRandom(tier, seed),
        tip: () => tipAt,
        showTip: (i) => (i < 0 ? hideTip() : showTip(i)),
        saved: () => ({ stars: stars(), random: randomDone(), howSeen: seenHow(), lastTier: lastTier() }),
      };
    },
  };
}
