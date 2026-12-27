// Trekkerroute (Tractor Route; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes.", "Bouw alle spellen,
// achter preview per spel."; release flag 'trekker'). A field seen from above: the tractor, three stops in order (the
// cow for milk, the dairy where it becomes cheese or ice cream, the child it is brought to; Mark's feedback of the same
// day: "Boer rijdt langs koe om te melken naar de fabriek/schuur om kaas te maken? Of ijs? En dan naar blij kindje?"),
// gates and things in the way (a stone, a pond, a tree). The child lays the tractor's route square by square, by a finger
// over the squares or a tap on the next one (or the arrow keys): the stops in their order (one not yet its turn is
// closed, and the line says which comes first), through every gate, never through a thing or over its own route, to the
// child. The cart behind the tractor shows what it carries. A tap on the route goes back to there; Stap terug and
// Opnieuw too. The bulb rings the next square of a way that works (or makes Stap terug glow when the route must go back
// first); when the route can no longer be finished Stap terug glows by itself (AGENTS.md: never a dead end). Stars count hints only, never time.
//
// The fields and a move are pure (rules.js, every field from `generate`, proved solvable in the tests), the drawings in
// art.js. Saved (games.trekker): stars per field (only ever raised), the how-to card seen and the last tier.
import { meta } from './meta.js';
import { TIERS, TIER_IDS, ROUNDS_PER_TIER, STOPS, fixedField, move, done, starsFor, neighbours, dragStep, cellsOnMove, viaCorner, stopsDone, load, childOf, ahead } from './rules.js';
import { fieldSvg, howSvg, storySvg, ICON } from './art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell } from '../../js/menu.js';
import { tagAges } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';

