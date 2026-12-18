// Slangetje: steer a friendly snake and eat things in the right order: numbers (counting), the
// letters of a word, or only the fruit of one colour. A mistake is a gentle "oops" and one part
// shorter, never a game over; the oldest tier has walls and bumping ends the round (try again).
// The rules live in rules.js, the pictures in art.js; the shell (web/js/main.js) owns the overlay
// card, the sound settings and the purchase, and passes them in as `shell`.
//
// Saved (games.slang): stars per level (`stars`, only ever raised) and which how-to cards were seen
// ('howSeen'). Both read from the save each time they are used. An unfinished round is kept while
// the app stays open ("keep playing" in the menu), not across a restart.
//
// The snake waits for the child: a round, and a round coming back from the pause or the menu,
// starts with the first swipe or arrow.
import { meta } from './meta.js';
import { MODES, TIERS, OPPOSITE, tierOf, createRound, turn, step, expected, total, currentWord, starsFor, parSeconds, pathDirection, isCorrect, canCompact, countSequence, spellable } from './rules.js';
import { snakeSvg, modeSvg, wordPictureSvg, numberFruitSvg, colorFruitSvg, drawBoard, drawNumberFruit, drawLetterTile, drawColorFruit, drawHelpRing, drawSnake, ITEM_R, glyphSizes, FRUIT_COLORS } from './art.js';
import { getLang } from '../../js/i18n.js';
import { hiddenForLang } from '../../js/games.js';
import { letterName } from '../letters/alphabet.js';
// the language a random letters round picks its words by: German with woorden-de-2, French with woorden-fr, else the bank's
const lexLang = (L) => (L === 'de' && isOn('woorden-de-2') ? 'de' : L === 'fr' && isOn('woorden-fr') ? 'fr' : 'nl');
import { isOn, markShownBy } from '../../js/release.js';
import * as store from '../../js/storage.js';
import { makeRandom, newSeed, randomCard } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { levelCell, menuHead, menuLine } from '../../js/menu.js';
import { uiScale } from '../../js/groot.js';
import { tagAges, levelShown, parseRange } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const ARROW = '<path d="M12 4 4.5 13H9v7h6v-7h4.5z"/>';
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
const SWIPE = 22; // px of finger movement that turn the snake while the finger is still down
const FLICK = 8; // px: a shorter movement is a tap (steer towards it), a longer one a swipe (review of PR #12)
const MIN_CELL = 20; // px: below this a big board is shrunk, so numbers and letters stay readable
const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function createSlang(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};

  let levels = [];
  let loadFailed = false;
  let game = null; // { level, state, prev (the snake one step ago) }
  let paused = false; // the pause card is up
  let manual = false; // tests step the snake themselves (test hook only)
  let raf = 0;
  let last = 0;
  let acc = 0; // seconds since the last step
  let clock = 0; // seconds of animation, for the little wobbles
  let plays = 0; // counts rounds started, so a late card never lands on a newer round
  let cardTimer = null;
  let randomBusy = false;
  let nav = 0; // counts screen changes: a random round that arrives after the child left is dropped
  const fx = { flash: 0, squash: 0, shake: 0, parts: [] };
  let cell = 24;
  let dpr = 1;
  const canvas = $('#slang-canvas');
  const ctx = canvas.getContext('2d');

  const locked = (level) => !level.free && !shell.unlock.owned;
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  const colorName = (i) => t(`slang.color.${i}`);
  const interval = () => 1 / game.level.speed;

  shell.unlock.onChange(() => {
    if (onScreen('slang-menu')) renderMenu();
  });
  shell.onShow((name) => {
    nav++;
    if (name === 'slang-menu') renderMenu();
    if (name === 'slang') requestAnimationFrame(() => (fit(), draw()));
    else stopLoop();
  });
  shell.onLangChange(() => {
    // a kept letters round spells the word of the new language (review of PR #12); in German the
    // letter levels wait for German words (step 2, games.js hiddenForLang), so the round is dropped
    if (game && game.state.mode === 'letters' && hiddenForLang('slang-letters', getLang())) game = null;
    // German has no word of 7 letters or fewer for a few pictures (Schnecke): a round with one of them is dropped too (woorden-de-2)
    if (game && game.state.mode === 'letters' && !spellable(game.level, getLang())) game = null;
    // a random letters round was picked by the length of its language's words: to or from German it is dropped
    if (game && game.state.mode === 'letters' && String(game.level.id).startsWith('r-') && lexLang(getLang()) !== lexLang(game.state.lang)) game = null;
    if (game && game.state.mode === 'letters' && !game.state.over && getLang() !== game.state.lang) {
      game = { ...game, state: createRound(game.level, { lang: getLang(), landscape: game.landscape, compact: game.state.compact }), prev: null };
      setStatus(t('slang.goOn'));
    }
    if (onScreen('slang-menu')) renderMenu();
    if (game) {
      renderHud();
      renderTarget();
    }
  });
  window.addEventListener('resize', () => {
    if (onScreen('slang') && game) {
      fit();
      draw();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game && onScreen('slang') && game.state.started && !game.state.over && !overlayUp()) pause();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#slang-menu');
    box.textContent = '';
    if (game && !game.state.over) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'slang-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('slang.continue');
      cont.addEventListener('click', () => {
        tap();
        resumeFromMenu();
      });
      box.appendChild(cont);
    }
    const got = stars();
    for (const mode of MODES) {
      const ofMode = levels.filter((l) => l.mode === mode);
      if (!ofMode.length || hiddenForLang(`slang-${mode}`, getLang())) continue; // the letter levels wait for German words
      const head = menuHead(t(`slang.mode.${mode}`), { art: modeSvg(mode), sub: t(`slang.mode.${mode}Sub`), cls: 'slang-mode' });
      head.dataset.mode = mode;
      markShownBy(head, (on) => !hiddenForLang(`slang-${mode}`, getLang(), on)); // acceptance only: French letters ('woorden-fr')
      // Leeftijden: the kind of round hides with its last level (from the youngest of its tiers, every tier "from N")
      tagAges(Math.min(...ofMode.map((l) => parseRange(TIERS[l.tier].age)?.[0] ?? 3)), head);
      box.appendChild(head);
      const nextOpen = ofMode.find((l) => !got[l.id] && !locked(l) && levelShown(TIERS[l.tier].age));
      for (const tier of Object.keys(TIERS)) {
        const group = ofMode.filter((l) => l.tier === tier);
        if (!group.length) continue;
        const line = box.appendChild(menuLine(t('slang.age', { age: TIERS[tier].age })));
        const grid = document.createElement('div');
        tagAges(TIERS[tier].age, line, grid); // Leeftijden (ages.js): a level for older children than a parent's ages hides
        grid.className = 'level-grid slang-grid';
        grid.appendChild(
          randomCard({
            t,
            tap,
            locked: !shell.unlock.owned,
            solved: store.loadRandomSolved(meta.id)[`${mode}-${tier}`] || 0,
            done: true,
            onPlay: () => playRandom(mode, tier),
            onLocked: () => shell.offerUnlock(t('random.lead')),
          }),
        );
        for (const level of group) {
          const isLocked = locked(level);
          const n = isLocked ? 0 : got[level.id] || 0;
          const b = levelCell({ num: level.id, stars: n, locked: isLocked, next: !!(nextOpen && nextOpen.id === level.id) });
          b.dataset.level = String(level.id);
          if (isLocked) {
            b.setAttribute('aria-label', t('slang.levelLocked', { n: level.id }));
            b.addEventListener('click', () => {
              tap();
              offer();
            });
          } else {
            b.setAttribute('aria-label', n ? t('slang.levelStars', { n: level.id, stars: n }) : t('slang.levelOpen', { n: level.id }));
            b.addEventListener('click', () => {
              tap();
              start(level.id);
            });
          }
          grid.appendChild(b);
        }
        box.appendChild(grid);
      }
    }
    foldLocked(box);
  }

  /** The app-wide offer, with a line about what it opens here. */
  function offer() {
    shell.offerUnlock(t('slang.lockedLead', { free: levels.filter((l) => l.free).length || meta.free, total: levels.length || 30 }));
  }

  // ---------- a round ----------

  function start(id) {
    const level = levels.find((l) => l.id === id);
    if (!level) return;
    if (locked(level)) {
      offer();
      return;
    }
    begin(level);
  }

  /** A random round of one kind and age tier (full version only). */
  async function playRandom(mode, tier, { seed = null } = {}) {
    if (!shell.unlock.owned) {
      shell.offerUnlock(t('random.lead'));
      return;
    }
    if (randomBusy) return;
    randomBusy = true;
    let level = null;
    try {
      const token = nav;
      level = await makeRandom(shell, 'slang', 'randomLevel', [mode, tier, seed ?? newSeed(), lexLang(getLang())], { stillWanted: () => nav === token && shell.unlock.owned });
    } finally {
      randomBusy = false;
    }
    if (!level || !shell.unlock.owned) return;
    level.random = `${mode}-${tier}`;
    begin(level);
  }

  function begin(level) {
    plays++;
    cancelCard();
    paused = false;
    acc = 0;
    fx.flash = fx.squash = fx.shake = 0;
    fx.parts = [];
    const landscape = window.innerWidth > window.innerHeight * 1.2;
    const make = (compact) => ({ level, landscape, state: createRound(level, { lang: getLang(), landscape, compact }), prev: null });
    game = make(false);
    shell.show('slang');
    renderHud();
    setStatus(t('slang.start'));
    renderTarget();
    fit();
    if (cell < MIN_CELL && canCompact(level)) {
      // a small screen: the same level on a board two squares smaller, so everything stays readable
      game = make(true);
      renderTarget();
      fit();
    }
    draw();
    const how = howKeys(level).filter((k) => !seenHow()[k]);
    if (how.length) {
      shell.showOverlay({
        art: `<span class="slang-ov">${modeSvg(level.mode)}</span>`,
        title: t('slang.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: howText(level),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), ...Object.fromEntries(how.map((k) => [k, true])) });
              shell.hideOverlay();
              startLoop(); // the help ring may move again
            },
          ],
        ],
      });
    }
    startLoop();
  }

  /** Which how-to cards this level needs: the kind of round, a new way of counting, and bumps. */
  function howKeys(level) {
    const keys = [level.mode];
    if (level.mode === 'count' && (level.step || 1) !== 1) keys.push(level.step < 0 ? 'count-down' : 'count-twos');
    if (tierOf(level).selfHit) keys.push('bump');
    return keys;
  }

  /** The how-to text, with this level's own numbers (1, 2, 3 … or 2, 4, 6 … or 10, 9, 8 …). */
  function howText(level) {
    let text = t(`slang.how.${level.mode}`, level.mode === 'count' ? { seq: countSequence(level).slice(0, 3).join(', ') } : {});
    if (tierOf(level).selfHit) text = `${text} ${t('slang.how.bump')}`;
    return text;
  }

  function renderHud() {
    const { level } = game;
    $('#slang-sub').textContent = t(`slang.mode.${level.mode}`);
    $('#slang-title').textContent = level.random ? t('random.title') : t('slang.level', { n: level.id });
  }

  /** The "eat this" panel above the board. */
  function renderTarget() {
    const s = game.state;
    const box = $('#slang-target');
    box.textContent = '';
    const art = document.createElement('span');
    art.className = 'slang-target-art';
    const main = document.createElement('span');
    main.className = 'slang-target-main';
    const what = document.createElement('span');
    what.className = 'slang-target-what';
    const prog = document.createElement('span');
    prog.className = 'slang-target-progress';
    const next = expected(s);
    if (s.mode === 'letters') {
      const w = currentWord(s);
      art.innerHTML = wordPictureSvg(w.id);
      what.classList.add('slang-word');
      w.letters.forEach((ch, i) => {
        const span = document.createElement('span');
        span.className = `slang-letter ${i < w.done ? 'done' : i === w.done && !s.over ? 'next' : ''}`;
        span.textContent = ch;
        what.appendChild(span);
      });
      what.setAttribute('aria-label', s.over ? t('slang.winText') : t('slang.eatLetter', { letter: letterName(s.lang, next) })); // Ä: "A-Umlaut"
      const words = s.level.words.length;
      prog.textContent = words > 1 ? t('slang.progress', { done: Math.min(w.index + (s.over ? 1 : 0), words), total: words }) : '';
    } else if (s.mode === 'count') {
      art.innerHTML = numberFruitSvg(s.over ? s.seq[s.seq.length - 1] : next);
      what.textContent = s.over ? t('slang.winText') : t('slang.eatNumber', { n: next });
      prog.textContent = t('slang.progress', { done: s.idx, total: total(s) });
    } else {
      art.innerHTML = colorFruitSvg(s.over ? s.seq[s.seq.length - 1] : next);
      what.textContent = s.over ? t('slang.winText') : t('slang.eatColor', { color: colorName(next) });
      prog.textContent = t('slang.progress', { done: s.idx, total: total(s) });
    }
    main.appendChild(what);
    const status = document.createElement('span');
    status.id = 'slang-status';
    status.className = 'slang-status';
    status.setAttribute('aria-live', 'polite');
    status.textContent = statusText;
    box.append(art, main, prog, status); // the status gets a row of its own, the panel's full width
  }

  let statusText = '';
  function setStatus(text) {
    statusText = text;
    const el = $('#slang-status');
    if (el) el.textContent = text;
  }

  /** The child steers: a swipe, an arrow button or a key. The first one starts the snake. */
  function steer(dir) {
    if (!game || game.state.over || !onScreen('slang') || overlayUp()) return;
    sfx.unlock();
    const s = game.state;
    const wasStarted = s.started;
    if (turn(s, dir) && !wasStarted) {
      game.prev = null; // no slide back to where it was before the hold (review of PR #12)
      setStatus('');
      acc = 0;
      startLoop();
    }
  }

  function advance() {
    const s = game.state;
    game.prev = s.snake.map((p) => p.slice());
    const before = expected(s);
    const events = step(s);
    for (const e of events) {
      if (e.type === 'eat') {
        sfx.munch();
        fx.squash = 1;
        burst(s.snake[0], e.value);
        if (s.over) continue; // the 'done' event follows
        if (s.mode === 'colors' && expected(s) !== before) {
          setStatus(t('slang.newColor', { color: colorName(expected(s)) }));
          sfx.plink(3);
        } else setStatus('');
        renderTarget();
      } else if (e.type === 'oops') {
        sfx.boop();
        fx.flash = 1;
        fx.shake = 1;
        const want = expected(s);
        setStatus(
          s.mode === 'count' ? t('slang.oopsNumber', { n: want }) : s.mode === 'letters' ? t('slang.oopsLetter', { letter: want }) : t('slang.oopsColor', { color: colorName(want) }),
        );
      } else if (e.type === 'done') finish();
      else if (e.type === 'crash') crashed();
    }
  }

  function finish() {
    const { level, state: s } = game;
    const seconds = s.steps / level.speed; // the snake's own time, pauses not counted
    const n = starsFor({ tier: level.tier, mistakes: s.mistakes, seconds, par: parSeconds(level, s.cols, s.rows) });
    if (level.random) store.recordRandomSolved(meta.id, level.random); // no stars per random board
    else store.recordStars(meta.id, String(level.id), n);
    setStatus('');
    renderTarget();
    sfx.chime();
    const token = plays;
    cancelCard();
    cardTimer = setTimeout(() => {
      cardTimer = null;
      if (token !== plays || !onScreen('slang')) return;
      showWinCard(level, n);
    }, 900);
  }

  function showWinCard(level, n) {
    if (level.random) {
      shell.showOverlay({
        art: [0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
        title: t(`slang.win${n}`),
        text: `${t('slang.winText')} ${t('random.done', { n: store.loadRandomSolved(meta.id)[level.random] || 1 })}`,
        buttons: [
          [t('random.new'), 'big primary', () => (shell.hideOverlay(), playRandom(level.mode, level.tier))],
          [t('slang.levels'), 'big secondary', () => shell.show('slang-menu')],
        ],
      });
      return;
    }
    const ofMode = levels.filter((l) => l.mode === level.mode);
    const next = ofMode[ofMode.indexOf(level) + 1]; // "Next" stays with the same kind of round
    const buttons = [];
    let text = t('slang.winText');
    if (next && !locked(next)) buttons.push([t('slang.next'), 'big primary', () => (shell.hideOverlay(), start(next.id))]);
    else if (next) {
      text = `${text} ${t('slang.lastFree')}`;
      // the offer over the level list, so "Later" lands there and not on the finished board
      buttons.push([t('slang.more'), 'big primary', () => (shell.show('slang-menu'), offer())]);
    }
    buttons.push([t('slang.levels'), buttons.length ? 'big secondary' : 'big primary', () => shell.show('slang-menu')]);
    shell.showOverlay({
      art: [0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
      title: t(`slang.win${n}`),
      text,
      buttons,
    });
  }

  function crashed() {
    const { level } = game;
    sfx.lose();
    fx.flash = 1;
    fx.shake = 1;
    const token = plays;
    cancelCard();
    cardTimer = setTimeout(() => {
      cardTimer = null;
      if (token !== plays || !onScreen('slang')) return;
      shell.showOverlay({
        art: `<span class="slang-ov">${snakeSvg()}</span>`,
        title: t('slang.crash'),
        text: t('slang.crashText'),
        buttons: level.random
          ? [
              [t('random.same'), 'big primary', () => (shell.hideOverlay(), begin(level))],
              [t('random.new'), 'big secondary', () => (shell.hideOverlay(), playRandom(level.mode, level.tier))],
              [t('slang.menuBtn'), 'big secondary', () => shell.show('slang-menu')],
            ]
          : [
              [t('slang.again'), 'big primary', () => (shell.hideOverlay(), start(level.id))],
              [t('slang.menuBtn'), 'big secondary', () => shell.show('slang-menu')],
            ],
      });
    }, 800);
  }

  function cancelCard() {
    if (cardTimer) clearTimeout(cardTimer);
    cardTimer = null;
  }

  /** The snake waits until the child steers again (after the pause card or the menu). */
  function hold() {
    const s = game?.state;
    if (!s || s.over) return;
    if (s.started) {
      s.started = false;
      s.queue = [];
      setStatus(t('slang.goOn'));
    }
  }

  function pause() {
    if (!game || game.state.over || overlayUp()) return;
    paused = true;
    hold();
    shell.showOverlay({
      art: `<span class="slang-ov">${snakeSvg()}</span>`,
      title: t('slang.pause'),
      text: t('slang.pauseText'),
      buttons: [
        [t('slang.resume'), 'big primary', resume],
        [t('slang.menuBtn'), 'big secondary', leave],
      ],
    });
  }

  function resume() {
    shell.hideOverlay();
    paused = false;
    startLoop();
  }

  function resumeFromMenu() {
    if (!game || game.state.over) return;
    paused = false;
    hold();
    shell.show('slang');
    renderHud();
    renderTarget();
    fit();
    draw();
    startLoop();
  }

  /** The board -> the menu (the round is kept for this session: "keep playing"). */
  function leave() {
    cancelCard();
    hold();
    paused = false;
    shell.hideOverlay();
    shell.show('slang-menu');
  }

  // ---------- the loop ----------

  function startLoop() {
    if (raf || !onScreen('slang')) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function frame(now) {
    raf = 0;
    if (!game || !onScreen('slang')) return;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    clock += dt;
    const s = game.state;
    if (s.started && !s.over && !paused && !manual && !overlayUp()) {
      acc += dt;
      while (acc >= interval() && !s.over) {
        acc -= interval();
        advance();
      }
    }
    fx.flash = Math.max(0, fx.flash - dt * 3);
    fx.squash = Math.max(0, fx.squash - dt * 5);
    fx.shake = Math.max(0, fx.shake - dt * 4);
    fx.parts = fx.parts.filter((p) => (p.life -= dt) > 0);
    for (const p of fx.parts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
    }
    draw();
    // Only keep drawing while something moves (review of PR #12: a waiting snake ran 60 fps):
    // the snake, an effect, or the youngest tier's pulsing help ring.
    if (needsFrames()) raf = requestAnimationFrame(frame);
  }

  function needsFrames() {
    if (!game) return false;
    const s = game.state;
    if (fx.flash || fx.squash || fx.shake || fx.parts.length) return true;
    if (s.over || paused || overlayUp()) return false;
    if (s.started && !manual) return true;
    return tierOf(s.level).help && !reducedMotion();
  }

  function burst([r, c], value) {
    if (reducedMotion()) return;
    const x = (c + 0.5) * cell;
    const y = (r + 0.5) * cell;
    const color = game.state.mode === 'count' ? '#ff9f43' : game.state.mode === 'letters' ? '#c9a14a' : FRUIT_COLORS[value % FRUIT_COLORS.length].base;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      fx.parts.push({ x, y, vx: Math.cos(a) * cell * 4, vy: Math.sin(a) * cell * 4 - cell * 2, life: 0.35, color });
    }
  }

  // ---------- drawing ----------

  function fit() {
    if (!game) return;
    const stage = $('#slang-stage');
    stage.classList.toggle('side', window.innerWidth > window.innerHeight * 1.2);
    const wrap = $('#slang-board');
    const { cols, rows } = game.state;
    const w = wrap.clientWidth - 8;
    const h = wrap.clientHeight - 8;
    cell = Math.max(10, Math.floor(Math.min(w / cols, h / rows, 60 * uiScale()))); // larger on a classroom display
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = `${cols * cell}px`;
    canvas.style.height = `${rows * cell}px`;
    canvas.width = Math.round(cols * cell * dpr);
    canvas.height = Math.round(rows * cell * dpr);
  }

  /** The snake's parts in pixels, sliding from where they were a step ago to where they are now. */
  function snakePoints() {
    const s = game.state;
    const f = s.started && !s.over && !manual ? Math.min(1, acc / interval()) : 1;
    const prev = game.prev || s.snake;
    return s.snake.map(([r, c], i) => {
      const p = prev[i] || prev[prev.length - 1];
      let rr = r;
      let cc = c;
      if (p && Math.abs(p[0] - r) + Math.abs(p[1] - c) === 1) {
        rr = p[0] + (r - p[0]) * f;
        cc = p[1] + (c - p[1]) * f;
      }
      return [(cc + 0.5) * cell, (rr + 0.5) * cell];
    });
  }

  function draw() {
    if (!game) return;
    const s = game.state;
    const reduced = reducedMotion();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, s.cols * cell, s.rows * cell);
    if (fx.shake && !reduced) ctx.translate(Math.sin(clock * 70) * cell * 0.1 * fx.shake, 0);
    drawBoard(ctx, { cols: s.cols, rows: s.rows, cell, wrap: s.wrap, walls: s.walls });
    const help = tierOf(s.level).help && !s.over;
    for (const it of s.items) {
      const x = (it.c + 0.5) * cell;
      const y = (it.r + 0.5) * cell;
      const r = cell * ITEM_R;
      if (help && isCorrect(s, it)) drawHelpRing(ctx, x, y, r, reduced ? 0 : clock);
      if (s.mode === 'count') drawNumberFruit(ctx, x, y, r, it.value, cell);
      else if (s.mode === 'letters') drawLetterTile(ctx, x, y, r * 0.92, it.value, cell);
      else drawColorFruit(ctx, x, y, r, it.value);
    }
    const tongue = !reduced && s.started && !s.over && clock % 2.6 < 0.3;
    drawSnake(ctx, snakePoints(), cell, s.dir, { flash: fx.flash, tongue, squash: reduced ? 0 : fx.squash });
    for (const p of fx.parts) {
      ctx.globalAlpha = Math.min(1, p.life / 0.2);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, cell * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---------- input ----------

  for (const b of document.querySelectorAll('#slang-pad [data-dir]')) {
    b.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${ARROW}</svg>`);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      steer(b.dataset.dir);
    });
    b.addEventListener('click', (e) => {
      if (e.detail === 0) steer(b.dataset.dir); // a keyboard press on the button (a tap was handled on pointerdown)
    });
  }

  let swipe = null; // { x, y, moved }
  const board = $('#slang-board');
  board.addEventListener('pointerdown', (e) => {
    swipe = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false };
    board.setPointerCapture?.(e.pointerId);
  });
  board.addEventListener('pointermove', (e) => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
    steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    swipe = { ...swipe, x: e.clientX, y: e.clientY, moved: true }; // a longer swipe can turn again
  });
  const dirOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  const endSwipe = (e) => {
    if (!swipe) return;
    const sw = swipe;
    swipe = null;
    if (sw.moved || !game) return;
    // a short swipe (8 px or more, under the turning distance) still goes the way the finger went
    const mx = e.clientX - sw.x0;
    const my = e.clientY - sw.y0;
    if (Math.max(Math.abs(mx), Math.abs(my)) >= FLICK) {
      steer(dirOf(mx, my));
      return;
    }
    // a tap: steer towards where the child tapped, seen from the head
    const rect = canvas.getBoundingClientRect();
    const [hr, hc] = game.state.snake[0];
    const dx = e.clientX - (rect.left + (hc + 0.5) * cell);
    const dy = e.clientY - (rect.top + (hr + 0.5) * cell);
    if (Math.max(Math.abs(dx), Math.abs(dy)) < cell * 0.6) return;
    let dir = dirOf(dx, dy);
    const s = game.state;
    const facing = s.queue.length ? s.queue[s.queue.length - 1] : s.dir;
    if (dir === OPPOSITE[facing] && s.started) {
      // behind the snake: turn along the other axis, towards the tap (or to one side when it is
      // straight behind), instead of doing nothing
      dir = facing === 'up' || facing === 'down' ? (dx >= 0 ? 'right' : 'left') : dy >= 0 ? 'down' : 'up';
    }
    steer(dir);
  };
  board.addEventListener('pointerup', endSwipe);
  board.addEventListener('pointercancel', () => (swipe = null));

  document.addEventListener('keydown', (e) => {
    if (!onScreen('slang') || !game) return;
    // Space or Enter on a focused arrow button presses that button (its click steers)
    if ((e.key === ' ' || e.key === 'Enter') && e.target?.closest?.('#slang-pad')) return;
    if (KEYS[e.key]) {
      e.preventDefault();
      steer(KEYS[e.key]);
    } else if ((e.key === ' ' || e.key === 'p' || e.key === 'Escape') && !overlayUp()) {
      e.preventDefault();
      pause();
    }
  });

  $('#slang-pause').addEventListener('click', () => {
    tap();
    pause();
  });
  $('#slang-back').addEventListener('click', () => {
    tap();
    leave();
  });

  return {
    open() {
      if (loadFailed) {
        shell.showOverlay({ title: t('error.title'), text: t('slang.loadError'), buttons: [[t('error.retry'), 'big primary', () => location.reload()]] });
        return;
      }
      shell.show('slang-menu');
    },
    leave,
    /** Load the levels; false if that failed (opening the game then explains). */
    async init() {
      try {
        const res = await fetch(new URL('./levels.json', import.meta.url));
        if (!res.ok) throw new Error(`levels.json: HTTP ${res.status}`);
        levels = await res.json();
        return true;
      } catch (err) {
        console.error(err);
        loadFailed = true;
        return false;
      }
    },
    testHook() {
      const snap = () => {
        if (!game) return null;
        const s = game.state;
        return {
          id: game.level.id,
          mode: s.mode,
          cols: s.cols,
          rows: s.rows,
          snake: s.snake.map((p) => p.slice()),
          dir: s.dir,
          started: s.started,
          idx: s.idx,
          total: total(s),
          expected: expected(s),
          items: s.items.map((it) => ({ r: it.r, c: it.c, value: it.value })),
          mistakes: s.mistakes,
          over: s.over,
          paused,
          cell,
          compact: !!s.compact,
          glyphs: glyphSizes(cell),
          looping: !!raf,
        };
      };
      return {
        start: (id) => start(id),
        playRandom: (mode, tier, seed) => playRandom(mode, tier, { seed }),
        randomSolved: () => store.loadRandomSolved(meta.id),
        manual: (on) => {
          manual = !!on;
          if (!manual) startLoop();
        },
        advance: (n = 1) => {
          for (let i = 0; i < n && game && game.state.started && !game.state.over; i++) advance();
          draw();
          return snap();
        },
        autopilot: () => (game ? pathDirection(game.state) : null),
        steer: (dir) => steer(dir),
        pause: () => pause(),
        state: snap,
        stars: () => stars(),
        levels: () => levels.map((l) => ({ id: l.id, mode: l.mode, tier: l.tier, free: !!l.free })),
      };
    },
  };
}
