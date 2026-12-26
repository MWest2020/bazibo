// Letters: learn the letters by sight (ages 4-7). Nothing is spoken: every question is a big
// letter, a picture or a word to look at.
//   Tik de letter   a big letter: tap the same one among look-alikes (tier 2 a capital and its
//                   small letter, tier 3 mirrored letters too)
//   Beginletter     a picture with its word, the first letter left out: tap that letter
//   Middenletter    the same with a letter inside the word left out
//   Woordje maken   a picture: tap its word's letters in order (seen for a moment, or not), with
//                   extra tiles that look like the word's letters
// Three tiers (first letters, more letters, the whole alphabet); a round earns stars by mistakes.
// The rounds are pure (round.js); the word pictures are the app's own drawings (pictures.js). The shell
// (web/js/main.js) owns the overlay, sound and purchase.
//
// Saved (games.letters): stars per round (only ever raised), random rounds done per mode and
// tier, which how-to cards were seen ("tap2": the cards of the rounds without a voice), the last
// tier per mode and the capitals option. All read from
// the save each time. An unfinished round is kept while the app stays open ("keep playing").
import { meta } from './meta.js';
import { MODES, TIER_IDS, ROUNDS_PER_TIER, ROUND_LEN, makeRound, roundWords, starsFor, hashSeed, nextLetterOk, tapGlyphs, around } from './round.js';
import { pictureOf, exampleOf } from './words.js';
import { upper as caps, wordsInCaps, letterName } from './alphabet.js';
import { modeSvg } from './art.js';
import { wordPictureSvg } from './pictures.js';
import { getLang } from '../../js/i18n.js';
import * as store from '../../js/storage.js';
import { growHandle } from '../../js/groeibeloning.js';
import { newSeed, randomCard } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { optionCard, menuLine, levelCell } from '../../js/menu.js';
import { isOn } from '../../js/release.js';
import { tagAges, shownOr } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const EYE = '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="#fff" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.4" fill="currentColor"/>';
const AGES = Object.freeze({ t1: '4-5', t2: '5-6', t3: '6-7' });
const MAX_TRIES = 2; // wrong taps on one question before the right letter is shown
const PEEK_MS = 2000; // build, tier 1: how long the word stays in view
const HOP_MS = 380; // build: how long a letter takes to hop from its tile into its slot (Mark, 4 Dec 2026: "build a word mag iets van simpel animatie")
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const EXAMPLE_MS = 2400; // tap: how long the drawn example of a right letter stays before the next one

