// Elastiekjesbord (Rubber Band Board, id `elastiek`): a wooden board of pins and coloured rubber bands. The child
// stretches a band from pin to pin with a finger (it hooks onto every pin the finger comes to, not one it only passes
// beside a steep side), or taps the pins one by one (the keyboard and screen readers too: every pin is a button, the
// arrow keys go from pin to pin), and closes it by coming back to its first pin. Bands can be taken off again (Eraf
// halen), Terug undoes one step, Alles eraf asks first (and Terug brings them back).
//
// Vrij spelen: a small (5 x 5) or a big (9 x 9) board, nothing judged. Maak deze vorm na: ten shapes per age
// (rounds.js); a closed band is checked by its corners (rules.js `check`): the shape anywhere on the board, or for a
// mirror round its mirror image across the dotted line. A shape that does not fit yet gets kind words ("Bijna! Er
// mist nog een hoek."), never "wrong"; after a try the next pin of a way glows orange, after three the whole shape
// shows as an orange dotted line; the light bulb shows them sooner. Stars count those tries and the help asked for,
// never time. No timers, no voice.
//
// Saved (games.elastiek): stars per round (only ever raised), the how-to cards seen and the last age. Free play is
// kept while the app stays open ("Verder spelen"), never saved.
import { meta } from './meta.js';
import { isOn, markTest } from '../../js/release.js';
import { TIERS, TIER_IDS, FREE, FREE_IDS, COLOURS, HOOK, PASS_GAP, PASS_GAP_BEFORE, newBoard, openBand, touchPin, tapPin, dropLast, sameBoard, samePin, removeBand, releasePin, movePin, reverseOpen, looseBands, bendAt, recolour, bandAt, bandWithPin, check, nextHint, corners, starsFor, helpAfter, targetOf, toOrigin, extent, placements, hookAt, hookFor, SNAP_MORE, newTrail, stretchStep, trailLetGo, trailTouched } from './rules.js';
import { ROUNDS, ROUNDS_PER_TIER } from './rounds.js';
import { boardSvg, shapeSvg, swatchSvg, tierSvg, freeSvg, howSvg, icon, UNDO_PATH, TAKE_PATH, BULB_PATH } from './art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuHead, levelCell, optionCard, TRASH } from '../../js/menu.js';
import { uiScale } from '../../js/groot.js';
import { tagAges, levelShown } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const DRAG_PX = 8; // a finger that moves this far is a stretch, not a tap
const GRAB = 0.7; // a stretch that starts this close to the open band's last pin picks that pin up (also on 9 x 9)
const CONT = 0.6; // a finger that goes down this close to where it was just lifted carries on the stretch
// Round 2 (Mark, mail of 26 Dec 2026: "waar hij vastloopt ook los kunnen maken"): letting go, pulling a pin, the
// shape as a guide, the reach per age, carrying on after a lift, the landing ring; off: exactly as before (a kill switch)
const LOS_FLAG = 'elastiek-losmaken';
const EDIT_PX = 16; // a finger on a pin the band goes round (to pull it) or on its first pin moves this far before it is a drag
const MAX_PX = 112; // a step between pins at most this big (times uiScale)
const WIN_CARD_MS = 700;
const CLEAR_WAIT = 400; // Ja on the Alles eraf card listens only after this (a double tap never clears)
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** The round with this id ('t2-7'), or null. */
export function roundFor(id) {
  const [tier, nn] = String(id).split('-');
  const n = Number(nn);
  const round = ROUNDS[tier]?.[n - 1];
  if (!round || !TIERS[tier]) return null;
  return { id: `${tier}-${n}`, tier, n, round };
}

