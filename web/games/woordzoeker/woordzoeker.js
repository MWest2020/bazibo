// Woordzoeker (Word Search): find the words in a grid of letters. A word list of the puzzle's own
// words beside the grid (below it on upright phones; Mark, 4 Dec 2026: "woordzoeker mag woordenlijst
// ernaast"): pictures with a box per letter for 4-5 (a tap on one shows its word for a moment), a
// picture with its word for 6-7, written words from 8 on (rules.js, TIERS); a found word gets a tick,
// its colour and a line through it. The child drags from a word's first letter to its last (either way round);
// two taps work too, and so does the keyboard (the arrow keys and Enter on the first and the last
// letter). A found word gets its own colour and its clue a tick; a drag that finds nothing only
// says so, never counted. After three of those in a row the Help button glows; Help shows a word's
// first letter, then the whole word, so a child is never stuck. Stars count only the help asked.
// No timers, no voice; the sounds are the shell's.
//
// Saved (games.woordzoeker): stars per round (only ever raised), random puzzles done per tier, the
// how-to cards seen and the last tier (`lastTier`). The puzzle in hand is kept while the app stays
// open ("Verder zoeken").
import { meta } from './meta.js';
import { upper as caps, wordsInCaps, named as nounOf, letterName } from '../letters/alphabet.js';
import { TIERS, TIER_IDS, ROUNDS_PER_TIER, starsFor, makePuzzle, menuPuzzle, rememberWords, roundSeed, isHard, judge, snapLine, lineCells, nextHint } from './rules.js';
import { tileSvg, howSvg, FOUND_COLOURS, TICK_SVG } from './art.js';
import { wordPictureSvg } from '../letters/pictures.js';
import * as store from '../../js/storage.js';
import { newSeed, randomCard } from '../../js/random.js';
import { isOn, markTest } from '../../js/release.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell } from '../../js/menu.js';
import { getLang } from '../../js/i18n.js';
import { cameoSvg } from '../aankleden/wardrobe.js'; // the dressed-up friend cheers on the end card

export { tileSvg };
import { uiScale } from '../../js/groot.js';
import { tagAges, shownOr, levelShown } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const END_MS = 900;
const PEEK_MS = 2200;
const NUDGE_AFTER = 3;
const DRAG_PX = 6;
// Willekeurig per age (the design round of 22 Dec 2026, docs/plans/designs-2026-12.md: "Willekeurige puzzels, ook voor de
// jongste"): a Willekeurig card under every age's puzzles, as open as that age's puzzles (4-5 free), each press a new
// puzzle of that age. Off: the one card for the last age, full version only, as before.
const WILLEKEURIG = 'woordzoeker-willekeurig';