export function createLetters(shell) {
  // Groeiend plantje of diertje (flag 'ouders-groeien'): does nothing unless the shell gives it (groeibeloning.js)
  const grow = growHandle(shell, 'letters');
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const randomDone = () => store.loadRandomSolved(meta.id);
  const lastTier = () => store.loadGameOption(meta.id, 'lastTier', {}) || {};
  const upper = () => store.loadGameOption(meta.id, 'upper', false) === true;
  // German words (the release flag woorden-de-2) are always in capitals: a German noun starts with a capital,
  // so "hund" would be a wrong spelling, and HUND is how Woordzoeker and Slangetje write them too
  // (alphabet.js: the ß stays ß in capitals, FUß)
  const capsDe = (lang, mode) => wordsInCaps(lang) && mode !== 'tap';
  const show = (l) => (upper() || (game && capsDe(game.lang, game.mode)) ? caps(l) : l);

  // { mode, tier, roundId (null when random), seed, lang, qs, i, mistakes, results, tries, placed, waiting, done }
  let game = null;
  let plays = 0; // counts rounds started, so a late timer never acts on a newer round
  let timer = null;
  let peekTimer = null;
  let menuMode = null;
  // the words of this session's fresh and random rounds per kind, tier and language, oldest first
  // (letters-meer): the next fresh round deals other words first; kept while the app stays open
  const recent = {};
  const more = () => isOn('letters-meer');
  // letters-45 (Mark's mail of 8 Dec 2026: "Tik dezelfde letter is stom ... met welke letter begint
  // dit? Of de kleine letter zoeken (dat is allemaal) age 4-5 ... alles in het Letters spelletje is age
  // 4-5"): Beginletter first, "Tik de letter" becomes "Kleine letter zoeken" (a capital, find its small
  // letter), and every tier says 4-5, as steps of the same age
  const f45 = () => isOn('letters-45');
  const modes = () => (f45() ? ['first', 'tap', 'middle', 'build'] : MODES);
  const ageOf = (tier) => (f45() ? '4-5' : AGES[tier]);
  /** A string of a kind of round, the letters-45 one where it has its own (`tap45`, `tap45Up` with the capitals option). */
  const modeKey = (mode, part = '', up = upper()) => {
    if (!f45()) return `letters.mode.${mode}${part}`;
    if (mode === 'tap') return `letters.mode.tap45${up ? 'Up' : ''}${part}`;
    if (mode === 'first' && part === 'Sub') return 'letters.mode.firstSub45';
    return `letters.mode.${mode}${part}`;
  };
  const howKey = (mode, up = upper()) => (f45() && mode === 'tap' ? `letters.how.tap45${up ? 'Up' : ''}` : `letters.how.${mode}`);
  // each direction has its own card: a child who saw "A en a" still gets "a en A" with the capitals option
  const howSeenKey = (mode, up = upper()) => (f45() && mode === 'tap' ? `tap45${up ? 'Up' : ''}` : `${mode}2`);
  /** The picture of a kind of round; letters-45's Kleine letter zoeken shows a capital over small tiles (or the other way round). */
  const artOf = (mode, up = upper()) =>
    f45() && mode === 'tap' ? modeSvg(mode, up ? { big: 'a', tiles: ['B', 'A', 'K'] } : { big: 'A' }) : modeSvg(mode, { de: getLang() === 'de' && isOn('woorden-de-2'), fr: getLang() === 'fr' && isOn('woorden-fr') });
  /** Every round of this kind and tier has stars: from then on a menu round is a fresh one (letters-meer). */
  const tierDone = (mode, tier) => Array.from({ length: ROUNDS_PER_TIER }, (_, k) => `${mode}-${tier}-${k + 1}`).every((id) => (stars()[id] || 0) > 0);
  const wordsOfRound = (qs) => qs.map((x) => x.word).filter(Boolean);
  /**
   * The session's bag with a round's words added (oldest first): each word once, kept at most the
   * list less two rounds' worth, so the next round always has words it did not just show.
   */
  function remember(bag, words, mode, tier, lang) {
    if (!words.length) return bag;
    const keep = Math.max(0, roundWords(mode, tier, lang, true).length - 2 * ROUND_LEN[mode]);
    const out = [...bag.filter((w) => !words.includes(w)), ...words];
    return out.slice(Math.max(0, out.length - keep));
  }

  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  const locked = (mode, tier) => meta.isLocked({ mode, tier }, shell.unlock.owned);
  const q = () => game.qs[game.i];
  const len = () => ROUND_LEN[game.mode];

  shell.unlock.onChange(() => {
    if (onScreen('letters-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'letters-menu') renderMenu();
    if (name !== 'letters') clearTimer();
  });
  shell.onLangChange(() => {
    if (onScreen('letters-menu')) renderMenu();
    // a round's words belong to its language: a kept round in the other language is dropped
    if (game && !game.done && game.lang !== getLang()) game = null;
    if (game && !game.done && onScreen('letters')) render();
  });

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
    if (peekTimer) clearTimeout(peekTimer);
    peekTimer = null;
  }

  /** One step of the round after `ms` (only `timer`: the tier-2 word keeps its own timer). */
  function later(ms, fn) {
    if (timer) clearTimeout(timer);
    timer = null;
    const token = plays;
    timer = setTimeout(() => {
      timer = null;
      if (token === plays && game && onScreen('letters')) fn();
    }, ms);
  }

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#letters-menu');
    box.textContent = '';
    $('#letters-menu-title').textContent = menuMode ? t(modeKey(menuMode)) : t('letters.menu');
    renderCaseToggle();
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'letters-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('letters.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    if (!menuMode) {
      for (const mode of modes()) {
        const b = optionCard({ art: artOf(mode), title: t(modeKey(mode)), sub: t(modeKey(mode, 'Sub')), age: t('letters.ages', { age: f45() ? '4-5' : '4-7' }), cls: 'wide' });
        b.dataset.mode = mode;
        b.addEventListener('click', () => {
          tap();
          menuMode = mode;
          renderMenu();
          $('#screen-letters-menu .levels-scroll').scrollTop = 0;
        });
        box.appendChild(b);
      }
      return;
    }
    const mode = menuMode;
    const got = stars();
    const done = randomDone();
    const rtier = shownOr(TIER_IDS.includes(lastTier()[mode]) ? lastTier()[mode] : 't1', TIER_IDS, ageOf); // Leeftijden: never a level outside a parent's ages
    const rgrid = document.createElement('div');
    rgrid.className = 'level-grid klok-grid';
    rgrid.appendChild(
      randomCard({
        t,
        tap,
        title: `${t('random.play')} · ${t(`letters.tier.${rtier}`)}`,
        locked: !shell.unlock.owned,
        solved: done[`${mode}-${rtier}`] || 0,
        done: true,
        onPlay: () => playRandom(mode, rtier),
        onLocked: () => shell.offerUnlock(t('letters.randomLead')),
      }),
    );
    box.appendChild(rgrid);
    for (const tier of TIER_IDS) {
      const line = box.appendChild(menuLine(t('letters.tierLine', { age: ageOf(tier), what: t(`letters.tier.${tier}`) })));
      const grid = document.createElement('div');
      grid.className = 'level-grid klok-grid';
      grid.dataset.tier = `${mode}-${tier}`;
      tagAges(ageOf(tier), line, grid); // Leeftijden (ages.js): a level outside a parent's ages hides
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const id = `${mode}-${tier}-${r}`;
        const isLocked = locked(mode, tier);
        const n = isLocked ? 0 : got[id] || 0;
        const b = levelCell({ num: r, stars: n, locked: isLocked });
        b.dataset.round = id;
        if (isLocked) {
          b.setAttribute('aria-label', t('letters.roundLocked', { n: r }));
          b.addEventListener('click', () => {
            tap();
            offer();
          });
        } else {
          b.setAttribute('aria-label', n ? t('letters.roundStars', { n: r, stars: n }) : t('letters.roundOpen', { n: r }));
          b.addEventListener('click', () => {
            tap();
            startRound(id);
          });
        }
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  function renderCaseToggle() {
    const b = $('#letters-case');
    b.textContent = upper() ? 'Aa' : 'aA';
    b.setAttribute('aria-pressed', String(upper()));
    b.setAttribute('aria-label', upper() ? t('letters.caseOn') : t('letters.caseOff'));
    b.title = t('letters.case');
  }
  $('#letters-case').addEventListener('click', () => {
    tap();
    store.saveGameOption(meta.id, 'upper', !upper());
    // letters-45: "Kleine letter zoeken" becomes "Hoofdletter zoeken" and back, so the menu says so
    if (f45()) renderMenu();
    else renderCaseToggle();
  });

  /** The menu's back: from one kind of round to the list of kinds, from there to the home screen. */
  function menuBack() {
    if (menuMode) {
      menuMode = null;
      renderMenu();
    } else shell.show('home');
  }
  $('#letters-menu-back').addEventListener('click', () => {
    tap();
    menuBack();
  });

  function offer() {
    shell.offerUnlock(t('letters.lockedLead'));
  }

  // ---------- rounds ----------

  function startRound(id) {
    const [mode, tier, r] = String(id).split('-');
    if (!MODES.includes(mode) || !TIER_IDS.includes(tier) || !(Number(r) >= 1 && Number(r) <= ROUNDS_PER_TIER)) return;
    if (locked(mode, tier)) {
      offer();
      return;
    }
    // letters-meer (Mark's mail of 8 Dec 2026: "als elke keer een andere puzzel zou als je de levels
    // hebt uitgespeeld de default moeten zijn"): once every round of this kind and tier has stars,
    // each play of one of them is a fresh round from a new seed, the session's words last; before
    // that the round is the same every time. Its stars stay the round's.
    if (more() && tierDone(mode, tier)) begin({ mode, tier, roundId: id, seed: newSeed(), fresh: true });
    else begin({ mode, tier, roundId: id, seed: hashSeed(`letters:${getLang()}:${id}`) });
  }

  function playRandom(mode, tier, seed = null) {
    if (!shell.unlock.owned) {
      shell.offerUnlock(t('letters.randomLead'));
      return;
    }
    if (!MODES.includes(mode) || !TIER_IDS.includes(tier)) return;
    begin({ mode, tier, roundId: null, seed: seed ?? newSeed() });
  }

  function begin({ mode, tier, roundId, seed, fresh = false }) {
    plays++;
    clearTimer();
    menuMode = mode; // "Rounds" and the back button land on this kind of round
    if (lastTier()[mode] !== tier) store.saveGameOption(meta.id, 'lastTier', { ...lastTier(), [mode]: tier });
    // German words only with the release flag woorden-de-2 (games.js hiddenForLang hides the game without it)
    // French words only with the release flag woorden-fr (the same way)
    const lang = (getLang() === 'de' && !isOn('woorden-de-2')) || (getLang() === 'fr' && !isOn('woorden-fr')) ? 'nl' : getLang();
    const caps = upper() || capsDe(lang, mode); // the case is fixed for the round (tap's tier 3 depends on it)
    // with letters-meer the bigger word lists, and a fresh or random round deals the session's words last
    const key = `${mode}-${tier}:${lang}`;
    const avoid = more() && (fresh || !roundId) ? [...(recent[key] || [])] : [];
    const qs = makeRound({ mode, tier, lang, seed, upper: caps, more: more(), avoid, f45: f45() });
    if (more()) recent[key] = remember(recent[key] || [], wordsOfRound(qs), mode, tier, lang);
    game = { mode, tier, roundId, seed, fresh, lang, upper: caps, qs, i: 0, mistakes: 0, results: [], tries: 0, placed: [], waiting: false, done: false };
    shell.show('letters');
    render();
    grow.start(qs.length, $('#letters-dots')); // Groeiend plantje of diertje: a step per word done
    const seenKey = howSeenKey(mode, caps);
    if (!seenHow()[seenKey]) {
      shell.showOverlay({
        art: `<span class="klok-ov">${artOf(mode, caps)}</span>`,
        title: t('letters.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t(howKey(mode, caps)),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [seenKey]: true });
              shell.hideOverlay();
              startQuestion();
            },
          ],
        ],
      });
    } else startQuestion();
  }

  function resume() {
    if (!game || game.done) return;
    shell.show('letters');
    if (game.waiting) nextQuestion();
    else {
      render();
      startQuestion();
    }
  }

  /** Android back and the menu button: to the menu, the round is kept ("keep playing"). */
  function leave() {
    clearTimer();
    clearHops(); // a letter on its way lands at once (and the word's celebration is not started)
    $('#letters-stage').classList.remove('happy', 'built');
    $('#letters-slots').classList.remove('done');
    shell.hideOverlay();
    shell.show('letters-menu');
  }

  // ---------- showing the word (build, tier 1) ----------

  /** A question is on screen and the card is gone: tier 1 builds show their word for a moment. */
  function startQuestion() {
    if (!game || game.done || game.mode !== 'build') return;
    if (q().hint === 'flash') peek();
  }

  /** Show the word in the slots for PEEK_MS, then hide it again. */
  function peek() {
    const box = $('#letters-slots');
    box.classList.add('peek');
    $('#letters-pic').classList.remove('can-peek');
    if (peekTimer) clearTimeout(peekTimer);
    const token = plays;
    const at = game.i;
    peekTimer = setTimeout(() => {
      peekTimer = null;
      if (token !== plays || !game || game.i !== at) return;
      box.classList.remove('peek');
      $('#letters-pic').classList.toggle('can-peek', !game.done && game.mode === 'build' && q().hint === 'flash');
    }, PEEK_MS);
  }

  $('#letters-pic').addEventListener('click', (e) => {
    if (!e.target.closest?.('.letters-peekbtn')) return;
    if (!game || game.done || game.mode !== 'build' || q().hint !== 'flash' || overlayUp()) return;
    sfx.unlock();
    peek();
  });

  // ---------- one question ----------

  function render() {
    if (!game) return;
    $('#letters-sub').textContent = t(modeKey(game.mode, '', game.upper)); // the round's own case, fixed when it began
    $('#letters-title').textContent = game.roundId ? t('letters.round', { n: game.roundId.split('-')[2] }) : t('random.title');
    $('#screen-letters').dataset.mode = game.mode;
    $('#letters-slots').classList.remove('peek');
    renderPrompt();
    renderPicture();
    renderWord();
    renderSlots();
    renderOptions();
    renderDots();
    setStatus('');
  }

  function renderPrompt() {
    const it = q();
    let key;
    if (game.mode === 'tap') key = !it.cross ? 'letters.findSame' : game.upper ? 'letters.findCapital' : 'letters.findSmall';
    else if (game.mode === 'first') key = 'letters.first';
    else if (game.mode === 'middle') key = 'letters.middle';
    else key = it.hint === 'ghost' ? 'letters.buildGhost' : it.hint === 'flash' ? 'letters.buildFlash' : 'letters.build';
    $('#letters-prompt').textContent = t(key);
  }

  /** The big letter (tap) or the picture (first, middle, build). In a tier 1 build the picture shows the word. */
  function renderPicture() {
    const box = $('#letters-pic');
    box.hidden = false;
    box.classList.toggle('big-letter', game.mode === 'tap');
    box.classList.remove('can-peek', 'example');
    if (game.mode === 'tap') {
      const { big } = tapGlyphs(q(), game.upper);
      box.innerHTML = `<span class="letters-big">${big}</span>`;
      box.setAttribute('role', 'img');
      box.setAttribute('aria-label', t('letters.tile', { l: letterName(game.lang, big) }));
      return;
    }
    const word = q().word;
    const flash = game.mode === 'build' && q().hint === 'flash';
    const pic = wordPictureSvg(pictureOf(game.lang, word));
    if (flash) {
      // tier 1: the picture is a button that shows the word again
      box.innerHTML = `<button type="button" class="letters-peekbtn">${pic}<span class="letters-peek" aria-hidden="true"><svg viewBox="0 0 24 24">${EYE}</svg></span></button>`;
      box.querySelector('button').setAttribute('aria-label', t('letters.peek'));
      box.removeAttribute('role');
      box.removeAttribute('aria-label');
      return;
    }
    box.innerHTML = pic;
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', t('letters.picture'));
  }

  /**
   * Tap: once the letter is found (or shown), the big letter makes way for a drawn example: a picture
   * of a word that starts with it and that word below, its first letter marked (s: a snail, "slak").
   * Letters without such a word in the bank are traced instead. Returns what is announced.
   */
  function renderExample() {
    const box = $('#letters-pic');
    const letter = q().letter;
    const cs = (x) => (game.upper ? caps(x) : x); // the tiles' case, fixed for the round
    const ex = exampleOf(game.lang, letter);
    box.classList.remove('big-letter');
    box.classList.add('example');
    let label;
    if (ex) {
      // German writes a noun with a capital: with small tiles the example reads "Apfel", its A lit up
      const word = game.lang === 'de' && !game.upper ? ex.word[0].toUpperCase() + ex.word.slice(1) : cs(ex.word);
      box.style.setProperty('--n', String(word.length));
      box.innerHTML = `${wordPictureSvg(ex.picture)}<span class="letters-exword" aria-hidden="true"><span class="letters-exfirst">${word[0]}</span>${word.slice(1)}</span>`;
      label = t('letters.example', { l: letterName(game.lang, cs(letter)), word: game.lang === 'de' ? ex.word[0].toUpperCase() + ex.word.slice(1) : ex.word });
    } else {
      const l = cs(letter);
      const text = (cls) => `<text class="${cls}" x="50" y="48" text-anchor="middle" dominant-baseline="central">${l}</text>`;
      box.innerHTML = `<svg class="letters-trace" viewBox="0 0 100 100" aria-hidden="true">${text('trace-guide')}${text('trace-fill')}${text('trace-line')}</svg>`;
      label = t('letters.exampleTrace', { l: letterName(game.lang, l) });
    }
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', label);
    return label;
  }

  /** First and middle letter: the word below the picture with a gap for the missing letter. */
  function renderWord(filled = false) {
    const box = $('#letters-word');
    box.textContent = '';
    if (game.mode !== 'first' && game.mode !== 'middle') {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    const [head, rest] = around(q().word, q().at || 0);
    const gap = document.createElement('span');
    gap.className = `letters-gap${filled ? ' filled' : ''}`;
    gap.textContent = filled ? show(q().letter) : '';
    if (head) box.append(document.createTextNode(show(head)));
    box.append(gap, document.createTextNode(show(rest)));
    box.style.setProperty('--n', String(q().word.length));
    const label = head ? t('letters.gapWordMid', { head: show(head), rest: show(rest) }) : t('letters.gapWord', { rest: show(rest) });
    box.setAttribute('aria-label', filled ? show(q().word) : label);
  }

  function renderSlots() {
    const box = $('#letters-slots');
    box.textContent = '';
    if (game.mode !== 'build') {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    const word = q().word;
    box.dataset.hint = q().hint;
    for (let k = 0; k < word.length; k++) {
      const s = document.createElement('span');
      s.className = `letters-slot${k < game.placed.length ? ' filled' : ''}${k === game.placed.length ? ' next' : ''}`;
      if (k < game.placed.length) s.textContent = show(word[k]);
      else if (q().hint !== 'none') {
        const g = document.createElement('span'); // the word to trace, or to see for a moment
        g.className = 'ghost';
        g.setAttribute('aria-hidden', 'true');
        g.textContent = show(word[k]);
        s.appendChild(g);
      }
      if (flying.has(k)) s.classList.add('arriving'); // its letter is still on the way
      box.appendChild(s);
    }
  }

  function renderOptions() {
    const box = $('#letters-options');
    box.textContent = '';
    const it = q();
    const list = game.mode === 'build' ? it.tiles : it.options;
    const glyphs = game.mode === 'tap' ? tapGlyphs(it, game.upper).tiles : list.map(show);
    box.className = `letters-options n${list.length}`;
    list.forEach((l, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'letters-tile';
      b.dataset.k = String(k);
      b.dataset.letter = l;
      b.textContent = glyphs[k];
      b.setAttribute('aria-label', t('letters.tile', { l: letterName(game.lang, glyphs[k]) })); // an accented tile by its name (e accent aigu)
      if (game.mode === 'build' && usedTiles().has(k)) b.classList.add('used');
      b.addEventListener('click', () => {
        if (!game || game.waiting || overlayUp() || b.classList.contains('used') || b.disabled) return;
        sfx.unlock();
        if (game.mode === 'build') placeTile(k);
        else answer(k);
      });
      box.appendChild(b);
    });
  }

  /** Build mode: which tiles are already in the word (each placed letter takes one tile). */
  function usedTiles() {
    const used = new Set();
    const tiles = q().tiles;
    for (const l of game.placed) {
      const k = tiles.findIndex((x, i) => x === l && !used.has(i));
      if (k >= 0) used.add(k);
    }
    return used;
  }

  function renderDots() {
    const box = $('#letters-dots');
    box.textContent = '';
    for (let k = 0; k < len(); k++) {
      const d = document.createElement('span');
      const r = game.results[k];
      d.className = `klok-dot${r === true ? ' good' : r === false ? ' bad' : ''}${k === game.i && !game.done ? ' now' : ''}`;
      box.appendChild(d);
    }
    box.setAttribute('aria-label', t('letters.progress', { done: Math.min(game.i, len()), total: len() }));
  }

  function setStatus(text) {
    $('#letters-status').textContent = text;
  }

  // ---------- answering ----------

  function answer(k) {
    if (!game || game.mode === 'build' || game.waiting || game.done) return;
    const it = q();
    const tiles = [...document.querySelectorAll('#letters-options .letters-tile')];
    if (it.options[k] === it.letter) {
      tiles[k]?.classList.add('right');
      renderWord(true);
      correct();
      return;
    }
    tiles[k]?.classList.add('wrong');
    if (tiles[k]) tiles[k].disabled = true;
    oops(() => {
      const right = it.options.indexOf(it.letter);
      tiles[right]?.classList.add('right');
      renderWord(true);
      if (game.mode === 'tap') setStatus(renderExample());
    });
  }

  function placeTile(k) {
    if (!game || game.mode !== 'build' || game.waiting || game.done) return;
    const it = q();
    const letter = it.tiles[k];
    if (nextLetterOk(it.word, game.placed, letter)) {
      const from = document.querySelector(`#letters-options .letters-tile[data-k="${k}"]`)?.getBoundingClientRect();
      game.placed.push(letter);
      game.tries = 0; // two wrong tries count per letter, not per word
      renderSlots();
      renderOptions();
      if (game.placed.length === it.word.length) {
        // the whole word: counted at once (the pause before the next word stays as it was); the
        // letters' wave starts once the last letter has landed
        $('#letters-stage').classList.add('built'); // the picture blooms (instead of the plain hop)
        correct();
        hopIn(from, game.placed.length - 1, () => {
          if (game?.waiting) $('#letters-slots').classList.add('done'); // not when left or on to the next word
        });
      } else {
        hopIn(from, game.placed.length - 1);
      }
      // a note higher with every letter, played last: a sound never stops a letter going in
      sfx.plink(game.placed.length);
      return;
    }
    const tile = document.querySelector(`#letters-options .letters-tile[data-k="${k}"]`);
    tile?.classList.remove('wrong');
    void tile?.offsetWidth; // restart the shake
    tile?.classList.add('wrong');
    oops(() => {
      // after two wrong tries the next letter goes in by itself, so nobody gets stuck
      game.placed.push(it.word[game.placed.length]);
      game.tries = 0;
      game.waiting = false;
      renderSlots();
      renderOptions();
      if (game.placed.length === it.word.length) correct();
    }, true);
  }

  /**
   * A letter hops from the tile that was tapped into its slot: a copy of it flies in a small arc (the
   * game itself has already moved on, so a fast child is never held up) and the slot's letter shows
   * when it lands. With reduced motion the letter is simply there.
   */
  const flying = new Set(); // slots whose letter is still hopping in
  const hops = new Set(); // the flights: { fly, anim, k }

  /** Every letter on its way lands at once (leaving, a new question, the screen moving under it). */
  function clearHops() {
    for (const h of hops) {
      h.anim.onfinish = null;
      h.anim.oncancel = null;
      h.anim.cancel();
      h.fly.remove();
    }
    hops.clear();
    flying.clear();
    for (const s of document.querySelectorAll('#letters-slots .letters-slot.arriving')) s.classList.remove('arriving');
    window.removeEventListener('resize', clearHops);
    window.removeEventListener('scroll', clearHops, true);
  }

  /**
   * A letter hops from the tile that was tapped into its slot: a copy of it flies in a small arc (the
   * game itself has already moved on, so a fast child is never held up) and the slot's letter shows
   * when it lands; then `onLand` (the last letter of a word starts the celebration there). With
   * reduced motion the letter is simply there and `onLand` runs at once.
   */
  function hopIn(from, k, onLand = null) {
    const slot = document.querySelectorAll('#letters-slots .letters-slot')[k];
    const to = slot?.getBoundingClientRect();
    if (!from || !to || !from.width || !to.width || reduced() || typeof slot.animate !== 'function') {
      onLand?.();
      return;
    }
    const fly = document.createElement('span');
    fly.className = 'letters-fly';
    fly.setAttribute('aria-hidden', 'true');
    fly.textContent = slot.textContent;
    fly.style.left = `${to.left}px`;
    fly.style.top = `${to.top}px`;
    fly.style.width = `${to.width}px`;
    fly.style.height = `${to.height}px`;
    document.body.appendChild(fly);
    slot.classList.add('arriving');
    flying.add(k);
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const lift = Math.min(60, Math.abs(dy) * 0.35 + 24);
    const anim = fly.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(0.9)` },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - lift}px) scale(1.08)`, offset: 0.55 },
        { transform: 'translate(0, 0) scale(1)' },
      ],
      { duration: HOP_MS, easing: 'ease-in-out' },
    );
    const hop = { fly, anim, k };
    hops.add(hop);
    if (hops.size === 1) {
      // the slots move under a fixed copy when the page scrolls or turns: then it lands at once
      window.addEventListener('resize', clearHops);
      window.addEventListener('scroll', clearHops, true);
    }
    anim.onfinish = () => {
      if (!hops.delete(hop)) return;
      fly.remove();
      flying.delete(k);
      document.querySelectorAll('#letters-slots .letters-slot')[k]?.classList.remove('arriving');
      if (!hops.size) {
        window.removeEventListener('resize', clearHops);
        window.removeEventListener('scroll', clearHops, true);
      }
      onLand?.();
    };
  }

  function correct() {
    if (game.results[game.i] === undefined) game.results[game.i] = true;
    game.waiting = true;
    const tapped = game.mode === 'tap';
    setStatus(tapped ? `${t('letters.good')} ${renderExample()}` : t('letters.good'));
    $('#letters-stage').classList.add('happy');
    renderDots();
    later(tapped ? EXAMPLE_MS : 1300, () => {
      $('#letters-stage').classList.remove('happy', 'built');
      $('#letters-slots').classList.remove('done');
      nextQuestion();
    });
  }

  /** A wrong tap: gentle, counted once per question; after MAX_TRIES the answer is shown. */
  function oops(showRight, build = false) {
    if (game.results[game.i] === undefined) {
      game.results[game.i] = false;
      game.mistakes++;
      renderDots();
    }
    game.tries++;
    sfx.boop();
    setStatus(t('letters.again'));
    if (game.tries < MAX_TRIES) return;
    game.waiting = true;
    later(build ? 500 : 300, () => {
      showRight();
      if (!build) later(game.mode === 'tap' ? EXAMPLE_MS : 1800, nextQuestion);
    });
  }

  function nextQuestion() {
    clearHops();
    $('#letters-stage').classList.remove('built');
    if (!game) return;
    if (game.waiting) grow.step(); // the word is done (right, or shown after the tries): the plant grows
    game.waiting = false;
    game.tries = 0;
    game.placed = [];
    game.i++;
    if (game.i >= len()) {
      finish();
      return;
    }
    render();
    startQuestion();
  }

  function finish() {
    game.done = true;
    const n = starsFor(game.mistakes);
    if (game.roundId) store.recordStars(meta.id, game.roundId, n);
    else store.recordRandomSolved(meta.id, `${game.mode}-${game.tier}`);
    renderDots();
    sfx.chime();
    const right = game.results.filter(Boolean).length;
    const g = game;
    const buttons = [];
    let text = t('letters.winText', { right, total: len() });
    if (!g.roundId) {
      text = `${text} ${t('random.done', { n: randomDone()[`${g.mode}-${g.tier}`] || 1 })}`;
      buttons.push([t('random.new'), 'big primary', () => (shell.hideOverlay(), playRandom(g.mode, g.tier))]);
    } else {
      const next = nextRoundId(g.roundId);
      if (next && !locked(next.split('-')[0], next.split('-')[1])) buttons.push([t('letters.next'), 'big primary', () => (shell.hideOverlay(), startRound(next))]);
      else if (next) {
        text = `${text} ${t('letters.lastFree')}`;
        buttons.push([t('letters.more'), 'big primary', () => (shell.show('letters-menu'), offer())]);
      }
      // once every round of this tier has stars (letters-meer) another play is a fresh round: "Nog een"
      const anew = more() && tierDone(g.mode, g.tier);
      buttons.push([t(anew ? 'random.new' : 'letters.again2'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId))]);
    }
    buttons.push([t('letters.rounds'), buttons.length ? 'big secondary' : 'big primary', () => shell.show('letters-menu')]);
    shell.showOverlay(grow.endCard({
      art: [0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
      title: t(`letters.win${n}`),
      text,
      buttons,
    }));
  }

  /** The next round of the same kind: the next round of this tier, then the first of the next tier. */
  function nextRoundId(id) {
    const [mode, tier, r] = id.split('-');
    if (Number(r) < ROUNDS_PER_TIER) return `${mode}-${tier}-${Number(r) + 1}`;
    const k = TIER_IDS.indexOf(tier);
    return k >= 0 && k + 1 < TIER_IDS.length ? `${mode}-${TIER_IDS[k + 1]}-1` : null;
  }

  $('#letters-back').addEventListener('click', () => {
    tap();
    leave();
  });
  document.addEventListener('keydown', (e) => {
    if (!game || !onScreen('letters') || overlayUp() || game.waiting || game.done) return;
    if (e.target?.closest?.('button') && (e.key === 'Enter' || e.key === ' ')) return;
    if (!/^[a-z]$/i.test(e.key)) return;
    const l = e.key.toLowerCase();
    const it = q();
    if (game.mode === 'build') {
      const used = usedTiles();
      const k = it.tiles.findIndex((x, i) => x === l && !used.has(i));
      if (k >= 0) placeTile(k);
    } else {
      const k = it.options.indexOf(l);
      if (k >= 0) answer(k);
    }
  });

  return {
    async init() {
      return true;
    },
    open() {
      menuMode = null;
      shell.show('letters-menu');
    },
    leave,
    menuBack,
    testHook() {
      return {
        state: () =>
          game && {
            mode: game.mode,
            tier: game.tier,
            lang: game.lang,
            roundId: game.roundId,
            fresh: game.fresh,
            words: wordsOfRound(game.qs),
            i: game.i,
            q: game.qs[game.i],
            placed: [...game.placed],
            mistakes: game.mistakes,
            done: game.done,
            waiting: game.waiting,
          },
        start: (id) => startRound(id),
        menu: (mode) => ((menuMode = mode || null), renderMenu()),
        random: (mode, tier) => playRandom(mode, tier),
        answer: (k) => answer(k),
        place: (k) => placeTile(k),
        peeking: () => $('#letters-slots').classList.contains('peek'),
        stars: () => stars(),
      };
    },
  };
}