export function createElastiek(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (tier) => meta.isLocked({ tier }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;

  // { mode: 'free'|'round', n, size (free), id, tier, num, round, board, history, colour, take, misses, asked, help,
  //   done, line: [key, vars, before] | null, live: [x, y] | null, focus: pin index, hook (the reach for this age),
  //   places (a round's placements), trail (the last stretch, kept after a lift: rules.js newTrail + board, upAt),
  //   moving: { bi, pi, q, to, off } (a pin pulled; off: lifted off the board it lets go), land: { pin, colour } (where the
  //   band lands), terugs (Terug in a row), tip (a line about letting go, once per kind: tips) }
  let game = null;
  let drag = null; // { id, x, y, q, start, plan, kind: 'stretch'|'move', moved, take, trail, closed, did (it changed the board), reverse }
  let eatUntil = -1; // a pointer was handled on pointerup: its own click (before this event time) is skipped
  let winTimer = null;

  shell.unlock.onChange(() => {
    if (onScreen('elastiek-menu')) renderMenu();
  });
  shell.onShow((name) => {
    endDrag();
    if (name === 'elastiek-menu') renderMenu();
    if (name === 'elastiek') requestAnimationFrame(layout);
  });
  shell.onLangChange(() => {
    if (onScreen('elastiek-menu')) renderMenu();
    if (game && onScreen('elastiek')) {
      renderTools();
      render();
    }
  });
  globalThis.addEventListener?.('resize', () => {
    if (game && onScreen('elastiek')) layout();
  });

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#elastiek-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'elastiek-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('elastiek.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    box.appendChild(menuHead(t('elastiek.freeHead')));
    const row = document.createElement('div');
    row.className = 'option-row';
    for (const size of FREE_IDS) {
      const card = optionCard({ art: freeSvg(size), title: t(`elastiek.size.${size}`), sub: t(`elastiek.sizeSub.${size}`), cls: 'ek-free' });
      card.dataset.size = size;
      card.addEventListener('click', () => {
        tap();
        startFree(size);
      });
      row.appendChild(card);
    }
    box.appendChild(row);
    box.appendChild(menuHead(t('elastiek.copyHead'), { cls: 'ek-copy-head' }));
    const got = stars();
    let nextFound = false;
    for (const tier of TIER_IDS) {
      const head = menuHead(t(`elastiek.tier.${tier}`), { art: tierSvg(tier), age: t('elastiek.age', { age: TIERS[tier].age }), cls: 'ek-head' });
      box.appendChild(head);
      const grid = document.createElement('div');
      tagAges(TIERS[tier].age, head, grid); // Leeftijden (ages.js): an age outside a parent's ages hides
      grid.className = 'level-grid ek-grid';
      grid.dataset.tier = tier;
      for (let n = 1; n <= ROUNDS_PER_TIER; n++) {
        const id = `${tier}-${n}`;
        const isLocked = locked(tier);
        const s = isLocked ? 0 : got[id] || 0;
        const next = !isLocked && !s && !nextFound && levelShown(TIERS[tier].age);
        if (next) nextFound = true;
        const b = levelCell({ num: n, stars: s, locked: isLocked, next });
        b.dataset.round = id;
        b.setAttribute('aria-label', isLocked ? t('elastiek.levelLocked', { n }) : s ? t('elastiek.levelStars', { n, stars: s }) : t('elastiek.levelOpen', { n }));
        b.addEventListener('click', () => {
          tap();
          if (locked(tier)) offer();
          else startRound(id);
        });
        grid.appendChild(b);
      }
      box.appendChild(grid);
    }
    foldLocked(box);
  }

  $('#elastiek-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('elastiek.lockedLead'));
  }

  // ---------- starting ----------

  function fresh(extra) {
    clearTimeout(winTimer);
    endDrag();
    game = { board: newBoard(), history: [], colour: COLOURS[0], take: false, misses: 0, asked: 0, help: 0, done: false, line: null, live: null, focus: 0, trail: null, moving: null, land: null, terugs: 0, tip: null, tips: {}, ...extra };
    game.los = isOn(LOS_FLAG);
    game.hook = game.los ? hookFor(game.mode === 'free' ? game.size : game.tier) : HOOK;
    game.places = game.los && game.mode === 'round' ? placements(game.round, game.n) : null;
    game.passGap = game.los ? PASS_GAP : PASS_GAP_BEFORE;
    markTest($('#ek-board'), LOS_FLAG); // acceptance only: the red mark while the flag is 'test'
    shell.show('elastiek');
    buildPins();
    renderTools();
    render();
    layout();
    howCard();
  }

  function startFree(size) {
    if (!FREE[size]) return;
    fresh({ mode: 'free', size, n: FREE[size] });
  }

  function startRound(id) {
    const r = roundFor(id);
    if (!r) return;
    if (locked(r.tier)) {
      offer();
      return;
    }
    if (store.loadGameOption(meta.id, 'lastTier', 't1') !== r.tier) store.saveGameOption(meta.id, 'lastTier', r.tier);
    fresh({ mode: 'round', id: r.id, tier: r.tier, num: r.n, round: r.round, n: TIERS[r.tier].size });
  }

  /** The how-to card: the first time ever, and the first mirror round. Voorlezen can read each. */
  function howCard() {
    const seen = seenHow();
    let which = null;
    if (!seen.how) which = ['how', 'elastiek.howTitle', 'elastiek.how', howSvg()];
    else if (game.mode === 'round' && game.round.kind === 'mirror' && !seen.mirror) which = ['mirror', 'elastiek.howMirrorTitle', 'elastiek.howMirror', tierSvg('t3')];
    if (!which) return;
    const [key, title, text, art] = which;
    shell.showOverlay({
      art: `<span class="ek-ov">${art}</span>`,
      title: t(title),
      speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
      text: t(text),
      buttons: [
        [
          t('common.ok'),
          'big primary',
          () => {
            store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [key]: true });
            shell.hideOverlay();
            if (game) howCard(); // a child who starts with a mirror round sees that card next
          },
        ],
      ],
    });
  }

  function resume() {
    if (!game || game.done) return;
    shell.show('elastiek');
    buildPins();
    renderTools(); // the language may have changed meanwhile
    render();
    layout();
  }

  function leave() {
    clearTimeout(winTimer);
    endDrag();
    shell.hideOverlay();
    shell.show('elastiek-menu');
  }
  $('#elastiek-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  /** One button per pin (keyboard and screen readers); one of them in the tab order, the arrows go between them. */
  function buildPins() {
    const box = $('#ek-pins');
    box.textContent = '';
    box.style.setProperty('--ek-n', String(game.n));
    for (let i = 0; i < game.n * game.n; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ek-pin';
      b.dataset.i = String(i);
      b.tabIndex = i === game.focus ? 0 : -1;
      box.appendChild(b);
    }
  }
  /** The round's shape on a little board of its own, in the middle with a row of pins round it. */
  function miniTarget(shape) {
    const s = toOrigin(shape);
    const [w, h] = extent(s);
    const m = Math.max(w, h) + 2;
    const dx = Math.floor((m - 1 - w) / 2);
    const dy = Math.floor((m - 1 - h) / 2);
    return [s.map(([x, y]) => [x + dx, y + dy]), m];
  }
  const pinOf = (i) => [i % game.n, Math.floor(i / game.n)];
  const indexOf = (p) => p[1] * game.n + p[0];

  function hintNow() {
    if (game.mode !== 'round' || game.done || game.help < 1) return null;
    return nextHint(game.board, game.round, game.n, { letGo: game.los });
  }

  function render() {
    if (!game) return;
    const g = game;
    const open = openBand(g.board);
    const h = hintNow();
    const m = g.moving;
    const pulled = m && (m.off ? releasePin(g.board, m.bi, m.pi) : null);
    const bands = pulled ? pulled.bands : m ? g.board.bands.map((b, i) => (i === m.bi ? { ...b, pins: b.pins.map((p, k) => (k === m.pi ? m.q : p)) } : b)) : g.board.bands;
    $('#ek-art').innerHTML = boardSvg(g.n, bands, {
      given: g.mode === 'round' && g.round.kind === 'mirror' ? g.round.given : null,
      axis: g.mode === 'round' && g.round.kind === 'mirror' ? g.round.axis : null,
      live: g.live,
      hint: h && !h.undo ? h.pin : null,
      release: !!h?.release,
      ghost: h && g.help >= 2 ? h.place : null,
      lifted: g.take,
      land: g.land,
    });
    // the pins' names: the start of the open band says so
    const buttons = $('#ek-pins').children;
    for (let i = 0; i < buttons.length; i++) {
      const [x, y] = pinOf(i);
      const start = open && open.pins[0][0] === x && open.pins[0][1] === y;
      const round = g.los && open && bendAt(open.pins, open.pins.findIndex((p) => p[0] === x && p[1] === y)); // a tap there lets go
      buttons[i].setAttribute('aria-label', t(start ? 'elastiek.pinStart' : round ? 'elastiek.pinOn' : 'elastiek.pin', { r: y + 1, c: x + 1 }));
      buttons[i].disabled = g.done;
      buttons[i].classList.toggle('ek-next', !!h && !h.undo && h.pin[0] === x && h.pin[1] === y);
    }
    $('#ek-board').setAttribute('aria-label', t('elastiek.board'));
    $('#screen-elastiek').dataset.mode = g.mode;
    $('#ek-sub').textContent = g.mode === 'free' ? t(`elastiek.size.${g.size}`) : t('elastiek.age', { age: TIERS[g.tier].age });
    $('#ek-title').textContent = g.mode === 'free' ? t('elastiek.titleFree') : t('elastiek.titleRound', { n: g.num });
    const target = $('#ek-target');
    if (g.mode === 'round' && g.round.kind === 'copy') {
      target.hidden = false;
      const [shape, m] = miniTarget(g.round.shape);
      target.innerHTML = shapeSvg(shape, m, { colour: 'blue', cls: 'ek-target-svg' });
      target.setAttribute('aria-label', t('elastiek.target', { n: corners(g.round.shape).length }));
    } else {
      target.hidden = true;
      target.textContent = '';
    }
    $('#ek-help').hidden = g.mode !== 'round';
    $('#ek-help').setAttribute('aria-pressed', String(g.help > 0));
    $('#ek-undo').disabled = !g.history.length || g.done;
    $('#ek-undo').classList.toggle('ek-glow-btn', !!h?.undo);
    $('#ek-clear').disabled = !g.board.bands.length || g.done;
    $('#ek-take').disabled = g.done;
    $('#ek-take').setAttribute('aria-pressed', String(g.take));
    for (const b of document.querySelectorAll('#ek-colours button')) b.setAttribute('aria-pressed', String(!g.take && b.dataset.colour === g.colour));
    renderLine(h, open);
  }

  function renderLine(h, open) {
    const g = game;
    let text;
    if (g.line) text = `${g.line[2] ? `${t(g.line[2])} ` : ''}${t(g.line[0], g.line[1])}`;
    else if (g.take) text = t('elastiek.lead.take');
    else if (open) text = t('elastiek.lead.open');
    else text = t(g.mode === 'free' ? 'elastiek.lead.free' : g.round.kind === 'mirror' ? 'elastiek.lead.mirror' : 'elastiek.lead.copy');
    // the help, whenever it shows (after a try, or the bulb): what to look at; and Terug when the band went astray
    if (h) text = `${text} ${t(h.undo ? 'elastiek.hint.undo' : h.release ? 'elastiek.hint.release' : g.help >= 2 ? 'elastiek.hint.ghost' : 'elastiek.hint.pin')}`;
    if (g.tip && !h?.release) text = `${text} ${t(g.tip)}`; // a stuck moment, once: how to let the band go of a pin
    const el = $('#ek-status');
    if (el.textContent !== text) el.textContent = text;
    el.classList.toggle('said', !!g.line);
  }

  function renderTools() {
    const box = $('#ek-colours');
    box.textContent = '';
    for (const c of COLOURS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn secondary ek-swatch';
      b.dataset.colour = c;
      b.innerHTML = swatchSvg(c);
      b.setAttribute('aria-label', t(`elastiek.colour.${c}`));
      b.addEventListener('click', () => {
        tap();
        pickColour(c);
      });
      box.appendChild(b);
    }
    for (const [id, path, key] of [['#ek-take', TAKE_PATH, 'elastiek.tool.take'], ['#ek-undo', UNDO_PATH, 'elastiek.tool.undo'], ['#ek-clear', TRASH, 'elastiek.tool.clear']]) {
      $(id).innerHTML = `<span class="ek-tool-art" aria-hidden="true">${icon(path)}</span><span class="ek-tool-name"></span>`;
      $(id).querySelector('.ek-tool-name').textContent = t(key);
      $(id).setAttribute('aria-label', t(key)); // its name also where only the picture shows (short screens)
    }
    $('#ek-help').innerHTML = icon(BULB_PATH);
  }

  /** The board as big as fits: a square, each step between pins at most MAX_PX. */
  function layout() {
    if (!game) return;
    const box = $('#ek-boardbox');
    const w = box.clientWidth - 4;
    const h = box.clientHeight - 4;
    if (w <= 0 || h <= 0) return;
    const size = Math.floor(Math.min(w, h, MAX_PX * uiScale() * game.n));
    $('#ek-board').style.setProperty('--ek-size', `${size}px`);
  }

  // ---------- what the child does ----------

  const playing = () => game && !game.done && onScreen('elastiek') && !overlayUp();
  const looseNow = () => (game.los && game.mode === 'round' ? looseBands(game.board, game.round) : []);

  function apply(next) {
    game.history.push(game.board);
    game.board = next;
  }

  /** The open band's last pin taken off as its own undo (back on the pin before it, or a tap on the last pin): Terug's
   *  own step when that pin was the last thing done, so Terug does not bring it back. */
  function stepBack(next) {
    const top = game.history[game.history.length - 1];
    if (top && sameBoard(top, next)) game.board = game.history.pop();
    else apply(next);
    game.line = ['elastiek.say.undo'];
    sfx.click();
  }

  /** A pin touched by a stretching finger. */
  function touch(pin) {
    if (!playing()) return null;
    const res = touchPin(game.board, pin, game.colour, { shorten: game.los });
    if (res.event === 'same' || res.event === 'used') return res.event;
    if (res.event === 'back') {
      stepBack(res.board);
      render();
      return res.event;
    }
    apply(res.board);
    game.line = null;
    game.tip = null;
    if (res.event === 'close') closed(game.board.bands.length - 1);
    else sfx.plink(res.event === 'start' ? 0.5 : 0.7);
    render();
    return res.event;
  }

  /** A pin tapped (a finger that did not move, the keyboard, a screen reader): as a finger's touch, and a tap on a pin
   *  the band goes round lets it go there (rules.js tapPin). */
  function tapAt(pin) {
    if (!playing()) return null;
    if (game.take) {
      takeOff(bandWithPin(game.board, pin));
      return 'take';
    }
    const res = game.los ? tapPin(game.board, pin, game.colour, { loose: looseNow() }) : { event: 'same' };
    if (res.event === 'release') {
      apply(res.board);
      released(res.band, 'elastiek.say.released');
      render();
      return res.event;
    }
    return touch(pin);
  }

  /** A band let go of a pin or had a pin moved (`say`): a closed band in a round is checked again, as a fix of the try
   *  already counted (no try of its own, no sound for one that does not fit yet). */
  function released(bi, say) {
    game.trail = null;
    game.tip = null;
    const band = game.board.bands[bi];
    if (band?.closed && game.mode === 'round') {
      const res = check(band.pins, game.round);
      if (res.ok) {
        finish(band);
        return;
      }
      game.line = [`elastiek.why.${res.why}`, undefined, say]; // "Los!" and how the shape fits now
    } else game.line = [say];
    sfx.click();
  }

  /** Band `bi` closed (or changed while closed): free play praises it, a round checks it. */
  function closed(bi) {
    const g = game;
    const band = g.board.bands[bi];
    if (g.mode === 'free') {
      sfx.chime();
      g.line = ['elastiek.say.closed'];
      return;
    }
    const res = check(band.pins, g.round);
    if (res.ok) {
      finish(band);
      return;
    }
    g.misses++;
    g.help = Math.max(g.help, helpAfter(g.misses));
    g.line = [`elastiek.why.${res.why}`];
    sfx.boop();
  }

  function takeOff(i) {
    if (i < 0) {
      game.line = ['elastiek.say.none'];
      sfx.boop();
      render();
      return;
    }
    apply(removeBand(game.board, i));
    game.line = ['elastiek.say.taken'];
    sfx.click();
    if (!game.board.bands.length) game.take = false;
    render();
  }

  function pickColour(c) {
    if (!game || game.done) return;
    game.take = false;
    game.terugs = 0;
    game.colour = c;
    const open = openBand(game.board);
    if (open && open.colour !== c) apply(recolour(game.board, game.board.bands.indexOf(open), c));
    game.line = null;
    render();
  }

  $('#ek-take').addEventListener('click', () => {
    tap();
    if (!game || game.done) return;
    game.take = !game.take;
    game.line = null;
    render();
  });
  $('#ek-undo').addEventListener('click', () => {
    tap();
    if (!game || game.done || !game.history.length) return;
    game.board = game.history.pop();
    game.line = ['elastiek.say.undo'];
    // a stuck moment: Terug again and again on a band with pins to let go of; once, how to let go of one pin
    const open = openBand(game.board);
    game.terugs = (game.terugs || 0) + 1;
    if (game.los && game.terugs >= 2 && open && open.pins.length >= 3 && !game.tips.release) game.tip = game.tips.release = 'elastiek.tip.release';
    render();
  });
  $('#ek-clear').addEventListener('click', () => {
    tap();
    if (!game || game.done || !game.board.bands.length) return;
    const shown = performance.now();
    shell.showOverlay({
      art: `<span class="ek-ov">${shapeSvg(null, game.n)}</span>`,
      title: t('elastiek.clearTitle'),
      buttons: [
        [t('common.no'), 'big primary ek-clear-no', shell.hideOverlay],
        [
          t('common.yes'),
          'big secondary ek-clear-yes',
          () => {
            if (performance.now() - shown < CLEAR_WAIT) return;
            shell.hideOverlay();
            if (!game) return;
            apply(newBoard());
            game.take = false;
            game.line = null;
            render();
          },
        ],
      ],
    });
    document.querySelector('#ov-buttons .ek-clear-no')?.focus({ preventScroll: true });
  });
  $('#ek-help').addEventListener('click', () => {
    tap();
    if (!game || game.done || game.mode !== 'round') return;
    if (game.help < 2) {
      game.help++;
      game.asked++;
    }
    game.take = false;
    render();
  });

  // The finger on the board. Where it goes down decides what it does (planAt): on the open band's end (or where it was
  // just lifted) it stretches on; on the open band's first pin it stretches on from that end; on a pin in the middle of
  // the open band, or on a corner of a band that did not fit, it pulls that pin to another pin (let go off the board or
  // between pins: the band lets go of it); elsewhere it starts a band (a band of one pin starts again there) or, with a
  // band open, hooks it there. A stretch hooks every pin it comes close to (rules.js stretchStep, `hookFor` per age) and
  // lets go of one it only passed; lifted, it lays the band on the pin it shows a ring round (SNAP_MORE further).
  const board = $('#ek-board');
  function unitsAt(e) {
    const r = $('#ek-art').getBoundingClientRect();
    const n = game.n;
    return [((e.clientX - r.left) / r.width) * n - 0.5, ((e.clientY - r.top) / r.height) * n - 0.5];
  }
  const nearest = (q) => [Math.max(0, Math.min(game.n - 1, Math.round(q[0]))), Math.max(0, Math.min(game.n - 1, Math.round(q[1])))];
  const far = (q, p) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const opts = () => ({ colour: game.colour, hook: game.hook, places: game.places, passGap: game.passGap });

  /** What a finger that goes down at q does once it moves. */
  function planAt(q) {
    const b = game.board;
    const open = openBand(b);
    const near = nearest(q);
    if (!game.los) return { kind: 'stretch', from: open && far(q, open.pins[open.pins.length - 1]) < GRAB ? open.pins[open.pins.length - 1] : near };
    if (open) {
      const pins = open.pins;
      const last = pins[pins.length - 1];
      const i = pins.findIndex((p) => samePin(p, near));
      const t = game.trail && game.trail.board === b && samePin(game.trail.last, last) ? game.trail : null;
      if (far(q, last) < GRAB || (t?.upAt && far(q, t.upAt) < CONT && (i < 0 || i === pins.length - 1))) return { kind: 'stretch', from: last, trail: t };
      if (i === 0 && pins.length >= 3) return { kind: 'stretch', from: near, reverse: true, px: EDIT_PX };
      if (i > 0 && i < pins.length - 2) return { kind: 'move', bi: b.bands.indexOf(open), pi: i, px: EDIT_PX };
      if (pins.length === 1) return { kind: 'restart', from: near };
      return { kind: 'stretch', from: near };
    }
    return { kind: 'stretch', from: near };
  }

  /** The finger has moved far enough: the plan starts. */
  function begin(d) {
    const plan = d.plan;
    if (plan.kind === 'move') {
      d.kind = 'move';
      game.moving = { bi: plan.bi, pi: plan.pi, q: d.q, to: null, off: false };
      return;
    }
    d.kind = 'stretch';
    if (plan.reverse) {
      // the open band's first pin: it becomes the end held only once the finger hooks a pin from there (a slip on a
      // tap to close it changes nothing)
      d.reverse = true;
      d.trail = newTrail(d.q, plan.from);
      return;
    }
    if (plan.kind === 'restart') {
      const open = openBand(game.board);
      apply(touchPin(removeBand(game.board, game.board.bands.indexOf(open)), plan.from, game.colour).board);
      game.line = null;
      sfx.plink(0.5);
      d.did = true;
      d.trail = newTrail(d.q, plan.from);
      return;
    }
    if (plan.trail) {
      d.trail = plan.trail;
      d.trail.path.push(d.q);
      return;
    }
    d.trail = newTrail(d.q, plan.from);
    const ev = touch(plan.from);
    if (ev && ev !== 'same' && ev !== 'used') d.did = true;
    if (ev === 'close') d.closed = true;
  }

  /** The finger at q in a stretch (`lift`: it is lifted here). */
  function stretchTo(d, q, lift = false) {
    const step = stretchStep(game.board, d.trail, q, game.n, { ...opts(), snap: lift });
    if (!step) return;
    if (d.reverse) {
      d.reverse = false;
      game.board = reverseOpen(game.board); // no step of Terug's: only which end is held changes
    }
    for (let k = step.letGo; k > 0; k--) letGo(d);
    const before = openBand(game.board)?.pins;
    const ev = touch(step.pin);
    trailTouched(d.trail, step.pin, ev, before);
    if (ev && ev !== 'same' && ev !== 'used') d.did = true;
    if (ev === 'close') d.closed = true;
  }

  /** The open band's last pin let go by the stretching finger (it only passed it): silent, no step of its own (the
   *  pin it was hooked with is taken back off Terug's list). */
  function letGo(d) {
    const pins = openBand(game.board).pins;
    trailLetGo(d.trail, pins[pins.length - 1]);
    const without = dropLast(game.board);
    const top = game.history[game.history.length - 1];
    if (top && sameBoard(top, without)) game.board = game.history.pop();
    else apply(without);
  }

  const offBoard = (q) => q[0] < -0.5 || q[1] < -0.5 || q[0] > game.n - 0.5 || q[1] > game.n - 0.5;

  /** Where the band lands if the finger is lifted at q now: a ring round that pin (the band's end while no other pin
   *  is in reach); a pulled pin lifted off the board is let go (`moving.off`: drawn without it). */
  function landAt(d, q) {
    if (!game.los) return null;
    if (d.kind === 'move') {
      const m = game.moving;
      const band = game.board.bands[m.bi];
      m.off = offBoard(q);
      const p = m.off ? null : hookAt(q, game.n, null, game.hook + SNAP_MORE);
      m.to = p && movePin(game.board, m.bi, m.pi, p) ? p : null;
      return m.to && !samePin(m.to, band.pins[m.pi]) ? { pin: m.to, colour: band.colour } : null;
    }
    const open = openBand(game.board);
    if (!open || d.closed) return null;
    const p = hookAt(q, game.n, d.trail.last, game.hook + SNAP_MORE);
    const ev = p ? touchPin(game.board, p, game.colour).event : 'same';
    if (ev !== 'same' && ev !== 'used') return { pin: p, colour: open.colour };
    return d.reverse ? null : { pin: open.pins[open.pins.length - 1], colour: open.colour };
  }

  function endDrag() {
    if (!drag) return;
    drag = null;
    if (game?.live || game?.moving || game?.land) {
      game.live = null;
      game.moving = null;
      game.land = null;
      if (onScreen('elastiek')) render();
    }
  }
  board.addEventListener('pointerdown', (e) => {
    if (!playing() || (e.button ?? 0) > 0) return;
    sfx.unlock();
    const q = unitsAt(e);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, q, start: nearest(q), plan: game.take ? null : planAt(q), kind: null, moved: false, take: game.take, trail: null, closed: false, did: false };
    try {
      board.setPointerCapture(e.pointerId);
    } catch {
      // a synthetic pointer: no capture, the moves still come here
    }
  });
  board.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId || drag.take || !playing()) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < (drag.plan?.px || DRAG_PX)) return;
      drag.moved = true;
      game.terugs = 0;
      begin(drag);
    }
    if (!game || game.done) return;
    const q = unitsAt(e);
    if (drag.kind === 'move') {
      game.moving.q = q;
      game.land = landAt(drag, q);
      render();
      return;
    }
    if (drag.closed) return; // a band closed in this stretch: the finger starts nothing new before it is lifted
    stretchTo(drag, q);
    if (!game || game.done) return;
    if (drag.closed) {
      game.live = null;
      game.land = null;
      render();
      return;
    }
    game.live = openBand(game.board) ? q : null;
    game.land = landAt(drag, q);
    render();
  });
  function up(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    eatUntil = e.timeStamp + 800;
    if (!game) return;
    game.live = null;
    game.land = null;
    if (!d.moved) {
      game.moving = null;
      if (d.take) takeOff(bandAt(game.board, d.q) >= 0 ? bandAt(game.board, d.q) : bandWithPin(game.board, d.start));
      else {
        game.terugs = 0;
        tapAt(d.start);
      }
      setFocus(indexOf(d.start));
      return;
    }
    if (game.done) return;
    const q = playing() ? unitsAt(e) : null;
    // a finger that moved a little on a pin and was lifted there, having changed nothing: a tap (a slip of a young finger)
    const asTap = () => game.los && q && !d.did && far(q, d.start) < game.hook + SNAP_MORE;
    if (d.kind === 'move') {
      const m = game.moving;
      game.moving = null;
      if (!q) return render();
      const band = game.board.bands[m.bi];
      const off = offBoard(q); // only lifted off the board lets go; between pins it goes back
      const to = off ? null : hookAt(q, game.n, null, game.hook + SNAP_MORE);
      if (!off && (!to || samePin(to, band.pins[m.pi]))) {
        if (asTap()) tapAt(d.start);
        else render();
        return;
      }
      const next = to ? movePin(game.board, m.bi, m.pi, to) : releasePin(game.board, m.bi, m.pi);
      if (!next || next === game.board) return render();
      apply(next);
      released(m.bi, to ? 'elastiek.say.moved' : 'elastiek.say.released');
      return render();
    }
    if (q && !d.closed && game.los) stretchTo(d, q, true); // lifted near a pin: the band lands on it (the ring showed it)
    if (!game || game.done) return;
    if (!d.did && asTap()) {
      d.reverse = false;
      tapAt(d.start);
      return;
    }
    d.reverse = false;
    if (game.los && !d.closed && openBand(game.board)) game.trail = Object.assign(d.trail, { board: game.board, upAt: q });
    render();
  }
  board.addEventListener('pointerup', up);
  board.addEventListener('pointercancel', () => endDrag());
  board.addEventListener('lostpointercapture', (e) => {
    if (drag && drag.id === e.pointerId) endDrag();
  });
  board.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('keydown', () => (eatUntil = -1), true); // a key's click always acts
  // a pointer is handled on pointerup and its own click skipped (on the board: the capture sends it there); a click
  // without a pointer (keyboard, screen reader, switch) taps the pin
  board.addEventListener('click', (e) => {
    if (e.timeStamp < eatUntil) {
      eatUntil = -1;
      return;
    }
    const b = e.target.closest('.ek-pin');
    if (!b || !game) return;
    const i = Number(b.dataset.i);
    setFocus(i);
    game.terugs = 0;
    tapAt(pinOf(i));
  });
  /** The one pin in the tab order. */
  function setFocus(i) {
    const buttons = $('#ek-pins').children;
    if (buttons[game.focus]) buttons[game.focus].tabIndex = -1;
    game.focus = i;
    if (buttons[i]) buttons[i].tabIndex = 0;
  }
  // the arrow keys go from pin to pin (one pin in the tab order)
  $('#ek-pins').addEventListener('keydown', (e) => {
    const b = e.target.closest('.ek-pin');
    if (!b || !game) return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step) return;
    e.preventDefault();
    const [x, y] = pinOf(Number(b.dataset.i));
    const nx = Math.max(0, Math.min(game.n - 1, x + step[0]));
    const ny = Math.max(0, Math.min(game.n - 1, y + step[1]));
    setFocus(indexOf([nx, ny]));
    $('#ek-pins').children[game.focus].focus();
  });

  // ---------- the end of a round ----------

  function finish(band) {
    const g = game;
    g.done = true;
    g.line = null;
    const n = starsFor(g.misses, g.asked);
    store.recordStars(meta.id, g.id, n);
    sfx.chime();
    const buttons = [];
    let text = t(g.round.kind === 'mirror' ? 'elastiek.winMirror' : 'elastiek.winText');
    const next = nextRoundId(g.id);
    if (next && !locked(next.split('-')[0])) buttons.push([t('elastiek.next'), 'big primary', () => (shell.hideOverlay(), startRound(next))]);
    else if (next) {
      text = `${text} ${t('elastiek.lastFree')}`;
      buttons.push([t('elastiek.more'), 'big primary', () => (shell.show('elastiek-menu'), offer())]);
    }
    buttons.push([t('elastiek.again'), 'big secondary', () => (shell.hideOverlay(), startRound(g.id))]);
    buttons.push([t('elastiek.levels'), 'big secondary', () => shell.show('elastiek-menu')]);
    clearTimeout(winTimer);
    winTimer = setTimeout(
      () => {
        if (!onScreen('elastiek') || game !== g) return;
        shell.showOverlay({
          art: `<div class="ek-ov-end"><div class="ek-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</div><span class="ek-ov">${shapeSvg(band.pins, g.n, { colour: band.colour, given: g.round.kind === 'mirror' ? g.round.given : null, axis: g.round.kind === 'mirror' ? g.round.axis : null })}</span></div>`,
          title: t(`elastiek.win${n}`),
          text,
          buttons,
        });
      },
      reducedMotion() ? 200 : WIN_CARD_MS,
    );
  }

  function nextRoundId(id) {
    const [tier, n] = id.split('-');
    if (Number(n) < ROUNDS_PER_TIER) return `${tier}-${Number(n) + 1}`;
    const k = TIER_IDS.indexOf(tier);
    return k >= 0 && k + 1 < TIER_IDS.length ? `${TIER_IDS[k + 1]}-1` : null;
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('elastiek-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            mode: game.mode,
            n: game.n,
            id: game.id || null,
            kind: game.round?.kind || null,
            target: game.round ? targetOf(game.round) : null,
            bands: game.board.bands.map((b) => ({ pins: b.pins.map((p) => [p[0], p[1]]), closed: b.closed, colour: b.colour })),
            colour: game.colour,
            take: game.take,
            misses: game.misses,
            asked: game.asked,
            help: game.help,
            hint: hintNow(),
            done: game.done,
            history: game.history.length,
            line: game.line?.[0] || null,
            said: game.line?.[2] || null,
            tip: game.tip,
            hook: game.hook,
            land: game.land?.pin || null,
          },
        startRound: (id) => startRound(id),
        startFree: (size) => startFree(size),
        /** The middle of pin [x, y] on the screen. */
        at: (x, y) => {
          const r = $('#ek-art').getBoundingClientRect();
          return [r.left + ((x + 0.5) / game.n) * r.width, r.top + ((y + 0.5) / game.n) * r.height];
        },
        stars: () => stars(),
      };
    },
  };
}