export function createWoordzoeker(shell) {
  const { t, tap } = shell;
  const owned = () => shell.unlock.owned;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const randomDone = () => store.loadRandomSolved(meta.id);
  const lastTier = () => {
    const v = store.loadGameOption(meta.id, 'lastTier', 't1');
    return TIER_IDS.includes(v) ? v : 't1';
  };
  const locked = (tier) => meta.isLocked({ tier }, owned());
  const perAge = () => isOn(WILLEKEURIG); // a Willekeurig card per age, 4-5 free
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;

  // { tier, roundId, seed, lang, p (the puzzle), found [word index], hints, hint ({word, step, cells}),
  //   misses (in a row), said, sayArgs, peek (clue index shown), cursor [r, c], pending [r, c], done }
  let game = null;
  let plays = 0;
  let timer = null;
  let peekTimer = null;
  let drag = null;
  let eat = false; // the click after a handled tap is eaten
  let eatTimer = null;
  // the words of this session's random puzzles per age, oldest first (a shuffled bag: the next random
  // puzzle takes other words first); kept while the app stays open
  const recent = {};
  let warmTimer = null;
  const more = () => isOn('woordzoeker-meer');
  /** Every puzzle of this age has stars: from then on a menu puzzle is a fresh one (woordzoeker-meer). */
  const tierDone = (tier) => Array.from({ length: ROUNDS_PER_TIER }, (_, k) => `${tier}-${k + 1}`).every((id) => (stars()[id] || 0) > 0);

  shell.unlock.onChange(() => {
    if (onScreen('woordzoeker-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'woordzoeker-menu') renderMenu();
    if (name === 'woordzoeker' && game) fitBoard();
    if (name !== 'woordzoeker') endDrag();
  });
  shell.onLangChange(() => {
    if (onScreen('woordzoeker-menu')) renderMenu();
    if (game && !game.done && game.lang !== lang()) {
      // the words are the language's own: the same round in the new language, from the start
      const L = lang();
      const seed = game.roundId && !game.fresh ? roundSeed(game.roundId, L) : game.seed;
      clearTimeout(peekTimer);
      clearTimeout(warmTimer);
      // a random or fresh puzzle takes the new language's own bag, and goes into it
      const key = `${game.tier}:${L}`;
      const avoid = game.roundId && !game.fresh ? [] : [...(recent[key] || [])];
      const p = puzzleFor(game.tier, game.roundId, L, seed, avoid, game.fresh);
      recent[key] = rememberWords(game.tier, L, recent[key] || [], p.words.map((w) => w.word), more(), accents(L));
      Object.assign(game, { lang: L, seed, avoid, p, found: [], hints: 0, hint: null, misses: 0, said: null, sayArgs: {}, pending: null, peek: -1, cursor: [0, 0] });
    }
    if (game) render();
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('woordzoeker')) fitBoard();
  });

  // German words with the release flag woorden-de (#261); without it a German app never shows this game
  // French words with the release flag woorden-fr (letters/lexicon-fr.js)
  const lang = () => (getLang() === 'en' ? 'en' : getLang() === 'de' && isOn('woorden-de') ? 'de' : getLang() === 'fr' && isOn('woorden-fr') ? 'fr' : 'nl');
  // German nouns are written with a capital: the grid and the words in capitals (HUND, KÄSE; the ß stays ß,
  // letters/alphabet.js), said with one (Hund)
  const big = (x) => (game && wordsInCaps(game.lang) ? caps(x) : x);
  const named = (w) => (game ? nounOf(game.lang, w) : w);
  // German's umlauts and ß in the grid and the words only with the release flag woorden-de-2 (Woordzoeker's
  // German words are live with woorden-de, a-z only, exactly as before without it)
  const accents = (L) => L === 'de' && isOn('woorden-de-2');
  const roundNo = (roundId) => (roundId ? Number(roundId.split('-')[1]) : null);
  /**
   * The puzzle of a menu round (its number sets its directions: 4-5's last ones have a diagonal; it
   * shares no word with the puzzles before it, `menuPuzzle`) or a random one (the words of this
   * session's puzzles last, `avoid`). `fresh`: a menu round played from a new seed, with its round's
   * directions and the session's words last (release flag woordzoeker-groter).
   */
  const puzzleFor = (tier, roundId, L, seed, avoid = [], fresh = false) =>
    roundId && !fresh ? menuPuzzle(tier, roundNo(roundId), L, more(), accents(L)) : makePuzzle({ tier, lang: L, seed, round: roundNo(roundId), avoid, more: more(), accents: accents(L) });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#woordzoeker-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'woordzoeker-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('woordzoeker.continue');
      if (TIERS[game.tier]) tagAges(TIERS[game.tier].age, cont); // Leeftijden: a round outside a parent's ages is not offered again
      cont.addEventListener('click', () => {
        tap();
        shell.show('woordzoeker');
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
          title: `${t('woordzoeker.random')} · ${t(`woordzoeker.short.${rtier}`)}`,
          locked: !owned(),
          solved: randomDone()[rtier] || 0,
          done: true,
          onPlay: () => playRandom(rtier),
          onLocked: () => shell.offerUnlock(t('woordzoeker.randomLead')),
        }),
      );
      box.appendChild(rgrid);
    }
    const got = stars();
    let nextMarked = false;
    for (const tier of TIER_IDS) {
      const line = box.appendChild(menuLine(t('woordzoeker.tierLine', { age: TIERS[tier].age, what: t(`woordzoeker.tier.${tier}`) })));
      const grid = document.createElement('div');
      grid.className = 'level-grid klok-grid';
      grid.dataset.tier = tier;
      tagAges(TIERS[tier].age, line, grid); // Leeftijden (ages.js): a level outside a parent's ages hides
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const id = `${tier}-${r}`;
        const isLocked = locked(tier);
        const k = isLocked ? 0 : got[id] || 0;
        const next = !isLocked && !k && !nextMarked && levelShown(TIERS[tier].age);
        if (next) nextMarked = true;
        const b = levelCell({ num: r, stars: k, locked: isLocked, next });
        b.dataset.round = id;
        b.setAttribute('aria-label', isLocked ? t('woordzoeker.roundLocked', { n: r }) : k ? t('woordzoeker.roundStars', { n: r, stars: k }) : t('woordzoeker.roundOpen', { n: r }));
        b.addEventListener('click', () => {
          tap();
          if (locked(tier)) offer();
          else startRound(id);
        });
        grid.appendChild(b);
      }
      if (perAge()) {
        // Willekeurig for this age: a new puzzle every press, at the end of its age's puzzles
        const card = randomCard({
          t,
          tap,
          title: `${t('woordzoeker.random')} · ${t(`woordzoeker.short.${tier}`)}`,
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

  $('#woordzoeker-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  const offer = () => shell.offerUnlock(t('woordzoeker.lockedLead'));

  // ---------- puzzles ----------

  function startRound(id, seed = null) {
    const [tier, r] = String(id).split('-');
    if (!TIER_IDS.includes(tier) || !(Number(r) >= 1 && Number(r) <= ROUNDS_PER_TIER)) return;
    if (locked(tier)) return offer();
    const L = lang();
    // with woordzoeker-groter every play of a menu puzzle (also "Nog een keer") brings other words,
    // the ones of this session last (Kleurenkermis's kermis-meer, #251); without it the puzzle is
    // the same every time, and the six of an age share no word
    // with woordzoeker-meer (Mark's mail of 8 Dec 2026: "als elke keer een andere puzzel zou als je de
    // levels hebt uitgespeeld de default moeten zijn") that is so only once every puzzle of the age
    // has stars: before, a menu puzzle is the same every time (its stars mean that puzzle), after,
    // every play is a fresh one; this takes over woordzoeker-groter's "other words every play"
    const anew = more() ? tierDone(tier) : isOn('woordzoeker-groter');
    if (anew) begin({ tier, roundId: id, seed: seed ?? newSeed(), lang: L, fresh: true });
    else begin({ tier, roundId: id, seed: roundSeed(id, L), lang: L });
  }

  function playRandom(tier, seed = null) {
    if (!TIER_IDS.includes(tier)) return;
    // per age (woordzoeker-willekeurig): as open as that age's puzzles; before, the full version's only
    if (perAge() ? locked(tier) : !owned()) return perAge() ? offer() : shell.offerUnlock(t('woordzoeker.randomLead'));
    begin({ tier, roundId: null, seed: seed ?? newSeed(), lang: lang() });
  }

  function begin({ tier, roundId, seed, lang: L, fresh = false }) {
    plays++;
    clearTimeout(timer);
    clearTimeout(peekTimer);
    clearTimeout(warmTimer);
    endDrag();
    eat = false;
    if (lastTier() !== tier) store.saveGameOption(meta.id, 'lastTier', tier);
    const key = `${tier}:${L}`;
    const avoid = roundId && !fresh ? [] : [...(recent[key] || [])];
    const p = puzzleFor(tier, roundId, L, seed, avoid, fresh);
    // every puzzle shown goes in the session's bag, so the next random or fresh one takes other words
    recent[key] = rememberWords(tier, L, recent[key] || [], p.words.map((w) => w.word), more(), accents(L));
    // the next menu puzzle made while this one is played, so "Volgende" opens at once
    const next = roundId && !fresh && nextRoundId(roundId);
    if (next && !locked(next.split('-')[0])) warmTimer = setTimeout(() => menuPuzzle(next.split('-')[0], roundNo(next), L, more(), accents(L)), 1200);
    game = { tier, roundId, seed, lang: L, avoid, fresh, p, found: [], hints: 0, hint: null, misses: 0, said: null, sayArgs: {}, peek: -1, cursor: [0, 0], pending: null, done: false };
    shell.show('woordzoeker');
    render();
    // the how-to card once per age, and once more when 4-5 first has a diagonal word ('t1d')
    const how = [tier, ...(isHard(tier, roundNo(roundId)) ? [`${tier}d`] : [])].filter((k) => !seenHow()[k]);
    if (how.length) {
      shell.showOverlay({
        art: howSvg(L),
        title: t('woordzoeker.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: how.map((k) => t(`woordzoeker.how.${k}`)).join(' '),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), ...Object.fromEntries(how.map((k) => [k, true])) });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function leave() {
    clearTimeout(timer);
    clearTimeout(peekTimer);
    clearTimeout(warmTimer);
    endDrag();
    eat = false;
    shell.hideOverlay();
    shell.show('woordzoeker-menu');
  }
  $('#woordzoeker-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  const n = () => game.p.grid.length;
  const cellBtn = (r, c) => $(`#wz-grid .wz-cell[data-r="${r}"][data-c="${c}"]`);
  const foundAt = (r, c) => game.found.some((k) => game.p.words[k].cells.some(([a, b]) => a === r && b === c));

  function render() {
    if (!game) return;
    const scr = $('#screen-woordzoeker');
    scr.dataset.tier = game.tier;
    scr.dataset.clue = TIERS[game.tier].clue;
    // bigger word-list tiles (Mark, 8 Dec 2026: "mogen de tiles van de te zoeken woorden groter")
    scr.classList.toggle('wz-groter', isOn('woordzoeker-groter'));
    $('#wz-sub').textContent = t('woordzoeker.age', { age: TIERS[game.tier].age });
    $('#wz-title').textContent = game.roundId ? t('woordzoeker.title', { n: game.roundId.split('-')[1] }) : t('woordzoeker.random');
    $('#wz-help').textContent = t('woordzoeker.help');
    renderGrid();
    renderClues();
    renderStatus();
    fitBoard();
  }

  function renderStatus() {
    const el = $('#wz-status');
    el.textContent = game.said ? t(game.said, game.sayArgs) : t('woordzoeker.lead');
    el.classList.toggle('said', !!game.said);
    $('#wz-help').classList.toggle('glow', game.misses >= NUDGE_AFTER && !game.done);
    $('#wz-help').disabled = game.done;
  }

  function renderGrid() {
    const box = $('#wz-grid');
    const N = n();
    box.style.setProperty('--n', N);
    $('#wz-board').style.setProperty('--n', N);
    box.setAttribute('aria-label', t('woordzoeker.grid', { n: N }));
    box.textContent = '';
    const hint = new Set((game.hint?.cells || []).map(([r, c]) => `${r},${c}`));
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'wz-cell';
        b.dataset.r = String(r);
        b.dataset.c = String(c);
        const ch = big(game.p.grid[r][c]);
        b.textContent = ch;
        const f = foundAt(r, c);
        b.classList.toggle('found', f);
        b.classList.toggle('hint', hint.has(`${r},${c}`));
        const pend = game.pending && game.pending[0] === r && game.pending[1] === c;
        b.classList.toggle('start', !!pend);
        if (pend) b.setAttribute('aria-pressed', 'true');
        b.tabIndex = game.cursor[0] === r && game.cursor[1] === c ? 0 : -1;
        b.setAttribute('aria-label', t(hint.has(`${r},${c}`) ? 'woordzoeker.cellHint' : f ? 'woordzoeker.cellFound' : 'woordzoeker.cell', { ch: letterName(game.lang, ch), r: r + 1, c: c + 1 }));
        box.appendChild(b);
      }
    }
    drawMarks();
  }

  /** The found words as coloured capsules under the letters, and the line being dragged. */
  function drawMarks(sel = null) {
    const N = n();
    const svg = $('#wz-marks');
    svg.setAttribute('viewBox', `0 0 ${N} ${N}`);
    const cap = (cells, colour, cls) => {
      const [a, b] = [cells[0], cells[cells.length - 1]];
      return `<line class="${cls}" x1="${a[1] + 0.5}" y1="${a[0] + 0.5}" x2="${b[1] + 0.5}" y2="${b[0] + 0.5}" stroke="${colour}" stroke-width="0.78" stroke-linecap="round"/>`;
    };
    let s = '';
    for (const k of game.found) s += cap(game.p.words[k].cells, FOUND_COLOURS[k % FOUND_COLOURS.length], 'wz-cap');
    if (sel) s += cap(sel, 'var(--bz-group-acc)', 'wz-sel');
    svg.innerHTML = s;
  }

  /**
   * The word list: the puzzle's own words, in reading order. 4-5: a picture and a box per letter (the
   * letters show for a moment after a tap on it, and once found); 6-7: a picture with its word; 8 on:
   * the words. A found word gets a tick, the colour of its capsule in the grid and a line through it.
   * Each is named by its word ("zon, gevonden" once found), so a child who cannot see the picture hears it.
   */
  function renderClues() {
    const box = $('#wz-clues');
    box.textContent = '';
    $('#wz-list-title').textContent = t('woordzoeker.listTitle');
    $('#wz-list').dataset.clue = TIERS[game.tier].clue;
    const kind = TIERS[game.tier].clue;
    game.p.words.forEach((w, k) => {
      const li = document.createElement('li');
      li.className = `wz-clue wz-clue-${kind}`;
      const got = game.found.includes(k);
      li.classList.toggle('got', got);
      li.dataset.k = String(k);
      li.style.setProperty('--wz-c', FOUND_COLOURS[k % FOUND_COLOURS.length]);
      const label = t(got ? 'woordzoeker.clueWordFound' : 'woordzoeker.clueWord', { word: named(w.word) });
      const showWord = kind !== 'pic' || got || game.peek === k;
      const check = `<span class="wz-check" aria-hidden="true">${got ? TICK_SVG : ''}</span>`;
      const pic = w.pic && kind !== 'word' ? `<span class="wz-pic" aria-hidden="true">${wordPictureSvg(w.pic)}</span>` : '';
      // 4-5: one box per letter, so the child sees how long the word is before it shows
      const word = kind === 'pic'
        ? `<span class="wz-word wz-slots${showWord ? '' : ' hidden-word'}" aria-hidden="true">${[...big(w.word)].map((ch) => `<span class="wz-slot"><span class="wz-ch">${ch}</span></span>`).join('')}</span>`
        : `<span class="wz-word" aria-hidden="true">${big(w.word)}</span>`;
      const inner = `${check}${pic}${word}`;
      if (kind === 'pic') {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'wz-clue-btn';
        b.setAttribute('aria-label', label);
        b.innerHTML = inner;
        b.addEventListener('click', () => peek(k));
        li.appendChild(b);
      } else {
        li.innerHTML = `${inner}<span class="wz-sr"></span>`;
        li.querySelector('.wz-sr').textContent = label;
      }
      box.appendChild(li);
    });
    $('#wz-count').textContent = t('woordzoeker.count', { n: game.found.length, total: game.p.words.length });
    $('#wz-progress').textContent = t('woordzoeker.progress', { n: game.found.length, total: game.p.words.length });
  }

  /** 4-5: a tap on a picture shows its word for a moment (not counted as help). */
  function peek(k) {
    if (!game || game.done || game.found.includes(k)) return;
    tap();
    game.peek = k;
    showPeek();
    clearTimeout(peekTimer);
    peekTimer = setTimeout(() => {
      if (game && game.peek === k) {
        game.peek = -1;
        showPeek();
      }
    }, PEEK_MS);
  }

  /** Show or hide the peeked words in place (the buttons keep their focus). */
  function showPeek() {
    for (const li of document.querySelectorAll('#wz-clues .wz-clue')) {
      const k = Number(li.dataset.k);
      li.querySelector('.wz-word')?.classList.toggle('hidden-word', !(game.found.includes(k) || game.peek === k));
    }
  }

  /** The board is a square that fits the room left for it. */
  function fitBoard() {
    if (!game) return;
    const stage = $('#wz-boardbox');
    stage.style.flex = '';
    stage.style.height = '';
    $('#wz-board').style.width = '0px';
    $('#wz-board').style.height = '0px';
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (w <= 0 || h <= 0) return;
    const side = Math.floor(Math.min(w, h, 640 * uiScale())); // larger on a classroom display (js/groot.js)
    $('#wz-board').style.width = `${side}px`;
    $('#wz-board').style.height = `${side}px`;
    // upright with room to spare below a grid as wide as the screen, the word list sits right under
    // it (not at the bottom of the screen); a grid as tall as its room keeps the flexible box
    if (getComputedStyle($('#wz-stage')).flexDirection === 'column' && w < h) {
      stage.style.flex = '0 0 auto';
      stage.style.height = `${side}px`;
    }
  }

  // ---------- choosing letters ----------

  const playing = () => game && !game.done && onScreen('woordzoeker') && !overlayUp();

  /** The cell under a point on screen (the nearest one inside the board), or null outside it. */
  function cellAtPoint(x, y, clamp = false) {
    const r = $('#wz-board').getBoundingClientRect();
    const N = n();
    const s = r.width / N;
    let c = Math.floor((x - r.left) / s);
    let rr = Math.floor((y - r.top) / s);
    if (!clamp && (c < 0 || rr < 0 || c >= N || rr >= N)) return null;
    c = Math.max(0, Math.min(N - 1, c));
    rr = Math.max(0, Math.min(N - 1, rr));
    return [rr, c];
  }

  /** A selection from a to b is done: a word found, or a calm "no word there". */
  function choose(a, b) {
    if (!playing()) return;
    game.pending = null;
    const k = judge(game.p, game.found, a, b);
    if (k < 0 && judge(game.p, [], a, b) >= 0) {
      // a word found before: say so, never a miss
      game.said = 'woordzoeker.already';
      game.sayArgs = {};
      drawMarks();
      renderGridMarksOnly();
      say(t('woordzoeker.already'));
      return;
    }
    if (k >= 0) {
      game.found.push(k);
      game.misses = 0;
      if (game.hint && game.hint.word === k) game.hint = null;
      const left = game.p.words.length - game.found.length;
      game.said = 'woordzoeker.found';
      game.sayArgs = { word: named(game.p.words[k].word) };
      sfx.chime();
      render();
      const extra = left === 0 ? '' : left === 1 ? t('woordzoeker.leftOne') : t('woordzoeker.left', { n: left });
      say(`${t('woordzoeker.found', { word: named(game.p.words[k].word) })}${extra ? ` ${extra}` : ''}`);
      if (left === 0) {
        game.done = true;
        record(game); // saved at once: leaving during the moment before the card keeps the stars
        const token = plays;
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (token === plays && onScreen('woordzoeker')) finish();
        }, END_MS);
      }
      return;
    }
    if (a[0] === b[0] && a[1] === b[1]) return; // one letter: nothing to judge
    game.misses += 1;
    game.said = game.misses >= NUDGE_AFTER ? (game.misses % 2 ? 'woordzoeker.nudge' : 'woordzoeker.nudge2') : game.misses % 2 ? 'woordzoeker.none' : 'woordzoeker.none2';
    game.sayArgs = {};
    sfx.click();
    drawMarks();
    renderStatus();
    renderGridMarksOnly();
  }

  /** A first letter picked and then let go (the same letter again, or Escape). */
  function cancelPending() {
    game.pending = null;
    game.said = null;
    renderGridMarksOnly();
    drawMarks();
    renderStatus();
  }

  /** The live line: cleared first, so the same words twice are said twice. */
  function say(text) {
    const el = $('#wz-status');
    el.classList.toggle('said', true);
    if (el.textContent !== text) {
      el.textContent = text;
      return;
    }
    el.textContent = '';
    setTimeout(() => (el.textContent = text), 120); // the same words again: cleared first, so they are said again
  }

  /** Only the start mark changed: no need to rebuild the buttons (keeps the keyboard focus). */
  function renderGridMarksOnly() {
    for (const b of document.querySelectorAll('#wz-grid .wz-cell.start')) {
      b.classList.remove('start');
      b.removeAttribute('aria-pressed');
    }
  }

  /** A tap or Enter on a cell: the first one marks the start, the second one ends the line there. */
  function pick(r, c) {
    if (!playing()) return;
    game.cursor = [r, c];
    if (!game.pending) {
      game.pending = [r, c];
      renderGridMarksOnly();
      drawMarks();
      const b = cellBtn(r, c);
      b?.classList.add('start');
      b?.setAttribute('aria-pressed', 'true');
      say(t('woordzoeker.start', { ch: big(game.p.grid[r][c]) })); // shown on screen: the letter itself (Ä), not its name
      return;
    }
    const a = game.pending;
    if (a[0] === r && a[1] === c) {
      cancelPending();
      return;
    }
    const [, end] = snapLine(n(), a, [r, c]);
    choose(a, end);
    cellBtn(...game.cursor)?.focus({ preventScroll: true });
  }

  const board = $('#wz-board');
  board.addEventListener('pointerdown', (e) => {
    if (!playing() || drag || (e.button ?? 0) > 0) return;
    const cell = cellAtPoint(e.clientX, e.clientY);
    if (!cell) return;
    e.preventDefault();
    sfx.unlock();
    board.setPointerCapture?.(e.pointerId);
    drag = { id: e.pointerId, a: cell, end: cell, x0: e.clientX, y0: e.clientY, moving: false };
  });
  board.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    e.preventDefault();
    if (!drag.moving && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > DRAG_PX) drag.moving = true;
    if (!drag.moving) return;
    const b = cellAtPoint(e.clientX, e.clientY, true);
    const [, end] = snapLine(n(), drag.a, b);
    if (end[0] !== drag.end[0] || end[1] !== drag.end[1] || !drag.drawn) {
      drag.end = end;
      drag.drawn = true;
      drawMarks(lineCells(drag.a, end));
    }
  });
  board.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    endDrag();
    eat = true;
    clearTimeout(eatTimer);
    eatTimer = setTimeout(() => (eat = false), 400);
    if (!d.moving || (d.a[0] === d.end[0] && d.a[1] === d.end[1])) {
      pick(d.a[0], d.a[1]);
      return;
    }
    game.cursor = d.end;
    choose(d.a, d.end);
  });
  const dropDrag = (e) => {
    if (!drag || (e && e.pointerId !== undefined && drag.id !== e.pointerId)) return;
    endDrag();
    if (game) drawMarks();
  };
  board.addEventListener('pointercancel', dropDrag);
  board.addEventListener('lostpointercapture', () => {
    // after a pointerup nothing is left to drop; a new drag started meanwhile is never dropped
    const was = drag;
    setTimeout(() => {
      if (was && drag === was) dropDrag();
    }, 0);
  });
  document.addEventListener('visibilitychange', () => dropDrag());
  globalThis.addEventListener?.('blur', () => dropDrag());
  for (const type of ['touchstart', 'touchmove']) board.addEventListener(type, (e) => e.cancelable && e.preventDefault(), { passive: false });

  // the keyboard: a click without a pointer before it (Enter or Space on a cell) picks it
  $('#wz-grid').addEventListener('click', (e) => {
    const b = e.target.closest('.wz-cell');
    if (!b) return;
    if (eat && e.detail !== 0) {
      eat = false;
      return;
    }
    pick(Number(b.dataset.r), Number(b.dataset.c));
  });
  $('#wz-grid').addEventListener('keydown', (e) => {
    const b = e.target.closest('.wz-cell');
    if (!b || !game) return;
    if (e.key === 'Escape' && game.pending) {
      e.preventDefault();
      cancelPending();
      return;
    }
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!step) return;
    e.preventDefault();
    const N = n();
    const r = Math.max(0, Math.min(N - 1, Number(b.dataset.r) + step[0]));
    const c = Math.max(0, Math.min(N - 1, Number(b.dataset.c) + step[1]));
    game.cursor = [r, c];
    b.tabIndex = -1;
    const nb = cellBtn(r, c);
    nb.tabIndex = 0;
    nb.focus({ preventScroll: true });
    if (game.pending) drawMarks(lineCells(game.pending, snapLine(N, game.pending, [r, c])[1]));
  });

  function endDrag() {
    drag = null;
  }

  // ---------- help ----------

  $('#wz-help').addEventListener('click', () => {
    if (!playing()) return;
    tap();
    const h = nextHint(game.p, game.found, game.hint);
    if (!h) return;
    game.hint = h;
    game.hints += 1;
    game.misses = 0;
    const [a, b] = [h.cells[0], h.cells[h.cells.length - 1]];
    game.said = h.step === 1 ? 'woordzoeker.hint1' : 'woordzoeker.hint2';
    game.sayArgs = { r: a[0] + 1, c: a[1] + 1, r2: b[0] + 1, c2: b[1] + 1 };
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
    let text = t('woordzoeker.winText', { total: g.p.words.length });
    if (!g.roundId) {
      text = `${text} ${t('random.done', { n: randomDone()[g.tier] || 1 })}`;
      buttons.push([t('random.new'), 'big primary', () => (shell.hideOverlay(), playRandom(g.tier))]);
    } else {
      const next = nextRoundId(g.roundId);
      if (next && !locked(next.split('-')[0])) buttons.push([t('woordzoeker.next'), 'big primary', () => (shell.hideOverlay(), startRound(next))]);
      else if (next) {
        text = `${text} ${t('woordzoeker.lastFree')}`;
        buttons.push([t('woordzoeker.more'), 'big primary', () => (shell.show('woordzoeker-menu'), offer())]);
      }
      // once every puzzle of this age has stars (woordzoeker-meer) another play is a fresh puzzle: "Nog een"
      const anew = more() && tierDone(g.tier);
      buttons.push([t(anew ? 'random.new' : 'woordzoeker.again'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId))]);
    }
    buttons.push([t('woordzoeker.rounds'), buttons.length ? 'big secondary' : 'big primary', () => shell.show('woordzoeker-menu')]);
    sfx.win();
    shell.showOverlay({
      art: `<div class="wz-ov-stars">${[0, 1, 2].map((i) => `<svg class="star ${i < k ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</div>${cameoSvg(owned())}`,
      title: t(`woordzoeker.win${k}`),
      text,
      buttons,
    });
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('woordzoeker-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            tier: game.tier,
            roundId: game.roundId,
            fresh: game.fresh,
            lang: game.lang,
            grid: game.p.grid.map((row) => row.join('')),
            words: game.p.words.map((w) => ({ word: w.word, pic: w.pic, dir: w.dir, cells: w.cells })),
            found: [...game.found],
            hints: game.hints,
            hint: game.hint,
            misses: game.misses,
            pending: game.pending,
            done: game.done,
          },
        /** A menu puzzle; `seed` only for a fresh play (woordzoeker-groter), so a test sees the same words every run. */
        start: (id, seed) => startRound(id, seed ?? null),
        random: (tier, seed) => playRandom(tier, seed),
        /** The middle of a cell on screen (CSS px). */
        cellAt: (r, c) => {
          const b = $('#wz-board').getBoundingClientRect();
          const s = b.width / n();
          return [b.left + (c + 0.5) * s, b.top + (r + 0.5) * s];
        },
        saved: () => ({ stars: stars(), random: randomDone(), howSeen: seenHow(), lastTier: lastTier() }),
      };
    },
  };
}