export function createTrekker(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (tier) => meta.isLocked({ tier }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');

  // { tier, id, field, path, hints, glow, stuck, left, line, done }
  let game = null;
  let press = null; // a finger on the field: { id, last }

  shell.unlock.onChange(() => {
    if (onScreen('trekker-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'trekker-menu') renderMenu();
    if (name !== 'trekker') endPress();
  });
  shell.onLangChange(() => {
    if (onScreen('trekker-menu')) renderMenu();
    if (game && onScreen('trekker')) render();
  });

  // ---------- menu ----------

  const tierLine = (tier) => (TIERS[tier].gates ? t('trekker.tierLine', { age: TIERS[tier].age, n: TIERS[tier].size, gates: TIERS[tier].gates }) : t('trekker.tierLine0', { age: TIERS[tier].age, n: TIERS[tier].size }));

  function renderMenu() {
    const box = $('#trekker-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'trekker-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('trekker.continue');
      cont.addEventListener('click', () => {
        tap();
        shell.show('trekker');
        build();
      });
      box.appendChild(cont);
    }
    const head = document.createElement('div');
    head.className = 'tw-menu-art';
    head.innerHTML = howSvg();
    box.appendChild(head);
    const got = stars();
    for (const tier of TIER_IDS) {
      const line = box.appendChild(menuLine(tierLine(tier)));
      const grid = document.createElement('div');
      tagAges(TIERS[tier].age, line, grid); // Leeftijden (ages.js)
      grid.className = 'level-grid tw-grid';
      grid.dataset.tier = tier;
      grid.dataset.foldHead = tierLine(tier);
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const id = `${tier}-${r}`;
        const isLocked = locked(tier);
        const n = isLocked ? 0 : got[id] || 0;
        const b = levelCell({ num: r, stars: n, locked: isLocked });
        b.dataset.round = id;
        b.setAttribute('aria-label', isLocked ? t('trekker.roundLocked', { n: r }) : n ? t('trekker.roundStars', { n: r, stars: n }) : t('trekker.roundOpen', { n: r }));
        b.addEventListener('click', () => {
          tap();
          if (locked(tier)) offer();
          else start(id);
        });
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  $('#trekker-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('trekker.lockedLead'));
  }

  // ---------- a field ----------

  function start(id) {
    const field = fixedField(id);
    if (!field) return;
    if (locked(field.tier)) {
      offer();
      return;
    }
    if (store.loadGameOption(meta.id, 'lastTier', 's1') !== field.tier) store.saveGameOption(meta.id, 'lastTier', field.tier);
    endPress();
    game = { tier: field.tier, id, field, path: [field.start], ahead: ahead(field, [field.start]), hints: 0, glow: null, stuck: false, left: false, line: null, done: false, freeHint: false };
    shell.show('trekker');
    build();
    if (!seenHow().seen) {
      shell.showOverlay({
        art: `<span class="tw-ov">${howSvg()}</span>`,
        title: t('trekker.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t('trekker.how'),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { seen: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function leave() {
    endPress();
    shell.hideOverlay();
    shell.show('trekker-menu');
  }
  $('#trekker-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  const n = () => game.field.size;
  const rowCol = (c) => [Math.floor(c / n()) + 1, (c % n()) + 1];

  function cellName(c) {
    const f = game.field;
    const [r, k] = rowCol(c);
    let what = t('trekker.cell.grass');
    const made = stopsDone(f, game.path);
    const carry = load(f, game.path);
    if (c === game.path[game.path.length - 1] && !(game.done && c === childOf(f))) what = t(carry && carry !== 'blij' ? `trekker.cell.tractor.${carry}` : 'trekker.cell.tractor');
    else if (c === f.stops[0]) what = t(made > 0 ? 'trekker.cell.koeDone' : 'trekker.cell.koe');
    else if (c === f.stops[1]) what = t(made > 1 ? `trekker.cell.zuivelDone.${f.product}` : `trekker.cell.zuivel.${f.product}`);
    else if (c === childOf(f)) what = t(game.done ? `trekker.cell.kindBlij.${f.product}` : 'trekker.cell.kind');
    else if (f.gates.includes(c)) what = t(game.path.includes(c) ? 'trekker.cell.gateOpen' : 'trekker.cell.gate');
    else if (f.things[c]) what = t(`trekker.cell.${f.things[c]}`);
    else if (game.path.includes(c)) what = t('trekker.cell.route');
    const s = f.stops.indexOf(c);
    if (s > made && c !== game.path[game.path.length - 1]) what = `${what}, ${t('trekker.cell.closed', { n: s + 1 })}`; // a stop not yet its turn says so
    const label = t('trekker.cellAria', { row: r, col: k, what });
    return c === game.glow ? `${label}. ${t('trekker.hint')}` : label; // the hint's square says so
  }

  /** The buttons over the field (one per square): built once per field. */
  function build() {
    const grid = $('#tw-cells');
    grid.textContent = '';
    grid.style.gridTemplateColumns = `repeat(${n()}, 1fr)`;
    for (let c = 0; c < n() * n(); c++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tw-cell';
      b.dataset.cell = String(c);
      b.tabIndex = -1;
      grid.appendChild(b);
    }
    render();
  }

  function render() {
    if (!game) return;
    const f = game.field;
    $('#tw-sub').textContent = t('trekker.age', { age: TIERS[game.tier].age });
    $('#tw-title').textContent = t('trekker.title', { n: Number(game.id.split('-')[1]) });
    $('#tw-art').innerHTML = fieldSvg(f, game.path, { glow: game.glow, left: game.left });
    const end = game.path[game.path.length - 1];
    for (const b of document.querySelectorAll('#tw-cells .tw-cell')) {
      const c = Number(b.dataset.cell);
      b.setAttribute('aria-label', cellName(c));
      b.tabIndex = c === end ? 0 : -1; // one stop in the tab order: the tractor; the arrow keys drive it
      b.setAttribute('aria-current', c === end ? 'true' : 'false');
    }
    const made = stopsDone(f, game.path);
    const story = `${f.product} ${f.kid} ${made}`;
    if ($('#tw-story').dataset.made !== story) {
      $('#tw-story').innerHTML = storySvg(f.product, f.kid, made);
      $('#tw-story').dataset.made = story;
    }
    const say = game.line ? game.line() : ask(); // a closure: said again in a new language
    if ($('#tw-say').textContent !== say) $('#tw-say').textContent = say; // a live region: only a new line is said
    $('#tw-say').classList.toggle('why', !!game.line);
    $('#tw-undo').setAttribute('aria-label', t('trekker.undo'));
    $('#tw-reset').setAttribute('aria-label', t('trekker.reset'));
    $('#tw-hint').setAttribute('aria-label', t('trekker.hint'));
    const none = game.path.length < 2 || game.done;
    for (const id of ['#tw-undo', '#tw-reset']) $(id).setAttribute('aria-disabled', String(none));
    $('#tw-hint').setAttribute('aria-disabled', String(game.done));
    $('#tw-undo').classList.toggle('help', (game.stuck || game.glow === 'back') && !game.done);
    $('#tw-board').setAttribute('aria-label', t('trekker.boardAria', { n: f.size }));
  }

  /** Where to go now: the next stop (and the gates still to pass). */
  function ask() {
    const f = game.field;
    const next = STOPS[stopsDone(f, game.path)];
    if (!next) return t(`trekker.home.${f.product}`);
    let line = next === 'koe' ? t('trekker.go.koe') : t(`trekker.go.${next}.${f.product}`);
    const left = f.gates.filter((g) => !game.path.includes(g)).length;
    if (left) line = `${line} ${t('trekker.gatesLeft', { left })}`;
    return line;
  }
  /** Why a move changed nothing: a thing, too far, a stop that is not its turn yet, the child before every gate. */
  function why(r) {
    if (r === 'order') return stopsDone(game.field, game.path) === 0 ? t('trekker.no.order0') : t(`trekker.no.order1.${game.field.product}`);
    return t(`trekker.no.${r}`);
  }

  // ---------- a move ----------

  function go(c, quiet = false, dragging = false) {
    if (!game || game.done) return;
    const before = game.path;
    const r = dragging ? dragStep(game.field, before, c) : move(game.field, before, c);
    if (r.why === 'drag') return;
    if (r.why === 'same') return;
    if (r.why === 'thing' || r.why === 'far' || r.why === 'gates' || r.why === 'order') {
      if (quiet && r.why === 'far') return; // a finger sliding past: nothing to say
      game.line = () => why(r.why);
      sfx.boop();
      render();
      return;
    }
    if (!quiet) tap();
    sfx.unlock();
    const end = r.path[r.path.length - 1];
    if (r.why === 'ok') game.left = end % n() < before[before.length - 1] % n() ? true : end % n() > before[before.length - 1] % n() ? false : game.left;
    game.path = r.path;
    if (r.why === 'back' && game.glow === 'back') game.freeHint = true; // it went back as the hint said: the next hint is free
    game.glow = null;
    game.line = null;
    sfx.plink(r.why === 'back' ? 1 : 3);
    if (r.why === 'ok' && game.field.gates.includes(end)) {
      game.line = () => t('trekker.gate');
      sfx.lid();
    }
    // a stop made: what the cart carries changes (the milk can, then the cheese or the ice cream), and where to go next
    if (r.why === 'ok' && end === game.field.stops[0]) {
      game.line = () => `${t('trekker.at.koe')} ${ask()}`;
      sfx.chime();
    } else if (r.why === 'ok' && end === game.field.stops[1]) {
      game.line = () => `${t(`trekker.at.zuivel.${game.field.product}`)} ${ask()}`;
      sfx.chime();
    }
    // what lies ahead (the quick check, then a short search: a dead end the quick check misses glows too); kept for the hint
    game.ahead = ahead(game.field, game.path);
    game.stuck = !!game.ahead.stuck;
    if (game.stuck) game.line = () => t('trekker.stuck');
    if (done(game.field, game.path)) return finish();
    render();
  }

  function undo() {
    if (!game || game.done || game.path.length < 2) return;
    tap();
    go(game.path[game.path.length - 2], true);
  }
  function reset() {
    if (!game || game.done || game.path.length < 2) return;
    tap();
    game.path = [game.field.start];
    game.ahead = ahead(game.field, game.path);
    game.glow = null;
    game.stuck = false;
    game.left = false;
    game.line = () => t('trekker.again');
    render();
  }
  function giveHint() {
    if (!game || game.done) return;
    tap();
    // a hint already showing, or Stap terug already glowing at a dead end: shown again, never counted twice
    if (game.glow !== null || game.stuck) {
      if (game.stuck) game.glow = 'back';
      const unsure = game.glow === 'back' && !game.stuck && game.ahead?.unsure;
      game.line = unsure ? () => t('trekker.hintUnsure') : game.glow === 'back' ? () => t('trekker.hintBack') : () => t('trekker.hintHere');
      render();
      return;
    }
    const a = game.ahead || ahead(game.field, game.path); // found after the last move: no second search
    if (a.unsure) {
      // the search was not sure: a calm word and Stap terug glows, never counted as a hint (no star for it)
      game.glow = 'back';
      game.line = () => t('trekker.hintUnsure');
      render();
      return;
    }
    const h = a.next !== undefined ? a.next : 'back';
    if (game.freeHint) game.freeHint = false;
    else game.hints += 1;
    game.glow = h;
    game.line = game.glow === 'back' ? () => t('trekker.hintBack') : () => t('trekker.hintHere');
    render();
  }
  $('#tw-undo').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON.undo}</svg>`;
  $('#tw-reset').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON.reset}</svg>`;
  $('#tw-hint').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON.hint}</svg>`;
  $('#tw-undo').addEventListener('click', undo);
  $('#tw-reset').addEventListener('click', reset);
  $('#tw-hint').addEventListener('click', giveHint);

  function finish() {
    endPress();
    game.done = true;
    game.glow = null;
    game.line = () => t(`trekker.home.${game.field.product}`);
    render();
    const nStars = starsFor(game.hints);
    store.recordStars(meta.id, game.id, nStars);
    sfx.chime();
    const g = game;
    setTimeout(() => {
      if (game !== g || !onScreen('trekker')) return;
      const buttons = [];
      let text = t(`trekker.winText.${g.field.product}`);
      const nx = nextId(g.id);
      if (nx && !locked(nx.split('-')[0])) buttons.push([t('trekker.next'), 'big primary', () => (shell.hideOverlay(), start(nx))]);
      else if (nx) {
        text = `${text} ${t('trekker.lastFree')}`;
        buttons.push([t('trekker.more'), 'big primary', () => (shell.show('trekker-menu'), offer())]);
      }
      buttons.push([t('trekker.again2'), 'big secondary', () => (shell.hideOverlay(), start(g.id))]);
      buttons.push([t('trekker.rounds'), 'big secondary', () => shell.show('trekker-menu')]);
      shell.showOverlay({
        art: [0, 1, 2].map((k) => `<svg class="star ${k < nStars ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join(''),
        title: t(`trekker.win${nStars}`),
        text,
        buttons,
      });
    }, 500);
  }

  function nextId(id) {
    const [tier, r] = id.split('-');
    if (Number(r) < ROUNDS_PER_TIER) return `${tier}-${Number(r) + 1}`;
    const k = TIER_IDS.indexOf(tier);
    return k >= 0 && k + 1 < TIER_IDS.length ? `${TIER_IDS[k + 1]}-1` : null;
  }

  // ---------- fingers and keys ----------

  function cellAt(x, y) {
    const r = $('#tw-cells').getBoundingClientRect();
    if (!r.width || !r.height || x < r.left || y < r.top || x > r.right || y > r.bottom) return null;
    const k = Math.min(n() - 1, Math.floor(((x - r.left) / r.width) * n()));
    const row = Math.min(n() - 1, Math.floor(((y - r.top) / r.height) * n()));
    return row * n() + k;
  }
  /**
   * A tap on a square the tractor cannot go to, close to one it can (the small squares of a 7 by 7 field on a phone):
   * the nearest square next to the tractor that the route can take, within 0.85 of a square of the finger. Only for a
   * square too far away: a thing, a closed stop or the child before the gates says why instead (the review of #616).
   */
  function snap(c, u) {
    if (!game || !u || move(game.field, game.path, c).why !== 'far') return c;
    const end = game.path[game.path.length - 1];
    let best = c;
    let bd = 0.85;
    for (const x of neighbours(n(), end)) {
      if (move(game.field, game.path, x).why !== 'ok') continue;
      const d = Math.hypot(u[0] - ((x % n()) + 0.5), u[1] - (Math.floor(x / n()) + 0.5));
      if (d < bd) {
        bd = d;
        best = x;
      }
    }
    return best;
  }
  function endPress() {
    press = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
  }
  /** A point of the page in field units (a square is 1 by 1), or null. */
  function unitsAt(x, y) {
    const r = $('#tw-cells').getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return [((x - r.left) / r.width) * n(), ((y - r.top) / r.height) * n()];
  }
  function onMove(e) {
    if (!press || e.pointerId !== press.id || !game) return;
    e.preventDefault();
    const u = unitsAt(e.clientX, e.clientY);
    if (!u) return;
    // every square the finger passed since the last move (a quick or a diagonal move skips none), each a step on or one back
    const cells = cellsOnMove(n(), press.u[0], press.u[1], u[0], u[1]);
    press.u = u;
    for (const c of cells) {
      if (c === press.last) continue;
      press.last = c;
      press.moved = true;
      for (const s of viaCorner(game.field, game.path, c)) go(s, true, true);
      if (!game || game.done) return;
    }
  }
  /** A finger the system took away (an edge swipe, a palm): nothing, never a tap. */
  function onCancel(e) {
    if (press && e.pointerId === press.id) endPress();
  }
  function onUp(e) {
    if (!press || e.pointerId !== press.id) return;
    const p = press;
    endPress();
    if (!p.moved && game) go(snap(p.first, unitsAt(e.clientX, e.clientY))); // a tap (back to a square of the route, too)
  }
  $('#tw-cells').addEventListener('pointerdown', (e) => {
    if (!game || game.done || press || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const c = cellAt(e.clientX, e.clientY);
    if (c === null) return;
    e.preventDefault();
    // a finger put down on the square in front of the tractor drives there at once, and can slide on from it
    const end = game.path[game.path.length - 1];
    let stepped = false;
    if (neighbours(n(), end).includes(c) && move(game.field, game.path, c).why === 'ok') {
      go(c);
      stepped = true;
      if (!game || game.done) return;
    }
    press = { id: e.pointerId, last: c, first: c, moved: stepped, u: unitsAt(e.clientX, e.clientY) };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  });
  // the keyboard: Enter or Space on a square is a tap (a click with no pointer before it); the arrows drive the tractor
  $('#tw-cells').addEventListener('click', (e) => {
    const b = e.target.closest('.tw-cell');
    if (!b || e.detail > 0) return; // a pointer's click: done on pointerup
    go(Number(b.dataset.cell));
    $(`#tw-cells .tw-cell[data-cell="${game.path[game.path.length - 1]}"]`)?.focus();
  });
  $('#tw-cells').addEventListener('keydown', (e) => {
    if (!game || game.done) return;
    const d = { ArrowUp: -n(), ArrowDown: n(), ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const end = game.path[game.path.length - 1];
    const c = end + d;
    if ((d === -1 && end % n() === 0) || (d === 1 && end % n() === n() - 1) || c < 0 || c >= n() * n()) return;
    go(c);
    $(`#tw-cells .tw-cell[data-cell="${game.path[game.path.length - 1]}"]`)?.focus();
  });

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('trekker-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            tier: game.tier,
            id: game.id,
            field: JSON.parse(JSON.stringify(game.field)),
            path: game.path.slice(),
            hints: game.hints,
            glow: game.glow,
            stuck: game.stuck,
            done: game.done,
            line: game.line && game.line(),
            load: load(game.field, game.path),
            made: stopsDone(game.field, game.path),
          },
        start: (id) => start(id),
        go: (c) => go(c),
        stars: () => stars(),
      };
    },
  };
}
