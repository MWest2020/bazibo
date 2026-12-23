// Zoek de verschillen (Spot the Difference): two of Verhalen's pictures side by side (stacked on an upright phone), a
// few things different. A tap on a difference in either picture finds it: a ring and a tick in both pictures, a dot
// under them fills with a tick. A tap on nothing leaves a small grey dotted ring that fades, and counts for nothing
// (never red, never a "wrong" sound). The light bulb lights the area of one difference not found yet; after five taps
// on nothing in a row it glows by itself (an offer, it does nothing on its own). Stars count hints only (3-5 always 3).
// No clock, no counter of taps, no lives. The design: docs/plans/designs-2026-12b.md; the rules: rules.js.
//
// Keyboard and screen readers: every thing in both pictures is a real button (invisible, its focus ring shows where it
// is) named by what it is, its look and where it is ("haas, links", "doos, open, rechts"), and the place where the other
// picture has a thing this one has not is a button too ("lege plek, in het midden"): a child who cannot see the
// pictures compares the two lists of buttons and presses what differs (rules.js buttonsOf). A pointer tap never lands
// on these buttons (pointer-events: none); it is a tap on the picture.
//
// Saved (games.verschillen): stars per age and story (`stars`, recordStars, key `<age>:<story>`), puzzles finished per
// age (`random`, recordRandomSolved), the how-to cards seen (`howSeen`) and the last age (`lastAge`). Nothing about
// taps, misses or time. The puzzle in hand is kept while the app stays open ("Verder spelen").
import { meta } from './meta.js';
import { AGE_IDS, RANGE, BANDS, PAGE_W, PAGE_H, makePuzzle, hitAt, starsFor, measurer, buttonsOf, rng, shuffle } from './rules.js';
import { BOXES } from './boxes.js';
import { BANK } from './bank.js';
import { ageArt, howSvg, BULB, AGAIN } from './art.js';
import { sceneData, sceneDataSvg, coverSvg } from '../verhalen/art.js';
import { scenesOf, shelvesShown, storyById } from '../verhalen/stories.js';
import { isOn } from '../../js/release.js';
import * as store from '../../js/storage.js';
import { newSeed, DICE_SVG } from '../../js/random.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, optionCard, starsHtml } from '../../js/menu.js';
import { tagAges } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const NS = 'http://www.w3.org/2000/svg';
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
/** After this many taps on nothing in a row the light bulb glows by itself (an offer). */
export const MISS_OFFER = 5;
/** Fresh seeds tried for a new puzzle before the seed bank (bank.js) is asked. */
const FRESH = 16;
const GAP = 10; // px between the two pictures
/** The smallest a thing's button is (page units): 34 of 400 is 26 px on the 304 px picture of a 320 px phone. */
const MIN_BUTTON = 34;

/** A thing's box on the page: from boxes.js, or measured in a hidden picture when a new drawing is not in it yet. */
function makeMeasure() {
  const memo = new Map();
  let host = null;
  return measurer((key, item) => {
    const b = BOXES[key];
    if (b) return { x: b[0], y: b[1], w: b[2], h: b[3] };
    if (memo.has(key)) return memo.get(key);
    if (!host) {
      host = document.createElement('div');
      host.setAttribute('aria-hidden', 'true');
      host.style.position = 'absolute';
      host.style.left = '-10000px';
      host.style.top = '0';
      host.style.width = `${PAGE_W}px`;
      host.style.height = `${PAGE_H}px`;
      document.body.appendChild(host);
    }
    host.innerHTML = sceneDataSvg({ bg: 'sky', items: [[item[0], 0, 0, 1, item[4] || {}]] });
    const g = host.querySelector('[data-i="0"]');
    const r = g ? g.getBBox() : { x: -30, y: -60, width: 60, height: 60 };
    const box = { x: r.x, y: r.y, w: r.width, h: r.height };
    host.textContent = '';
    memo.set(key, box);
    return box;
  });
}

