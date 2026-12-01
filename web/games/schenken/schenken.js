// Limonade (Lemonade Pour; Mark, 1 Dec 2026: "Pouring glasses"): a colour-sort pouring puzzle with
// lemonade glasses of our own. Tap a glass (it lifts), then another: the lemonade on top pours in
// when the same kind is on top there or the glass is empty. Done when every glass holds one kind;
// a finished glass gets a straw and a lemon slice. "Terug" takes back the last pour, always, as far
// as the start. Never wrong, no timers, no voice: a pour that cannot happen just does not, with a
// short line why. Stars by the number of pours against the level's par (never time).
//
// Every level is made from its id's seed and proven solvable (rules.js); the drawings are in art.js.
//
// Saved (games.schenken): stars per level (only ever raised), the how-to card seen and the last tier.
import { meta } from './meta.js';
import { TIERS, TIER_IDS, LEVELS_PER_TIER, levelFor, tapGlass, pour, isSolved, glassDone, starsFor } from './rules.js';
import { FLAVOURS, glassSvg, howSvg } from './art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell } from '../../js/menu.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const UNDO = '<path d="M9 7H4V2M4.5 7A8.5 8.5 0 1 1 3.8 15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
const RESTART = '<path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
const LINE_MS = 1800;
const MIN_GLASS = 44; // px: every glass is a big enough target

