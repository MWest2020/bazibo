// Limonade (Lemonade Pour; Mark, 1 Dec 2026: "Pouring glasses"): a colour-sort pouring puzzle with
// lemonade glasses of our own. Tap a glass (it lifts), then another: the lemonade on top pours in
// when the same kind is on top there or the glass is empty. Done when every glass holds one kind;
// a finished glass gets a straw and a lemon slice. "Terug" takes back the last pour, always, as far
// as the start. Never wrong, no clock, no voice: a pour that cannot happen just does not, with a
// short line why. Stars by the number of pours against the level's par (never time).
//
// Animals sit at a table above the glasses (Mark, 2 Dec 2026: "een diertje of diertjes aan een tafel
// die de limonade opdrinken"), one for every kind in the level, each with its favourite. When a pour
// fills a glass with one kind, a copy of that glass flies to the animal that loves it, the glass fills
// up again, and the animal drinks it (eyes shut, a straw), then says mmm with a heart. A pour that
// cannot happen makes them all curious (never sad); a level done, they all cheer. Only a picture: the
// glasses, the undo, the win check and the solver never see the table (table.js), and with reduced
// motion only the faces and poses change.
//
// Every level is made from the seed levels.js gives its id and proven solvable (rules.js); the levels
// get harder from 1 to 12 and each has its own kinds of lemonade. The drawings are in art.js.
//
// Saved (games.schenken): stars per level (only ever raised), the how-to card seen and the last tier.
import { meta } from './meta.js';
import { TIERS, TIER_IDS, LEVELS_PER_TIER, levelFor, randomLevel, tapGlass, pour, isSolved, glassDone, starsFor, stepsBack } from './rules.js';
import { FLAVOURS, glassSvg, howSvg, seatSvg, CUP_BOX } from './art.js';
import { seatsFor, seatView, finishedBy, seatRows, FLY_MS, DRINK_MS, YUM_MS, CURIOUS_MS } from './table.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell } from '../../js/menu.js';
import { uiScale } from '../../js/groot.js';
import { tagAges, levelShown } from '../../js/ages.js';
import { newSeed, randomCard } from '../../js/random.js';
import { isOn, markTest } from '../../js/release.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const UNDO = '<path d="M9 7H4V2M4.5 7A8.5 8.5 0 1 1 3.8 15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
const RESTART = '<path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
// Willekeurig per age (the design round of 22 Dec 2026, docs/plans/designs-2026-12.md: "Willekeurige puzzels, ook voor de
// jongste"): a Willekeurig card at the end of every age's levels, as open as those levels (3-5 free), each press a new
// level of that age (rules.js randomLevel: 3-5 never harder than its menu). Off: no cards, as before.
const WILLEKEURIG = 'schenken-willekeurig';
const LINE_MS = 1800;
const MAX_UNDO_HINT = 5; // past this many undos the line points to starting again
const MIN_GLASS = 44; // px: every glass is a big enough target
const PARTY_MS = FLY_MS + DRINK_MS + YUM_MS / 2; // the last animal has said mmm: everyone cheers
const WIN_CARD_MS = PARTY_MS + 700; // and the win card comes after a moment of party
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function createSchenken(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (tier) => meta.isLocked({ tier }, shell.unlock.owned);
  const perAge = () => isOn(WILLEKEURIG);
  const randomDone = () => store.loadRandomSolved(meta.id);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');

  // { id, level, glasses, history: [glasses], sel, pours, done, seats, drinks: {kind: phase}, curious,
  //   party, drank: {kind: times} }
  let game = null;
  const tableTimers = new Map(); // a kind (or 'curious', 'party') -> its timers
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
      const line = box.appendChild(menuLine(what));
      const grid = document.createElement('div');
      grid.className = 'level-grid sk-grid';
      grid.dataset.tier = tier;
      tagAges(TIERS[tier].age, line, grid); // Leeftijden (ages.js): a level outside a parent's ages hides
      grid.dataset.foldHead = what;
      for (let n = 1; n <= LEVELS_PER_TIER; n++) {
        const id = `${tier}-${n}`;
        const isLocked = locked(tier);
        const s = isLocked ? 0 : got[id] || 0;
        const next = !isLocked && !s && !nextFound && levelShown(TIERS[tier].age);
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
      if (perAge()) {
        // Willekeurig for this age: a new level every press, at the end of its age's levels
        const card = randomCard({
          t,
          tap,
          title: `${t('random.play')} · ${TIERS[tier].age}`,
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
    begin(id, level);
  }

  /** A random level of an age (per age): as open as that age's levels. */
  function playRandom(tier, seed = null) {
    if (!TIER_IDS.includes(tier) || !perAge()) return;
    if (locked(tier)) {
      offer();
      return;
    }
    begin(null, randomLevel(tier, seed ?? newSeed()));
  }

  /** A level on the board: `id` its menu id, or null for a random one. */
  function begin(id, level) {
    plays++;
    if (store.loadGameOption(meta.id, 'lastTier', 't1') !== level.tier) store.saveGameOption(meta.id, 'lastTier', level.tier);
    tableStill();
    game = { id, level, glasses: level.glasses.map((g) => g.slice()), history: [], sel: null, pours: 0, done: false, seats: seatsFor(level), drinks: {}, curious: false, party: false, drank: {}, back: 0 };
    setLine(null);
    shell.show('schenken');
    build();
    render();
    layout();
    if (!seenHow().how) {
      shell.showOverlay({
        art: `<span class="sk-ov">${howSvg()}</span>`,
        title: t('schenken.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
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
    tableStill(); // a finished level's win card waits no more: it is shown at the end of finish() or not at all
    if (game) {
      game.sel = null;
      if (!game.done) render();
    }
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
    tableStill();
    game.glasses = game.history.pop();
    game.sel = null;
    setLine(null);
    settle();
    render();
  }

  /** Back to the start (the pours made still count for the stars, like every undo). */
  function restart() {
    if (!game || game.done || !game.history.length) return;
    tableStill();
    game.glasses = game.history[0];
    game.history = [];
    game.sel = null;
    setLine(null);
    settle();
    render();
  }

  /**
   * Can the glasses as they are still be finished (Mark, 3 Dec 2026: "games moeten altijd
   * uitspeelbaar zijn")? A pour can be allowed and still leave no way to the end; then the line says
   * how many times to tap undo, and the undo button glows, until it can again. rules.js's stepsBack,
   * the same solver that proves every level.
   */
  function settle() {
    const n = game.done ? 0 : stepsBack(game.history, game.glasses, game.level.cap);
    game.back = n || 0;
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
    const table = $('#sk-table');
    table.textContent = '';
    for (const c of game.seats) {
      const seat = document.createElement('div');
      seat.className = 'sk-seat';
      seat.dataset.colour = String(c);
      table.appendChild(seat);
    }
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
    $('#sk-title').textContent = game.id ? t('schenken.title', { n: game.level.n }) : t('random.title');
    [...$('#sk-glasses').children].forEach((b, i) => {
      const g = game.glasses[i];
      const done = g.length > 0 && glassDone(g, cap);
      const key = `${g.join(',')}|${done}`;
      if (b.dataset.key !== key) {
        b.innerHTML = glassSvg(g, cap, { done }); // only when it changed: a glass filling up again keeps going
        b.dataset.key = key;
      }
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
    // more than MAX_UNDO_HINT undos: start again is kinder than counting taps
    const lost = !game.done && game.back ? (game.back > MAX_UNDO_HINT ? 'schenken.lostRestart' : game.back === 1 ? 'schenken.lost1' : 'schenken.lost') : null;
    $('#sk-undo').classList.toggle('sk-help', !!lost && lost !== 'schenken.lostRestart');
    $('#sk-restart').classList.toggle('sk-help', lost === 'schenken.lostRestart');
    $('#sk-status').textContent = line ? t(line) : lost ? t(lost, { n: game.back }) : game.sel !== null ? t('schenken.picked') : t('schenken.lead');
    $('#sk-status').classList.toggle('why', !!line && line.startsWith('schenken.why'));
    renderTable();
  }

  // ---------- the animals at the table (decoration: aria-hidden, the line says everything) ----------

  const view = () => seatView(game.seats, game.glasses, game.level.cap, { drinks: game.drinks, curious: game.curious, party: game.party });

  function renderTable() {
    if (!game) return;
    const seats = [...$('#sk-table').children];
    view().forEach((v, k) => {
      const el = seats[k];
      if (!el) return;
      const key = `${v.colour}-${v.mood}-${v.cup}`;
      if (el.dataset.key !== key) {
        el.innerHTML = seatSvg(v.colour, v.animal, v.mood, v.cup);
        el.dataset.key = key;
      }
      el.dataset.mood = v.mood;
      el.dataset.cup = v.cup;
      el.dataset.drinks = String(game.drank[v.colour] || 0); // kept: how often it drank in this level
    });
  }

  /** A timer of the table, dropped by tableStill() and when the level changes. */
  function later(slot, ms, fn) {
    const g = game;
    const id = setTimeout(() => {
      if (game === g) fn();
    }, ms);
    if (!tableTimers.has(slot)) tableTimers.set(slot, []);
    tableTimers.get(slot).push(id);
  }
  function dropTimers(slot) {
    for (const id of tableTimers.get(slot) || []) clearTimeout(id);
    tableTimers.delete(slot);
  }

  /** Stop every drink and look on the table (undo, back to the start, a new level, leaving). */
  function tableStill() {
    for (const slot of [...tableTimers.keys()]) dropTimers(slot);
    document.querySelectorAll('.sk-fly').forEach((el) => el.remove());
    document.querySelectorAll('#sk-glasses .sk-glass.refill').forEach((el) => el.classList.remove('refill'));
    if (game) {
      game.drinks = {};
      game.curious = false;
    }
  }

  /** The animal that loves kind c drinks the glass i just filled: the glass flies over, then a sip, then mmm. */
  function drink(c, i) {
    dropTimers(c);
    game.drank[c] = (game.drank[c] || 0) + 1;
    game.drinks[c] = 'fly';
    renderTable();
    fly(i, c);
    later(c, FLY_MS, () => {
      game.drinks[c] = 'drink';
      renderTable();
    });
    later(c, FLY_MS + DRINK_MS, () => {
      game.drinks[c] = 'yum';
      sfx.plink(1.5);
      renderTable();
    });
    later(c, FLY_MS + DRINK_MS + YUM_MS, () => {
      delete game.drinks[c];
      renderTable();
    });
  }

  /** A copy of glass i flies into the glass on the table in front of the animal; glass i fills up again. */
  function fly(i, c) {
    if (reducedMotion()) return;
    const from = $(`#sk-glasses .sk-glass[data-i="${i}"]`);
    const seat = $(`#sk-table .sk-seat[data-colour="${c}"]`);
    if (!from || !seat || typeof from.animate !== 'function') return;
    const a = from.getBoundingClientRect();
    const s = seat.getBoundingClientRect();
    if (!a.width || !s.width) return;
    const k = s.width / 60;
    const to = { x: s.left + CUP_BOX.x * k, y: s.top + CUP_BOX.y * k, w: CUP_BOX.w * k, h: CUP_BOX.h * k };
    const sc = to.h / (a.height * 0.76); // the glass itself is about 3/4 of its button
    const dx = to.x + to.w / 2 - (a.left + (a.width * sc) / 2);
    const dy = to.y + to.h / 2 - (a.top + (a.height * sc) / 2);
    const ghost = document.createElement('div');
    ghost.className = 'sk-fly';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.innerHTML = glassSvg(game.glasses[i], game.level.cap, { done: true });
    Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
    document.body.appendChild(ghost);
    const anim = ghost.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 30}px) scale(${(1 + sc) / 2})`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(${sc})`, opacity: 0.9 },
      ],
      { duration: FLY_MS, easing: 'ease-in-out', fill: 'forwards' },
    );
    anim.onfinish = () => ghost.remove();
    anim.oncancel = () => ghost.remove();
    from.classList.remove('refill');
    void from.offsetWidth;
    from.classList.add('refill');
  }

  /** A pour that could not happen: every animal looks curious for a moment (never sad). */
  function wonder() {
    dropTimers('curious');
    game.curious = true;
    // start the curious look again (not on an animal that is drinking: its glass would fill up again)
    const seats = [...$('#sk-table').children];
    view().forEach((v, k) => {
      if (v.mood === 'curious' && seats[k]) delete seats[k].dataset.key;
    });
    renderTable();
    later('curious', CURIOUS_MS, () => {
      game.curious = false;
      renderTable();
    });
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
    layoutTable();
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
      const gw = Math.min(byW, byH, 96 * uiScale());
      if (gw > best.gw + 0.5) best = { rows, gw };
    }
    const gw = Math.max(MIN_GLASS, Math.floor(best.gw));
    box.style.setProperty('--sk-w', `${gw}px`);
    box.style.setProperty('--sk-cols', String(Math.ceil(n / best.rows)));
    box.dataset.rows = String(best.rows);
  }

  /** The animals: one row over the glasses; in the side column of a short sideways phone, up to 4 a row. */
  function layoutTable() {
    const table = $('#sk-table');
    const side = $('#sk-stage .sk-side');
    const n = game.seats.length;
    const sideways = !!globalThis.matchMedia?.('(orientation: landscape) and (max-height: 520px)').matches;
    const { cols } = seatRows(n, sideways ? 4 : 8);
    const w = side.clientWidth || 300;
    const most = sideways ? 56 : (globalThis.innerHeight || 0) >= 740 ? 84 : 64; // bigger where there is room
    const k = uiScale(); // larger on a classroom display (js/groot.js)
    const seat = Math.max(28 * k, Math.min(most * k, Math.floor(w / Math.max(1, cols))));
    table.style.setProperty('--sk-seat', `${seat}px`);
    table.style.setProperty('--sk-cols', String(Math.max(1, cols)));
  }

  // ---------- a tap ----------

  function tapOn(i) {
    if (game?.done && game.showWin) game.showWin();
    if (!game || game.done) return;
    sfx.unlock();
    const { cap } = game.level;
    const r = tapGlass(game.glasses, cap, game.sel, i);
    if (r.pour) {
      const [a, b] = r.pour;
      const res = pour(game.glasses, a, b, cap);
      const before = game.glasses;
      game.history.push(game.glasses);
      game.glasses = res.glasses;
      game.pours++;
      game.sel = null;
      settle();
      sfx.plink(0.6 + 0.1 * Math.min(4, res.moved));
      const from = $(`#sk-glasses .sk-glass[data-i="${a}"]`);
      from?.classList.remove('tilt');
      void from?.offsetWidth;
      from?.classList.add('tilt');
      setLine(null);
      render();
      const kind = finishedBy(before, game.glasses, cap);
      if (kind !== null) drink(kind, b);
      if (isSolved(game.glasses, cap)) finish();
      return;
    }
    if (r.why) {
      sfx.boop();
      wonder();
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
    if (game.id) store.recordStars(meta.id, game.id, n);
    else store.recordRandomSolved(meta.id, game.level.tier);
    render();
    sfx.chime();
    const g = game;
    const buttons = [];
    let text = t('schenken.winText', { n: g.pours });
    if (!g.id) {
      // a random level: another of the same age, or the levels
      text = `${text} ${t('random.done', { n: randomDone()[g.level.tier] || 1 })}`;
      buttons.push([t('random.new'), 'big primary', () => (shell.hideOverlay(), playRandom(g.level.tier))]);
    } else {
      const next = nextLevelId(g.id);
      if (next && !locked(next.split('-')[0])) buttons.push([t('schenken.next'), 'big primary', () => (shell.hideOverlay(), startLevel(next))]);
      else if (next) {
        text = `${text} ${t('schenken.lastFree')}`;
        buttons.push([t('schenken.more'), 'big primary', () => (shell.show('schenken-menu'), offer())]);
      }
      buttons.push([t('schenken.again'), 'big secondary', () => (shell.hideOverlay(), startLevel(g.id))]);
    }
    buttons.push([t('schenken.levels'), 'big secondary', () => shell.show('schenken-menu')]);
    // everyone cheers once the last drink is over, then the win card with the party on it
    later('party', PARTY_MS, () => {
      game.party = true;
      renderTable();
    });
    const party = g.seats.map((c, k) => `<div class="sk-seat" data-mood="party">${seatSvg(c, view()[k].animal, 'party', 'none')}</div>`).join('');
    // a tap on the board while they cheer brings the card at once
    g.showWin = () => {
      g.showWin = null;
      dropTimers('party');
      if (game !== g || !onScreen('schenken')) return;
      if (!g.party) {
        g.party = true;
        renderTable();
      }
      shell.showOverlay({
        art: `<div class="sk-ov-end"><div class="sk-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</div><div class="sk-ov-table">${party}</div></div>`,
        title: t(`schenken.win${n}`),
        text,
        buttons,
      });
      document.querySelector('#ov-art .sk-ov-table')?.style.setProperty('--sk-n', String(g.seats.length)); // no style attribute under the CSP
    };
    later('party', WIN_CARD_MS, () => g.showWin?.());
  }

  function nextLevelId(id) {
    const [tier, n] = id.split('-');
    if (Number(n) < LEVELS_PER_TIER) return `${tier}-${Number(n) + 1}`;
    const k = TIER_IDS.indexOf(tier);
    return k >= 0 && k + 1 < TIER_IDS.length ? `${TIER_IDS[k + 1]}-1` : null;
  }

  $('#sk-glasses').addEventListener('animationend', (e) => e.target.closest?.('.sk-glass')?.classList.remove('tilt', 'nope', 'refill'));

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
            back: game.back,
            done: game.done,
            line,
            table: view().map((v) => ({ ...v, drinks: game.drank[v.colour] || 0 })),
            palette: game.level.palette.slice(),
          },
        start: (id) => startLevel(id),
        random: (tier, seed) => playRandom(tier, seed),
        saved: () => ({ stars: stars(), random: randomDone() }),
        tap: (i) => tapOn(i),
        undo: () => undo(),
        stars: () => stars(),
      };
    },
  };
}