export function createVerschillen(shell) {
  const { t, tap } = shell;
  const measure = makeMeasure();
  const solvedCount = () => store.loadRandomSolved(meta.id);
  const starsOf = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (story) => meta.isLocked({ story }, shell.unlock.owned);
  const chosenAge = () => {
    const v = store.loadGameOption(meta.id, 'lastAge', 'a3');
    return AGE_IDS.includes(v) ? v : 'a3';
  };
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  /** The books and stories there are now (Verhalen's flags), and the stories a child has (free, or all when owned). */
  const shelves = () => shelvesShown(isOn);
  const storiesHad = () => shelves().flatMap((sh) => sh.stories).filter((id) => !locked(id));
  const storyName = (id) => t(`verhalen.${id}.title`);

  // { age, story (null: Willekeurig), id (the page), puzzle, found, hints, hinting, misses, done, n, boxes }
  let game = null;
  let winTimer = null;
  const fadeTimers = new Set();

  shell.unlock.onChange(() => {
    if (onScreen('verschillen-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'verschillen-menu') renderMenu();
    if (name === 'verschillen') layout();
  });
  shell.onLangChange(() => {
    if (onScreen('verschillen-menu')) renderMenu();
    if (game) {
      buildButtons();
      render();
    }
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('verschillen')) layout();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#verschillen-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'verschillen-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('verschillen.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('verschillen');
        render();
      });
      box.appendChild(cont);
    }
    const age = chosenAge();
    box.appendChild(menuHead(t('verschillen.pick')));
    const row = document.createElement('div');
    row.className = 'option-row vd-ages';
    const done = solvedCount();
    for (const a of AGE_IDS) {
      const k = done[a] || 0;
      const card = optionCard({
        art: ageArt(a),
        title: t(`verschillen.age.${a}`),
        sub: t(`verschillen.sub.${a}`),
        age: k ? t('verschillen.solved', { n: k }) : '',
        pressed: a === age,
        cls: 'wide vd-age',
      });
      card.dataset.age = a;
      tagAges(RANGE[a], card); // Leeftijden (ages.js): an age outside a parent's ages hides
      card.addEventListener('click', () => {
        tap();
        store.saveGameOption(meta.id, 'lastAge', a);
        renderMenu();
        $(`#verschillen-menu .vd-age[data-age='${a}']`)?.focus();
      });
      row.appendChild(card);
    }
    box.appendChild(row);
    box.appendChild(menuHead(t('verschillen.picHead')));
    const random = optionCard({ art: DICE_SVG, title: t('verschillen.random'), sub: t('verschillen.randomSub'), cls: 'wide vd-random' });
    random.id = 'verschillen-random';
    random.addEventListener('click', () => {
      tap();
      begin(chosenAge(), null, newSeed());
    });
    box.appendChild(random);
    const stars = starsOf();
    for (const sh of shelves()) {
      box.appendChild(menuHead(t(`verhalen.shelf.${sh.id}`), { cls: 'vd-book' }));
      const grid = document.createElement('div');
      grid.className = 'pic-grid vd-pictures';
      for (const id of sh.stories) {
        const isLocked = locked(id);
        const n = stars[`${age}:${id}`] || 0;
        const b = optionCard({ art: coverSvg(storyById(id)), title: storyName(id), locked: isLocked, cls: 'pic vd-pic-card', label: isLocked ? t('verschillen.lockedAria', { name: storyName(id) }) : '' });
        b.dataset.story = id;
        if (!isLocked && n) b.querySelector('.option-text').insertAdjacentHTML('beforeend', starsHtml(n));
        b.addEventListener('click', () => {
          tap();
          if (locked(id)) {
            shell.offerUnlock(t('verschillen.lockedLead'));
            return;
          }
          begin(chosenAge(), id, newSeed());
        });
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  $('#verschillen-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- a puzzle ----------

  /**
   * A puzzle for `age` from the pages of `story` (or of every story the child has): first a few fresh seeds, so every
   * puzzle is new, then the seed bank (a page and a seed known to hold one). Null only when nothing is there at all.
   */
  function findPuzzle(age, story, seed) {
    const ids = (story ? [story] : storiesHad()).flatMap((id) => scenesOf(storyById(id)));
    const rand = rng(seed);
    const order = shuffle(ids, rand);
    for (let k = 0; k < FRESH && order.length; k++) {
      const id = order[k % order.length];
      const s = (seed + k * 7919) >>> 0;
      const p = makePuzzle(sceneData(id), measure, age, s);
      if (p) return { id, seed: s, ...p };
    }
    const banked = shuffle(order.filter((id) => BANK[age]?.[id]), rand);
    for (const id of banked) {
      for (const s of shuffle(BANK[age][id], rand)) {
        const p = makePuzzle(sceneData(id), measure, age, s);
        if (p) return { id, seed: s, ...p };
      }
    }
    return null;
  }

  function begin(age, story, seed) {
    if (!BANDS[age]) return;
    if (story && !storyById(story)) return;
    if (story && locked(story)) {
      shell.offerUnlock(t('verschillen.lockedLead'));
      return;
    }
    clearTimeout(winTimer);
    const p = findPuzzle(age, story, seed >>> 0) || (story ? findPuzzle(age, null, seed >>> 0) : null);
    if (!p) return;
    game = { age, story, id: p.id, puzzle: p, found: new Set(), hints: 0, hinting: -1, misses: 0, done: false, n: (solvedCount()[age] || 0) + 1 };
    shell.show('verschillen');
    buildPictures();
    buildButtons();
    render();
    layout();
    say('');
    const how = age === 'a3' ? 'a3' : 'older';
    if (!seenHow()[how]) {
      shell.showOverlay({
        art: howSvg(),
        title: t('verschillen.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: how === 'a3' ? t('verschillen.how.a3') : t('verschillen.how.older', { n: BANDS[age].count }),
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
    shell.hideOverlay();
    shell.show('verschillen-menu');
  }
  $('#verschillen-back').addEventListener('click', () => {
    tap();
    leave();
  });
  $('#verschillen-new').addEventListener('click', () => {
    tap();
    if (game) begin(game.age, game.story, newSeed());
  });
  $('#verschillen-new').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${AGAIN}</svg>`;
  $('#vd-hint').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${BULB}</svg>`;
  $('#vd-hint').addEventListener('click', () => {
    tap();
    hint();
  });

  // ---------- drawing ----------

  const pics = () => [
    ['a', $('#vd-pic-a')],
    ['b', $('#vd-pic-b')],
  ];
  const overlayOf = (pic) => pic.querySelector('svg.vd-over');
  const svgEl = (name, attrs) => {
    const el = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
  };
  const ellipseFor = (b, grow) => ({ cx: b.x + b.w / 2, cy: b.y + b.h / 2, rx: b.w / 2 + grow, ry: b.h / 2 + grow });

  function buildPictures() {
    for (const [side, pic] of pics()) {
      pic.querySelector('.vd-art').innerHTML = sceneDataSvg(game.puzzle[side]);
      const over = overlayOf(pic);
      over.textContent = '';
    }
    for (const i of game.found) ring(i);
  }

  /** The keyboard and screen-reader buttons of both pictures (rules.js buttonsOf), positioned over the things. */
  function buildButtons() {
    for (const [side, pic] of pics()) {
      const layer = pic.querySelector('.vd-things');
      layer.textContent = '';
      for (const it of buttonsOf(game.puzzle, side, measure)) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'vd-thing';
        b.dataset.diff = String(it.diff);
        b.dataset.name = it.name;
        // at least MIN_BUTTON units each way round its middle (a target of 24 px or more for axe, also at 320 px), on the page
        const w = Math.min(PAGE_W, Math.max(MIN_BUTTON, it.box.w));
        const h = Math.min(PAGE_H, Math.max(MIN_BUTTON, it.box.h));
        const x = Math.max(0, Math.min(PAGE_W - w, it.box.x + it.box.w / 2 - w / 2));
        const y = Math.max(0, Math.min(PAGE_H - h, it.box.y + it.box.h / 2 - h / 2));
        b.style.left = `${(x / PAGE_W) * 100}%`;
        b.style.top = `${(y / PAGE_H) * 100}%`;
        b.style.width = `${(w / PAGE_W) * 100}%`;
        b.style.height = `${(h / PAGE_H) * 100}%`;
        b.vdItem = it;
        b.addEventListener('click', () => press(b, pic));
        layer.appendChild(b);
      }
    }
    labelButtons();
  }

  function labelButtons() {
    for (const [, pic] of pics()) {
      for (const b of pic.querySelectorAll('.vd-thing')) {
        const it = b.vdItem;
        const parts = [t(`verschillen.aria.thing.${it.name}`)];
        if (it.state) parts.push(t(`verschillen.aria.state.${it.state}`));
        if (it.change) parts.push(t(`verschillen.aria.change.${it.change}`));
        parts.push(t(`verschillen.aria.where.${it.col}`));
        if (it.diff >= 0 && game.found.has(it.diff)) parts.push(t('verschillen.aria.found'));
        b.setAttribute('aria-label', parts.join(', '));
      }
    }
  }

  function render() {
    if (!game) return;
    const n = game.puzzle.diffs.length;
    const screen = $('#screen-verschillen');
    screen.dataset.age = game.age;
    screen.classList.toggle('vd-done', game.done);
    $('#vd-sub').textContent = t(`verschillen.age.${game.age}`);
    $('#vd-title').textContent = game.story ? storyName(game.story) : t('verschillen.random');
    $('#vd-board').setAttribute('aria-label', t('verschillen.aria.board'));
    $('#vd-pic-a').setAttribute('aria-label', t('verschillen.aria.pic.a'));
    $('#vd-pic-b').setAttribute('aria-label', t('verschillen.aria.pic.b'));
    const hintBtn = $('#vd-hint');
    hintBtn.setAttribute('aria-label', t('verschillen.aria.hint'));
    hintBtn.disabled = game.done;
    hintBtn.classList.toggle('offer', !game.done && game.misses >= MISS_OFFER && game.hinting < 0);
    $('#verschillen-new').setAttribute('aria-label', t('verschillen.aria.new'));
    $('#verschillen-back').setAttribute('aria-label', t('verschillen.aria.menu'));
    // the dots: one per difference, filled and ticked when found (a shape, never a colour only)
    const dots = $('#vd-dots');
    dots.textContent = '';
    for (let i = 0; i < n; i++) {
      const s = svgEl('svg', { viewBox: '0 0 34 34', class: i < game.found.size ? 'vd-dot on' : 'vd-dot' });
      s.appendChild(svgEl('circle', { cx: 17, cy: 17, r: 14, class: 'vd-dot-ring' }));
      if (i < game.found.size) s.appendChild(svgEl('path', { d: 'M10 17.5l5 5 9-10', class: 'vd-dot-tick' }));
      dots.appendChild(s);
    }
    let line;
    if (game.done) line = t('verschillen.leadWon');
    else if (game.hinting >= 0) line = t('verschillen.leadHint');
    else if (game.misses >= MISS_OFFER) line = t('verschillen.leadOffer');
    else if (game.found.size) line = t('verschillen.leadLeft', { found: game.found.size, n });
    else line = t('verschillen.lead', { n });
    const status = $('#vd-status');
    if (status.textContent !== line) status.textContent = line;
    labelButtons();
  }

  /** What a screen reader hears after a tap (the visible line stays calm). */
  function say(text) {
    $('#vd-say').textContent = text;
  }

  /** The two pictures as big as fit: stacked when that makes them bigger (an upright phone), else side by side. */
  function layout() {
    if (!game) return;
    const box = $('#vd-boardbox');
    const W = box.clientWidth - 8;
    const H = box.clientHeight - 8;
    if (W <= 0 || H <= 0) return;
    const stacked = Math.min(W, ((H - GAP) / 2) * (4 / 3));
    const side = Math.min((W - GAP) / 2, H * (4 / 3));
    const across = side > stacked;
    const w = Math.max(120, Math.floor(across ? side : stacked));
    const board = $('#vd-board');
    board.classList.toggle('across', across);
    board.style.setProperty('--vd-w', `${w}px`);
  }

  // ---------- rings ----------

  function ring(i) {
    const d = game.puzzle.diffs[i];
    const small = game.age !== 'a3';
    for (const [, pic] of pics()) {
      const over = overlayOf(pic);
      over.querySelectorAll(`[data-glow="${i}"]`).forEach((g) => g.remove());
      for (const b of d.boxes) {
        const e = ellipseFor(b, small ? 9 : 14);
        over.appendChild(svgEl('ellipse', { ...e, class: 'vd-ring-halo' }));
        over.appendChild(svgEl('ellipse', { ...e, class: 'vd-ring' }));
        const tx = Math.min(PAGE_W - 12, e.cx + e.rx * 0.72);
        const ty = Math.max(12, e.cy - e.ry * 0.72);
        over.appendChild(svgEl('circle', { cx: tx, cy: ty, r: 11, class: 'vd-tick' }));
        over.appendChild(svgEl('path', { d: `M${tx - 5} ${ty}l3.5 3.5 6.5 -7`, class: 'vd-tick-mark' }));
      }
    }
  }

  function missRing(pic, x, y) {
    const c = svgEl('circle', { cx: x, cy: y, r: 16, class: 'vd-miss' });
    overlayOf(pic).appendChild(c);
    const timer = setTimeout(() => {
      c.remove();
      fadeTimers.delete(timer);
    }, 2600);
    fadeTimers.add(timer);
  }

  // ---------- what a tap does ----------

  const playing = () => game && !game.done && onScreen('verschillen') && !overlayUp();

  function find(i) {
    game.found.add(i);
    game.misses = 0;
    if (game.hinting === i) game.hinting = -1;
    ring(i);
    sfx.plink(0.7);
    const left = game.puzzle.diffs.length - game.found.size;
    if (left === 0) finish();
    else {
      say(t('verschillen.aria.foundLeft', { left }));
      render();
    }
  }

  function miss(pic, x, y) {
    missRing(pic, x, y);
    game.misses++;
    say(t('verschillen.aria.same'));
    render();
  }

  /** A tap at (x, y) of a picture, in page units. */
  function tapAt(pic, x, y) {
    if (!playing()) return;
    const i = hitAt(game.puzzle, x, y, game.found);
    if (i < 0) miss(pic, x, y);
    else find(i);
  }

  /** A press on a thing's button (keyboard, screen reader): that thing's difference, never a neighbour's. */
  function press(b, pic) {
    if (!playing()) return;
    const it = b.vdItem;
    if (it.diff >= 0 && !game.found.has(it.diff)) find(it.diff);
    else if (it.diff >= 0) say(t('verschillen.aria.found'));
    else miss(pic, it.box.x + it.box.w / 2, it.box.y + it.box.h / 2);
  }

  for (const [, pic] of pics()) {
    let down = null;
    pic.addEventListener('pointerdown', (e) => {
      down = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    pic.addEventListener('pointerup', (e) => {
      if (!down || down.id !== e.pointerId) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 14) return; // a scroll or a drag, not a tap
      const r = pic.getBoundingClientRect();
      tapAt(pic, ((e.clientX - r.left) / r.width) * PAGE_W, ((e.clientY - r.top) / r.height) * PAGE_H);
    });
    pic.addEventListener('pointercancel', () => {
      down = null;
    });
    pic.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function hint() {
    if (!game || game.done) return;
    const left = game.puzzle.diffs.map((d, i) => i).filter((i) => !game.found.has(i));
    if (!left.length) return;
    if (game.hinting < 0 || game.found.has(game.hinting)) {
      game.hinting = left[0];
      game.hints++;
    }
    game.misses = 0;
    const i = game.hinting;
    const d = game.puzzle.diffs[i];
    for (const [, pic] of pics()) {
      const over = overlayOf(pic);
      over.querySelectorAll(`[data-glow="${i}"]`).forEach((g) => g.remove());
      over.insertBefore(svgEl('ellipse', { ...ellipseFor(d.boxes[0], 36), class: 'vd-glow', 'data-glow': i }), over.firstChild);
    }
    say(t('verschillen.leadHint'));
    render();
  }

  // ---------- the end ----------

  function finish() {
    game.done = true;
    game.hinting = -1;
    render();
    const story = game.story || game.id.split('.')[0];
    const stars = starsFor(game.age, game.hints);
    store.recordStars(meta.id, `${game.age}:${story}`, stars);
    const k = store.recordRandomSolved(meta.id, game.age);
    const { age } = game;
    const from = game.story;
    const n = game.puzzle.diffs.length;
    say(t('verschillen.leadWon'));
    sfx.chime();
    clearTimeout(winTimer);
    winTimer = setTimeout(() => {
      if (!game || !game.done || !onScreen('verschillen')) return;
      shell.showOverlay({
        art: [0, 1, 2].map((j) => `<svg class="star ${j < stars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
        title: t(`verschillen.win${stars}`),
        text: t('verschillen.winText', { n, k }),
        buttons: [
          [t('verschillen.again'), 'big primary', () => (shell.hideOverlay(), begin(age, from, newSeed()))],
          [t('verschillen.toMenu'), 'big secondary', () => shell.show('verschillen-menu')],
        ],
      });
    }, 900);
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('verschillen-menu');
    },
    leave,
    testHook() {
      const centre = (side, b) => {
        const r = $(side === 'a' ? '#vd-pic-a' : '#vd-pic-b').getBoundingClientRect();
        return [r.left + ((b.x + b.w / 2) / PAGE_W) * r.width, r.top + ((b.y + b.h / 2) / PAGE_H) * r.height];
      };
      return {
        state: () =>
          game && {
            age: game.age,
            story: game.story,
            id: game.id,
            seed: game.puzzle.seed,
            count: game.puzzle.diffs.length,
            kinds: game.puzzle.diffs.map((d) => d.kind),
            found: [...game.found],
            hints: game.hints,
            hinting: game.hinting,
            misses: game.misses,
            done: game.done,
            n: game.n,
            across: $('#vd-board').classList.contains('across'),
            width: $('#vd-pic-a').getBoundingClientRect().width,
          },
        start: (age, story, seed) => {
          if (story && locked(story)) return false;
          begin(age, story || null, seed >>> 0);
          return true;
        },
        /** Where to tap to find difference i (the middle of its first box), in picture `side`. */
        at: (i, side = 'a') => centre(side, game.puzzle.diffs[i].boxes[0]),
        /** The tap areas of every difference not found yet, as client boxes in picture `side`. */
        hits: (side = 'a') => {
          const r = $(side === 'a' ? '#vd-pic-a' : '#vd-pic-b').getBoundingClientRect();
          const k = r.width / PAGE_W;
          return game.puzzle.diffs.flatMap((d) => d.hits.map((h) => ({ x: r.left + h.x * k, y: r.top + h.y * k, w: h.w * k, h: h.h * k })));
        },
        /** A point of picture `side` in no tap area (for a tap on nothing). */
        nothing: (side = 'a') => {
          for (let y = 20; y < PAGE_H; y += 20) {
            for (let x = 20; x < PAGE_W; x += 20) {
              if (hitAt(game.puzzle, x, y) < 0) return centre(side, { x, y, w: 0, h: 0 });
            }
          }
          return null;
        },
        /** The differences (kind, thing, boxes in page units), for the grayscale check. */
        diffs: () => game.puzzle.diffs.map((d) => ({ kind: d.kind, thing: d.thing, boxes: d.boxes })),
        solved: () => solvedCount(),
      };
    },
  };
}