export function createSchenken(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (tier) => meta.isLocked({ tier }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');

  // { id, level, glasses, history: [glasses], sel, pours, done }
  let game = null;
  let plays = 0;
  let lineTimer = null;
  let line = null;

  shell.unlock.onChange(() => {
    if (onScreen('schenken-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'schenken-menu') renderMenu();
    if (name === 'schenken') requestAnimationFrame(layout);
  });
  shell.onLangChange(() => {
    if (onScreen('schenken-menu')) renderMenu();
    if (game && onScreen('schenken')) render();
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('schenken')) layout();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#schenken-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'schenken-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('schenken.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    const head = document.createElement('div');
    head.className = 'sk-menu-art';
    head.innerHTML = howSvg();
    box.appendChild(head);
    const got = stars();
    let nextFound = false;
    for (const tier of TIER_IDS) {
      const what = t('schenken.tierLine', { age: TIERS[tier].age, what: t(`schenken.tier.${tier}`) });
      box.appendChild(menuLine(what));
      const grid = document.createElement('div');
      grid.className = 'level-grid sk-grid';
      grid.dataset.tier = tier;
      grid.dataset.foldHead = what;
      for (let n = 1; n <= LEVELS_PER_TIER; n++) {
        const id = `${tier}-${n}`;
        const isLocked = locked(tier);
        const s = isLocked ? 0 : got[id] || 0;
        const next = !isLocked && !s && !nextFound;
        if (next) nextFound = true;
        const b = levelCell({ num: n, stars: s, locked: isLocked, next });
        b.dataset.level = id;
        b.setAttribute('aria-label', isLocked ? t('schenken.levelLocked', { n }) : s ? t('schenken.levelStars', { n, stars: s }) : t('schenken.levelOpen', { n }));
        b.addEventListener('click', () => {
          tap();
          if (locked(tier)) offer();
          else startLevel(id);
        });
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  $('#schenken-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('schenken.lockedLead'));
  }

  // ---------- a level ----------

  function startLevel(id) {
    const level = levelFor(id);
    if (!level) return;
    if (locked(level.tier)) {
      offer();
      return;
    }
    plays++;
    if (store.loadGameOption(meta.id, 'lastTier', 't1') !== level.tier) store.saveGameOption(meta.id, 'lastTier', level.tier);
    game = { id, level, glasses: level.glasses.map((g) => g.slice()), history: [], sel: null, pours: 0, done: false };
    setLine(null);
    shell.show('schenken');
    build();
    render();
    layout();
    if (!seenHow().how) {
      shell.showOverlay({
        art: `<span class="sk-ov">${howSvg()}</span>`,
        title: t('schenken.howTitle'),
        text: t('schenken.how'),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), how: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function resume() {
    if (!game || game.done) return;
    shell.show('schenken');
    build();
    render();
    layout();
  }

  function leave() {
    shell.hideOverlay();
    if (game) game.sel = null;
    shell.show('schenken-menu');
  }
  $('#schenken-back').addEventListener('click', () => {
    tap();
    leave();
  });
  $('#sk-undo').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${UNDO}</svg>`;
  $('#sk-restart').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${RESTART}</svg>`;
  $('#sk-undo').addEventListener('click', () => {
    tap();
    undo();
  });
  $('#sk-restart').addEventListener('click', () => {
    tap();
    restart();
  });

  function undo() {
    if (!game || game.done || !game.history.length) return;
    game.glasses = game.history.pop();
    game.sel = null;
    setLine(null);
    render();
  }

  /** Back to the start (the pours made still count for the stars, like every undo). */
  function restart() {
    if (!game || game.done || !game.history.length) return;
    game.glasses = game.history[0];
    game.history = [];
    game.sel = null;
    setLine(null);
    render();
  }

  // ---------- drawing ----------

  function build() {
    const box = $('#sk-glasses');
    box.textContent = '';
    game.level.glasses.forEach((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sk-glass';
      b.dataset.i = String(i);
      b.addEventListener('click', () => tapOn(i));
      box.appendChild(b);
    });
    box.dataset.n = String(game.level.glasses.length);
  }

  function glassLabel(i) {
    const g = game.glasses[i];
    if (!g.length) return t('schenken.glassEmpty', { n: i + 1 });
    return t('schenken.glassLayers', { n: i + 1, layers: g.map((c) => t(`schenken.flavour.${FLAVOURS[c].id}`)).join(', ') });
  }

  function render() {
    if (!game) return;
    const { cap } = game.level;
    $('#sk-sub').textContent = t('schenken.age', { age: TIERS[game.level.tier].age });
    $('#sk-title').textContent = t('schenken.title', { n: game.level.n });
    [...$('#sk-glasses').children].forEach((b, i) => {
      const g = game.glasses[i];
      const done = g.length > 0 && glassDone(g, cap);
      b.innerHTML = glassSvg(g, cap, { done });
      b.classList.toggle('picked', game.sel === i);
      b.classList.toggle('done', done);
      b.setAttribute('aria-pressed', String(game.sel === i));
      b.setAttribute('aria-label', game.sel === i ? t('schenken.glassPicked', { label: glassLabel(i) }) : glassLabel(i));
    });
    $('#sk-glasses').setAttribute('aria-label', t('schenken.glasses'));
    $('#sk-undo').disabled = !game.history.length || game.done;
    $('#sk-restart').disabled = !game.history.length || game.done;
    $('#sk-undo').setAttribute('aria-label', t('schenken.undo'));
    $('#sk-restart').setAttribute('aria-label', t('schenken.restart'));
    $('#sk-count').textContent = t('schenken.count', { n: game.pours });
    $('#sk-status').textContent = line ? t(line) : game.sel !== null ? t('schenken.picked') : t('schenken.lead');
    $('#sk-status').classList.toggle('why', !!line && line.startsWith('schenken.why'));
  }

  function setLine(key) {
    clearTimeout(lineTimer);
    line = key;
    if (key) {
      lineTimer = setTimeout(() => {
        line = null;
        if (game && onScreen('schenken')) render();
      }, LINE_MS);
    }
  }

  /** The glasses as big as fit: one row up to 6, else two rows (the glass 44 px wide or more). */
  function layout() {
    if (!game) return;
    const box = $('#sk-glasses');
    const area = $('#sk-board');
    const n = game.level.glasses.length;
    const w = area.clientWidth;
    const h = area.clientHeight;
    if (!w || !h) return;
    const gap = 10;
    const lift = 20; // the room a picked glass rises into (.sk-glasses padding-top 18)
    let best = { rows: 1, gw: 0 };
    for (const rows of [1, 2]) {
      const cols = Math.ceil(n / rows);
      const byW = (w - gap * (cols - 1)) / cols;
      const byH = ((h - lift - gap * (rows - 1)) / rows) * (60 / 150);
      const gw = Math.min(byW, byH, 96);
      if (gw > best.gw + 0.5) best = { rows, gw };
    }
    const gw = Math.max(MIN_GLASS, Math.floor(best.gw));
    box.style.setProperty('--sk-w', `${gw}px`);
    box.style.setProperty('--sk-cols', String(Math.ceil(n / best.rows)));
    box.dataset.rows = String(best.rows);
  }

  // ---------- a tap ----------

  function tapOn(i) {
    if (!game || game.done) return;
    sfx.unlock();
    const { cap } = game.level;
    const r = tapGlass(game.glasses, cap, game.sel, i);
    if (r.pour) {
      const [a, b] = r.pour;
      const res = pour(game.glasses, a, b, cap);
      game.history.push(game.glasses);
      game.glasses = res.glasses;
      game.pours++;
      game.sel = null;
      sfx.plink(0.6 + 0.1 * Math.min(4, res.moved));
      const from = $(`#sk-glasses .sk-glass[data-i="${a}"]`);
      from?.classList.remove('tilt');
      void from?.offsetWidth;
      from?.classList.add('tilt');
      setLine(null);
      render();
      if (isSolved(game.glasses, cap)) finish();
      return;
    }
    if (r.why) {
      sfx.boop();
      setLine(`schenken.why.${r.why}`);
      const el = $(`#sk-glasses .sk-glass[data-i="${i}"]`);
      el?.classList.remove('nope');
      void el?.offsetWidth;
      el?.classList.add('nope'); // shown, not only told: that glass shakes its head
    } else tap();
    game.sel = r.sel;
    render();
  }

  function finish() {
    game.done = true;
    const n = starsFor(game.pours, game.level.par);
    store.recordStars(meta.id, game.id, n);
    render();
    sfx.chime();
    const g = game;
    const buttons = [];
    let text = t('schenken.winText', { n: g.pours });
    const next = nextLevelId(g.id);
    if (next && !locked(next.split('-')[0])) buttons.push([t('schenken.next'), 'big primary', () => (shell.hideOverlay(), startLevel(next))]);
    else if (next) {
      text = `${text} ${t('schenken.lastFree')}`;
      buttons.push([t('schenken.more'), 'big primary', () => (shell.show('schenken-menu'), offer())]);
    }
    buttons.push([t('schenken.again'), 'big secondary', () => (shell.hideOverlay(), startLevel(g.id))]);
    buttons.push([t('schenken.levels'), 'big secondary', () => shell.show('schenken-menu')]);
    setTimeout(() => {
      if (game !== g || !onScreen('schenken')) return;
      shell.showOverlay({
        art: [0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
        title: t(`schenken.win${n}`),
        text,
        buttons,
      });
    }, 700);
  }

  function nextLevelId(id) {
    const [tier, n] = id.split('-');
    if (Number(n) < LEVELS_PER_TIER) return `${tier}-${Number(n) + 1}`;
    const k = TIER_IDS.indexOf(tier);
    return k >= 0 && k + 1 < TIER_IDS.length ? `${TIER_IDS[k + 1]}-1` : null;
  }

  $('#sk-glasses').addEventListener('animationend', (e) => e.target.closest?.('.sk-glass')?.classList.remove('tilt', 'nope'));

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('schenken-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            id: game.id,
            tier: game.level.tier,
            cap: game.level.cap,
            par: game.level.par,
            glasses: game.glasses.map((g) => g.slice()),
            start: game.level.glasses.map((g) => g.slice()),
            sel: game.sel,
            pours: game.pours,
            undos: game.history.length,
            done: game.done,
            line,
          },
        start: (id) => startLevel(id),
        tap: (i) => tapOn(i),
        undo: () => undo(),
        stars: () => stars(),
      };
    },
  };
}
