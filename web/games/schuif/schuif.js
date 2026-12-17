// Schuifpuzzel (Sliding Puzzle): one of our own pictures (Legpuzzel's scenes) cut into 3 by 3 or 4 by 4 squares,
// one square empty. A tap on a square next to the empty spot slides it in; a tap on a square further along the same
// row or column slides the squares between along with it. The arrow keys slide the square on that side of the gap.
// The eye shows the whole picture (free, as often as wanted); the light bulb rings the next square of a sure way
// home in orange (rules.js: the shortest way on 3 by 3, the kept way on 4 by 4), so a child is never stuck. Stars
// count only the hints, never moves or time. No timers, no voice; the sounds are the shell's.
//
// The board is a grid of buttons, one per place (so the reading order is the board's); each shows its piece as a
// slice of one picture (a data: URL, CSS background set through el.style), or the empty spot. A slide animates the
// moved pieces from their old places (a transform, nothing with reduced motion).
//
// Saved (games.schuif): puzzles finished per age (`random`, recordRandomSolved), the how-to cards seen (`howSeen`),
// the last age (`lastAge`) and the little numbers on or off per age (`numbers`). The puzzle in hand is kept while
// the app stays open ("keep playing").
import { meta } from './meta.js';
import { AGES, AGE_IDS, NUMBERS_DEFAULT, makePuzzle, slide, canSlide, isSolved, nextWay, afterSteps, starsFor, keyTarget } from './rules.js';
import { ageArt, howSvg, EYE, BULB, NUMS } from './art.js';
import { PICTURE_IDS, pictureSvg } from '../legpuzzel/pictures.js';
import * as store from '../../js/storage.js';
import { newSeed } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, optionCard } from '../../js/menu.js';
import { uiScale } from '../../js/groot.js';
import { tagAges } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const MIN_CELL = 64;
const MAX_CELL = 150;
const PIC = 480; // the picture's own size in its units (square)
const RANGE = { a3: '3-5', a6: '6-7', a8: '8-10' };

export function createSchuif(shell) {
  const { t, tap } = shell;
  const solvedCount = () => store.loadRandomSolved(meta.id);
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (age) => meta.isLocked({ age }, shell.unlock.owned);
  const chosenAge = () => {
    const v = store.loadGameOption(meta.id, 'lastAge', 'a3');
    return AGE_IDS.includes(v) && !locked(v) ? v : 'a3';
  };
  const numbersOn = (age) => {
    const v = store.loadGameOption(meta.id, 'numbers', {}) || {};
    return typeof v[age] === 'boolean' ? v[age] : NUMBERS_DEFAULT[age];
  };
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  const picName = (id) => t(`puzzel.pic.${id}`);

  // { age, picture, w, h, tiles, way, hints, hinting, peek, done, n, img }
  let game = null;
  let cell = MIN_CELL;
  let winTimer = null;

  shell.unlock.onChange(() => {
    if (onScreen('schuif-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'schuif-menu') renderMenu();
    if (name === 'schuif') layout();
  });
  shell.onLangChange(() => {
    if (onScreen('schuif-menu')) renderMenu();
    if (game) render();
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('schuif')) layout();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#schuif-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'schuif-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('schuif.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('schuif');
        render();
      });
      box.appendChild(cont);
    }
    const age = chosenAge();
    box.appendChild(menuHead(t('schuif.pick')));
    const row = document.createElement('div');
    row.className = 'option-row sf-ages';
    const done = solvedCount();
    for (const a of AGE_IDS) {
      const isLocked = locked(a);
      const k = done[a] || 0;
      const card = optionCard({
        art: ageArt(a),
        title: t(`schuif.age.${a}`),
        sub: t(`schuif.sub.${a}`),
        age: !isLocked && k ? t('schuif.solved', { n: k }) : '',
        pressed: isLocked ? undefined : a === age,
        locked: isLocked,
        cls: 'wide sf-age',
        label: isLocked ? t('schuif.lockedAria', { age: t(`schuif.age.${a}`) }) : t('schuif.ageAria', { age: t(`schuif.age.${a}`), sub: t(`schuif.sub.${a}`), n: k }),
      });
      card.dataset.age = a;
      tagAges(RANGE[a], card); // Leeftijden (ages.js): an age outside a parent's ages hides
      card.addEventListener('click', () => {
        tap();
        if (locked(a)) {
          shell.offerUnlock(t('schuif.lockedLead'));
          return;
        }
        store.saveGameOption(meta.id, 'lastAge', a);
        renderMenu();
        $(`#schuif-menu .sf-age[data-age='${a}']`)?.focus();
      });
      row.appendChild(card);
    }
    box.appendChild(row);
    box.appendChild(menuHead(t('schuif.picHead')));
    const grid = document.createElement('div');
    grid.className = 'pic-grid sf-pictures';
    for (const id of PICTURE_IDS) {
      const b = optionCard({ art: pictureSvg(id, 120, 120), title: picName(id), cls: `pic sf-pic pic-${id}`, label: t('schuif.picAria', { name: picName(id) }) });
      b.dataset.picture = id;
      b.addEventListener('click', () => {
        tap();
        begin(chosenAge(), id, newSeed());
      });
      grid.appendChild(b);
    }
    box.appendChild(grid);
    foldLocked(box);
  }

  $('#schuif-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- a puzzle ----------

  function begin(age, picture, seed) {
    if (!AGES[age] || !PICTURE_IDS.includes(picture)) return;
    if (locked(age)) {
      shell.offerUnlock(t('schuif.lockedLead'));
      return;
    }
    clearTimeout(winTimer);
    const { w, h } = AGES[age];
    const p = makePuzzle(age, seed >>> 0);
    const img = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(pictureSvg(picture, PIC, PIC))}")`;
    game = { age, picture, seed: seed >>> 0, w, h, tiles: p.tiles, way: p.way, hints: 0, hinting: false, peek: false, done: false, n: (solvedCount()[age] || 0) + 1, img };
    shell.show('schuif');
    buildBoard();
    render();
    layout();
    say('');
    const how = age === 'a3' ? 'a3' : 'a6';
    if (!seenHow()[how]) {
      shell.showOverlay({
        art: howSvg(),
        title: t('schuif.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t(`schuif.how.${how}`),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [how]: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function leave() {
    clearTimeout(winTimer);
    if (game) game.peek = false;
    shell.hideOverlay();
    shell.show('schuif-menu');
  }
  $('#schuif-back').addEventListener('click', () => {
    tap();
    leave();
  });
  $('#schuif-new').addEventListener('click', () => {
    tap();
    if (game) begin(game.age, game.picture, newSeed());
  });

  $('#sf-peek').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${EYE}</svg>`;
  $('#sf-hint').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${BULB}</svg>`;
  $('#sf-nums').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${NUMS}</svg>`;

  $('#sf-peek').addEventListener('click', () => {
    tap();
    if (!game || game.done) return;
    game.peek = !game.peek;
    render();
  });
  $('#sf-hint').addEventListener('click', () => {
    tap();
    if (!game || game.done) return;
    game.peek = false;
    if (!game.hinting) {
      game.hinting = true;
      game.hints++;
    }
    render();
    $('#sf-board').children[game.way[0]]?.focus({ preventScroll: true });
  });
  $('#sf-nums').addEventListener('click', () => {
    tap();
    if (!game) return;
    const v = store.loadGameOption(meta.id, 'numbers', {}) || {};
    store.saveGameOption(meta.id, 'numbers', { ...v, [game.age]: !numbersOn(game.age) });
    render();
  });

  // ---------- drawing ----------

  function buildBoard() {
    const board = $('#sf-board');
    board.textContent = '';
    board.style.setProperty('--sf-cols', String(game.w));
    for (let i = 0; i < game.w * game.h; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sf-sq';
      b.dataset.i = String(i);
      b.innerHTML = '<span class="sf-num" aria-hidden="true"></span>';
      board.appendChild(b);
    }
  }

  function paintPiece(b, piece) {
    const { w } = game;
    if (b.dataset.piece === String(piece) && b.dataset.cell === String(cell)) return;
    b.dataset.piece = String(piece);
    b.dataset.cell = String(cell);
    if (!piece) {
      b.style.backgroundImage = '';
      b.querySelector('.sf-num').textContent = '';
      return;
    }
    const k = piece - 1;
    b.style.backgroundImage = game.img;
    b.style.backgroundSize = `${w * cell}px ${game.h * cell}px`;
    b.style.backgroundPosition = `${-(k % w) * cell}px ${-Math.floor(k / w) * cell}px`;
    b.querySelector('.sf-num').textContent = String(piece);
  }

  function render() {
    if (!game) return;
    const { w, tiles, done } = game;
    const last = w * game.h; // the missing piece, shown when the picture is whole
    const buttons = $('#sf-board').children;
    const hintAt = game.hinting && !done ? game.way[0] : -1;
    for (let i = 0; i < buttons.length; i++) {
      const b = buttons[i];
      const piece = tiles[i] || (done ? last : 0);
      paintPiece(b, piece);
      b.classList.toggle('gap', !tiles[i] && !done);
      b.classList.toggle('sf-hint', i === hintAt);
      b.classList.toggle('can', !done && !!tiles[i] && canSlide(tiles, w, i));
      const r = Math.floor(i / w) + 1;
      const c = (i % w) + 1;
      const label = !tiles[i] && !done ? t('schuif.sq.gap', { r, c }) : !done && canSlide(tiles, w, i) ? t('schuif.sq.tileCan', { n: piece, r, c }) : t('schuif.sq.tile', { n: piece, r, c });
      b.setAttribute('aria-label', label);
      b.setAttribute('aria-disabled', String(done || !tiles[i] || !canSlide(tiles, w, i)));
    }
    const screen = $('#screen-schuif');
    screen.dataset.age = game.age;
    screen.classList.toggle('sf-numbers', numbersOn(game.age));
    screen.classList.toggle('sf-done', done);
    $('#sf-board').setAttribute('aria-label', t('schuif.board'));
    $('#sf-sub').textContent = t(`schuif.age.${game.age}`);
    $('#sf-title').textContent = picName(game.picture);
    const peek = $('#sf-peek-pic');
    peek.hidden = !game.peek;
    if (game.peek) peek.style.backgroundImage = game.img;
    for (const [id, key, pressed] of [
      ['#sf-peek', 'schuif.peek', game.peek],
      ['#sf-hint', 'schuif.hint', null],
      ['#sf-nums', 'schuif.numbers', numbersOn(game.age)],
    ]) {
      const b = $(id);
      b.setAttribute('aria-label', t(key));
      if (pressed !== null) b.setAttribute('aria-pressed', String(pressed));
      b.disabled = done && id !== '#sf-nums';
    }
    const line = done ? 'schuif.leadWon' : game.peek ? 'schuif.leadPeek' : hintAt >= 0 ? 'schuif.leadHint' : 'schuif.lead';
    const status = $('#sf-status');
    if (status.dataset.key !== line || status.dataset.lang !== t('games.schuif')) {
      status.dataset.key = line;
      status.dataset.lang = t('games.schuif');
      status.textContent = t(line);
    }
  }

  /** What a screen reader hears after a move (the visible line stays calm). */
  function say(text) {
    $('#sf-say').textContent = text;
  }

  /** The board as big as fits (each square MIN_CELL to MAX_CELL px, scaled on large screens). */
  function layout() {
    if (!game) return;
    const box = $('#sf-boardbox');
    const w = box.clientWidth - 16;
    const h = box.clientHeight - 16;
    if (w <= 0 || h <= 0) return;
    const fit = Math.floor(Math.min(w / game.w, h / game.h));
    cell = Math.max(Math.min(MIN_CELL, fit), Math.min(MAX_CELL * uiScale(), fit)); // below MIN_CELL only when the screen is too small for it
    $('#sf-board').style.setProperty('--sf-cell', `${cell}px`);
    $('#sf-peek-pic').style.setProperty('--sf-cell', `${cell}px`);
    for (const b of $('#sf-board').children) delete b.dataset.cell;
    render();
  }

  // ---------- what a tap does ----------

  const playing = () => game && !game.done && onScreen('schuif') && !overlayUp();

  function press(i) {
    if (!playing()) return;
    if (game.peek) {
      // a tap on the board while the whole picture shows puts the pieces back (nothing moves)
      game.peek = false;
      render();
      return;
    }
    const before = game.tiles;
    const r = slide(before, game.w, i);
    if (!r) {
      if (before[i]) sfx.boop();
      return;
    }
    const wasHint = game.hinting && r.steps.length === 1 && r.steps[0] === game.way[0];
    game.way = game.w === 3 ? nextWay(r.tiles, game.w, game.way) : nextWay(r.tiles, game.w, afterSteps(game.way, before, game.w, r.steps));
    game.tiles = r.tiles;
    if (wasHint || game.way.length === 0) game.hinting = false;
    animate(before, r.steps);
    sfx.plink(r.steps.length > 1 ? 0.9 : 0.6);
    say(r.steps.length > 1 ? t('schuif.movedMany', { n: r.steps.length }) : t('schuif.moved', { n: before[r.steps[0]] }));
    if (isSolved(game.tiles)) finish();
    else render();
  }

  /** The moved pieces glide from their old places (nothing with reduced motion). */
  function animate(before, steps) {
    const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    render();
    if (reduce) return;
    const buttons = $('#sf-board').children;
    const w = game.w;
    for (const from of steps) {
      // the piece that was at `from` is now one place nearer the old gap: find where it went
      const piece = before[from];
      const to = game.tiles.indexOf(piece);
      if (to < 0 || to === from) continue;
      const b = buttons[to];
      const dx = ((from % w) - (to % w)) * cell;
      const dy = (Math.floor(from / w) - Math.floor(to / w)) * cell;
      b.classList.remove('glide');
      b.style.transform = `translate(${dx}px, ${dy}px)`;
      void b.offsetWidth;
      b.classList.add('glide');
      b.style.transform = '';
    }
  }

  const board = $('#sf-board');
  board.addEventListener('click', (e) => {
    const b = e.target.closest('.sf-sq');
    if (b) press(Number(b.dataset.i));
  });
  board.addEventListener('contextmenu', (e) => e.preventDefault());
  $('#sf-peek-pic').addEventListener('click', () => {
    if (!game || !game.peek) return;
    tap();
    game.peek = false;
    render();
  });
  document.addEventListener('keydown', (e) => {
    if (!playing() || e.altKey || e.ctrlKey || e.metaKey) return;
    const p = keyTarget(game.tiles, game.w, e.key);
    if (e.key.startsWith('Arrow')) e.preventDefault();
    if (p < 0) return;
    press(p);
    $('#sf-board').children[p]?.focus({ preventScroll: true });
  });

  // ---------- the end ----------

  function finish() {
    game.done = true;
    game.peek = false;
    game.hinting = false;
    render();
    const n = store.recordRandomSolved(meta.id, game.age);
    const stars = starsFor(game.hints);
    const { age, picture } = game;
    sfx.chime();
    clearTimeout(winTimer);
    winTimer = setTimeout(() => {
      if (!game || !game.done || !onScreen('schuif')) return;
      shell.showOverlay({
        art: [0, 1, 2].map((k) => `<svg class="star ${k < stars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
        title: t(`schuif.win${stars}`),
        text: t('schuif.winText', { n }),
        buttons: [
          [t('schuif.again'), 'big primary', () => (shell.hideOverlay(), begin(age, picture, newSeed()))],
          [t('schuif.toMenu'), 'big secondary', () => shell.show('schuif-menu')],
        ],
      });
    }, 900);
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('schuif-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            age: game.age,
            picture: game.picture,
            w: game.w,
            h: game.h,
            tiles: game.tiles.slice(),
            way: game.way.slice(),
            hints: game.hints,
            hinting: game.hinting,
            peek: game.peek,
            done: game.done,
            numbers: numbersOn(game.age),
            cell,
            n: game.n,
          },
        start: (age, picture, seed) => {
          if (locked(age)) return false;
          begin(age, picture, seed >>> 0);
          return true;
        },
        /** The place to tap next on the way home (or -1 when solved). */
        next: () => (game && game.way.length ? game.way[0] : -1),
        at: (i) => {
          const r = $('#sf-board').children[i].getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2];
        },
        solved: () => solvedCount(),
      };
    },
  };
}
