// Eieren rapen (Collecting Eggs; Mark's mail of 26 Dec 2026: "Verder boerderij spelletjes.", "Bouw alle spellen,
// achter preview per spel."; release flag 'eieren'). The hen has laid eggs in the nest:
//   3    two baskets, each with a colour and a pattern: every egg into the basket that looks like it.
//   4    the same with three baskets.
//   4-5  one basket at a time with a sign of 2 to 5 dots: put that many eggs in, then Klaar.
//   3-5  Wissel (flag 'eieren-wissel', 'test'): first by colour, then the hen shows a card and the same baskets take
//        the eggs by their number of dots; the first drop by the old rule after the switch costs no star (rules.js).
//   4-5  with the flag 'eieren-cijfers' ('test') the counting rounds t3c in t3's place: the sign shows its number as
//        dots, a numeral or a word, dots first (rules.js makeCijfersRound); a numeral or word not yet right gets dots.
// An egg is dragged to a basket, or tapped (it is picked: a ring) and then the basket tapped. In its own basket it
// stays; in another one it goes back with a kind line, and after two tries its basket glows (with three baskets; with
// two the one left is its own). Never "wrong", no timers,
// nothing spoken (Voorlezen reads the line when a grown-up turned it on).
//
// The rounds and a move are pure (rules.js), the drawings in art.js. Saved (games.eieren): stars per round (only ever
// raised), the how-to cards seen and the last tier.
import { meta } from './meta.js';
import { ROUNDS_PER_TIER, ROUND_LEN, NEST, fixedRound, startSort, dropEgg, sorted, countRight, starsFor, tierOf, menuTiers, nextRoundId, WISSEL, WISSEL_FLAG, WISSEL_HALF, WISSEL_COLOURS, dotsOf, startSwitch, dropSwitch, switchRule, switchMistakes, CIJFERS, CIJFERS_FLAG } from './rules.js';
import { eggSvg, basketSvg, nestSvg, countSignSvg, signHtml, howSvg, yardSvg, wisselEggSvg, wisselBasketSvg, switchCardSvg, howWisselSvg } from './art.js';
import { isOn, markTest } from '../../js/release.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell } from '../../js/menu.js';
import { tagAges } from '../../js/ages.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const NEXT_MS = 1800;
const MOVE_START = 6;

export function createEieren(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (tier) => meta.isLocked({ tier }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');

  // sort: { tier, roundId, round, st, picked, results, line, done }
  // switch (Wissel): { tier, roundId, round, sw: { half, st, before, graceUsed }, picked, results, line, waiting, done }
  // count: { tier, roundId, round, i, inBasket, mistakes, counted, results, line, waiting, done }
  let game = null;
  let plays = 0;
  let timer = null;
  let drag = null;

  shell.unlock.onChange(() => {
    if (onScreen('eieren-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'eieren-menu') renderMenu();
    if (name !== 'eieren') {
      clearTimer();
      endDrag(false);
    }
  });
  shell.onLangChange(() => {
    if (onScreen('eieren-menu')) renderMenu();
    if (game && onScreen('eieren')) render();
  });

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }
  function later(ms, fn) {
    clearTimer();
    const token = plays;
    timer = setTimeout(() => {
      timer = null;
      if (token === plays && game && onScreen('eieren')) fn();
    }, ms);
  }

  // ---------- menu ----------

  // the Cijfers rounds keep the counting row's name ("Eieren tellen")
  const tierLine = (tier) => t('eieren.tierLine', { age: tierOf(tier).age, what: t(`eieren.tier.${tier === CIJFERS ? 't3' : tier}`) });
  const wisselOn = () => isOn(WISSEL_FLAG);
  const cijfersOn = () => isOn(CIJFERS_FLAG);

  function renderMenu() {
    const box = $('#eieren-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'eieren-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('eieren.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    const head = document.createElement('div');
    head.className = 'eg-menu-art';
    head.innerHTML = howSvg();
    box.appendChild(head);
    const got = stars();
    for (const tier of menuTiers(wisselOn(), cijfersOn())) {
      const line = box.appendChild(menuLine(tierLine(tier)));
      const grid = document.createElement('div');
      tagAges(tierOf(tier).range || tierOf(tier).age, line, grid); // Leeftijden (ages.js): '3' is exactly 3, not 3 and up
      grid.className = 'level-grid eg-grid';
      grid.dataset.tier = tier;
      grid.dataset.foldHead = tierLine(tier);
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const id = `${tier}-${r}`;
        const isLocked = locked(tier);
        const n = isLocked ? 0 : got[id] || 0;
        const b = levelCell({ num: r, stars: n, locked: isLocked });
        b.dataset.round = id;
        b.setAttribute('aria-label', isLocked ? t('eieren.roundLocked', { n: r }) : n ? t('eieren.roundStars', { n: r, stars: n }) : t('eieren.roundOpen', { n: r }));
        b.addEventListener('click', () => {
          tap();
          if (locked(tier)) offer();
          else startRound(id);
        });
        grid.appendChild(b);
      }
      box.appendChild(grid);
      if (tier === WISSEL || tier === CIJFERS) {
        const flag = tier === WISSEL ? WISSEL_FLAG : CIJFERS_FLAG;
        markTest(line, flag); // acceptance only: the red mark while the flag is 'test'
        markTest(grid, flag);
      }
    }
    foldLocked(box);
  }

  $('#eieren-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('eieren.lockedLead'));
  }

  // ---------- a round ----------

  function startRound(id) {
    const round = fixedRound(id);
    if (!round || (round.tier === WISSEL && !wisselOn()) || (round.tier === CIJFERS && !cijfersOn())) return;
    if (locked(round.tier)) {
      offer();
      return;
    }
    plays++;
    clearTimer();
    if (store.loadGameOption(meta.id, 'lastTier', 't1') !== round.tier) store.saveGameOption(meta.id, 'lastTier', round.tier);
    game = round.kind === 'sort'
      ? { tier: round.tier, roundId: id, round, st: startSort(round), picked: null, results: [], line: null, waiting: false, done: false }
      : round.kind === 'switch'
        ? { tier: round.tier, roundId: id, round, sw: startSwitch(round), picked: null, results: [], line: null, waiting: false, done: false }
        : { tier: round.tier, roundId: id, round, i: 0, inBasket: [], mistakes: 0, counted: false, results: [], line: null, waiting: false, done: false };
    shell.show('eieren');
    build();
    if (!seenHow()[round.tier]) {
      shell.showOverlay({
        art: `<span class="eg-ov">${round.kind === 'switch' ? howWisselSvg() : howSvg()}</span>`,
        title: t('eieren.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: t(`eieren.how.${round.tier}`),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...seenHow(), [round.tier]: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  function resume() {
    if (!game || game.done) return;
    shell.show('eieren');
    build();
    if (game.waiting) (isSwitch() && game.sw.half === 0 ? showSwitch() : isSort() ? finish() : next());
  }

  function leave() {
    clearTimer();
    endDrag(false);
    shell.hideOverlay();
    shell.show('eieren-menu');
  }
  $('#eieren-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  /** Sorting by tap or drag: the plain rounds and both halves of Wissel. */
  const isSort = () => game?.round.kind === 'sort' || game?.round.kind === 'switch';
  const isSwitch = () => game?.round.kind === 'switch';
  /** The sorting round now (Wissel: its half) and its state. */
  const half = () => (isSwitch() ? game.round.halves[game.sw.half] : game.round);
  const sst = () => (isSwitch() ? game.sw.st : game.st);
  const kindName = (k) => t(`eieren.kind.${k}`);
  const Cap = (c) => c[0].toUpperCase() + c.slice(1);
  /** Wissel: a basket's name on its label ("geel", "2 stippen") and for screen readers. */
  const wBasketName = (b) => (WISSEL_COLOURS[b] ? t(`eieren.w.${b}`) : dotsOf(b) === 1 ? t('eieren.w.dots1') : t('eieren.w.dots', { d: dotsOf(b) }));
  const wBasketAria = (b, n) => (WISSEL_COLOURS[b] ? t(`eieren.w.basket${Cap(b)}`, { n }) : dotsOf(b) === 1 ? t('eieren.w.basketDots1', { n }) : t('eieren.w.basketDots', { d: dotsOf(b), n }));
  const wEggAria = (look) => t(`eieren.w.egg${Cap(look.colour)}${look.dots === 1 ? '1' : ''}`, { d: look.dots });

  function build() {
    const baskets = $('#eg-baskets');
    const nest = $('#eg-nest');
    baskets.textContent = '';
    nest.textContent = '';
    $('#eg-nest-art').innerHTML = nestSvg();
    if (!$('#eg-bg').firstChild) $('#eg-bg').innerHTML = yardSvg(); // the farm behind the yard (it never changes)
    $('#eg-done').hidden = isSort() || game.done;
    if (game.done) return render();
    if (isSort()) {
      baskets.dataset.n = String(half().baskets.length);
      for (const k of half().baskets) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'eg-basket';
        b.dataset.zone = k;
        b.innerHTML = '<span class="eg-basket-art"></span><span class="eg-name"></span>';
        b.addEventListener('click', () => {
          if (wasDrag(b)) return;
          tapBasket(k);
        });
        baskets.appendChild(b);
      }
      half().eggs.forEach((kind, k) => {
        const e = document.createElement('button');
        e.type = 'button';
        e.className = 'eg-egg eg-drag';
        e.dataset.k = String(k);
        e.dataset.kind = kind;
        e.innerHTML = `<span class="eg-egg-art">${isSwitch() ? wisselEggSvg(half().looks[k]) : eggSvg(kind)}</span>`;
        e.addEventListener('click', () => {
          if (wasDrag(e)) return;
          pick(k);
        });
        nest.appendChild(e);
      });
    } else {
      baskets.dataset.n = '1';
      // the counting basket: the eggs lie in it (drawn behind its front); a tap on it takes the last one out again
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'eg-basket eg-count';
      b.dataset.zone = 'count';
      b.addEventListener('click', () => {
        if (wasDrag(b)) return;
        if (game?.inBasket.length) toggleEgg(game.inBasket[game.inBasket.length - 1]);
      });
      if (game.round.shows) {
        // Cijfers: the sign stands on the basket but outside its button, a picture with its own name ("Het bordje: 4"),
        // so a numeral or a word in letters is never visible text inside a button named otherwise; taps go through it
        b.innerHTML = '<span class="eg-basket-art"></span>';
        const wrap = document.createElement('div');
        wrap.className = 'eg-count-wrap';
        const sign = document.createElement('span');
        sign.className = 'eg-sign eg-sign-out';
        sign.setAttribute('role', 'img');
        wrap.append(sign, b);
        baskets.appendChild(wrap);
      } else {
        b.innerHTML = '<span class="eg-basket-art"></span><span class="eg-sign" role="img"></span>';
        baskets.appendChild(b);
      }
      for (let k = 0; k < NEST; k++) {
        const e = document.createElement('button');
        e.type = 'button';
        e.className = 'eg-egg eg-drag';
        e.dataset.k = String(k);
        e.innerHTML = `<span class="eg-egg-art">${eggSvg()}</span>`;
        e.addEventListener('click', () => {
          if (wasDrag(e)) return;
          toggleEgg(k);
        });
        nest.appendChild(e);
      }
    }
    render();
    keepFocus();
  }

  /** Keyboard and screen readers: when the focus was in the game (or nowhere), it goes to the first egg (or Klaar) that
   *  can be pressed now, never to the page's start (a disabled or replaced button loses it). */
  function keepFocus() {
    const a = document.activeElement;
    if (!onScreen('eieren') || (a && a !== document.body && (!a.closest('#screen-eieren') || !a.disabled && a.isConnected && !a.hidden))) return;
    ($('#eg-nest .eg-egg:not([hidden]):not(:disabled)') || $('#eg-done:not([hidden]):not(:disabled)'))?.focus({ preventScroll: true });
  }

  function render() {
    if (!game) return;
    $('#eg-sub').textContent = t('eieren.age', { age: tierOf(game.tier).age });
    $('#eg-title').textContent = t('eieren.title', { n: Number(game.roundId.split('-')[1]) });
    renderDots();
    if (isSort()) renderSort();
    else renderCount();
  }

  function renderSort() {
    const g = game;
    const st = sst();
    const h = half();
    const sw = isSwitch();
    const ask = sw ? (g.sw.half === 0 ? 'eieren.w.askColour' : 'eieren.w.askDots') : 'eieren.askSort';
    $('#eg-say').textContent = (g.line ? g.line() : null) || (g.picked !== null ? t('eieren.askBasket') : t(ask));
    $('#eg-say').classList.toggle('why', !!g.line);
    for (const b of document.querySelectorAll('#eg-baskets .eg-basket')) {
      const k = b.dataset.zone;
      const n = st.at.filter((x) => x === k).length;
      b.querySelector('.eg-basket-art').innerHTML = sw ? wisselBasketSvg(k, h.looks.filter((_, i) => st.at[i] === k)) : basketSvg(k, n);
      b.querySelector('.eg-name').textContent = sw ? wBasketName(k) : kindName(k);
      b.setAttribute('aria-label', sw ? wBasketAria(k, n) : t('eieren.basketAria', { kind: kindName(k), n }));
      // the egg in hand has been tried in this basket: quiet; tried twice: its own basket glows
      const tried = g.picked !== null && st.tries[g.picked].includes(k);
      b.classList.toggle('tried', tried);
      b.classList.toggle('help', g.picked !== null && st.tries[g.picked].length >= 2 && h.eggs[g.picked] === k);
    }
    for (const e of document.querySelectorAll('#eg-nest .eg-egg')) {
      const k = Number(e.dataset.k);
      e.hidden = st.at[k] !== null;
      e.setAttribute('aria-pressed', String(g.picked === k));
      e.setAttribute('aria-label', sw ? wEggAria(h.looks[k]) : t('eieren.eggAria', { kind: kindName(e.dataset.kind) }));
    }
    $('#eg-nest').setAttribute('aria-label', t('eieren.nestAria', { n: st.at.filter((x) => x === null).length }));
  }

  function renderCount() {
    const g = game;
    if (g.i >= g.round.counts.length) {
      // the round is over (finish() builds once more): no basket left to ask for, so never "Doe undefined eieren" (the
      // review before live, bz-golive46); the live line says the round's end instead
      $('#eg-say').textContent = t('eieren.winText');
      $('#eg-say').classList.remove('why');
      return;
    }
    const n = g.round.counts[g.i];
    // Cijfers: the line never says the number (the child reads the sign); the sign's own name says it for screen readers
    $('#eg-say').textContent = (g.line ? g.line() : g.round.shows ? t('eieren.askCountSign') : t('eieren.askCount', { n }));
    $('#eg-say').classList.toggle('why', !!g.line);
    const b = $('#eg-baskets .eg-count');
    if (!b) return;
    b.querySelector('.eg-basket-art').innerHTML = basketSvg(null, g.inBasket.length);
    const sign = $('#eg-baskets .eg-sign');
    if (g.round.shows) {
      // Cijfers: dots, the numeral or the word; a numeral or word not yet right gets the dots under it
      const show = g.round.shows[g.i];
      const help = g.counted && show !== 'dots';
      sign.innerHTML = signHtml(n, show, t(`eieren.num.${n}`), help);
      sign.dataset.show = show;
      sign.classList.toggle('wide', show === 'word');
      sign.classList.toggle('grow', help);
    } else sign.innerHTML = countSignSvg(n);
    sign.setAttribute('aria-label', t(g.round.shows ? 'eieren.signOn' : 'eieren.signAria', { n }));
    b.setAttribute('aria-label', t(g.inBasket.length ? 'eieren.countAriaOut' : 'eieren.countAria', { n: g.inBasket.length }));
    b.disabled = g.waiting;
    for (const e of document.querySelectorAll('#eg-nest .eg-egg')) {
      e.hidden = g.inBasket.includes(Number(e.dataset.k)); // an egg in the basket is drawn in it
      e.setAttribute('aria-label', t('eieren.inAria'));
      e.removeAttribute('aria-pressed');
      e.disabled = g.waiting;
    }
    $('#eg-nest').setAttribute('aria-label', t('eieren.nestAria', { n: NEST - g.inBasket.length }));
    $('#eg-done').textContent = t('eieren.done');
    $('#eg-done').disabled = g.waiting;
  }

  function renderDots() {
    const box = $('#eg-dots');
    box.textContent = '';
    const total = isSwitch() ? WISSEL_HALF * 2 : ROUND_LEN;
    const done = isSwitch() ? game.sw.half * WISSEL_HALF + sst().at.filter((x) => x !== null).length : isSort() ? game.st.at.filter((x) => x !== null).length : game.i;
    for (let k = 0; k < total; k++) {
      const d = document.createElement('span');
      const r = game.results[k];
      d.className = `klok-dot${r === true ? ' good' : r === false ? ' bad' : ''}${k === done && !game.done ? ' now' : ''}`;
      box.appendChild(d);
    }
    box.setAttribute('aria-label', t('eieren.dots', { done: Math.min(done, total), total }));
  }

  // ---------- sorting ----------

  function pick(k) {
    if (!game || game.done || game.waiting || !isSort() || sst().at[k] !== null) return;
    tap();
    sfx.unlock();
    game.picked = game.picked === k ? null : k;
    game.line = null;
    if (game.picked !== null) sfx.plink(3);
    render();
  }

  function tapBasket(kind) {
    if (!game || game.done || game.waiting || !isSort()) return;
    if (game.picked === null) {
      tap();
      game.line = () => t('eieren.pickFirst');
      render();
      return;
    }
    putEgg(game.picked, kind, false);
  }

  function putEgg(k, kind, fromDrag) {
    const g = game;
    if (!g || g.done || g.waiting) return false;
    const sw = isSwitch();
    const r = sw ? dropSwitch(g.round, g.sw, k, kind) : dropEgg(g.round, g.st, k, kind);
    if (r.again && !r.right) {
      if (!fromDrag) tap();
      return false;
    }
    if (!fromDrag) tap();
    sfx.unlock();
    if (sw) g.sw = r.sw;
    else g.st = r.st;
    const st = sst();
    if (r.right) {
      // the free try after Wissel's switch leaves a good dot: it cost nothing
      g.results.push(st.tries[k].length === 0 || (sw && g.sw.half === 1 && g.sw.graceK === k && st.tries[k].length === 1));
      g.picked = null;
      const n = dotsOf(kind);
      g.line = () => (!sw ? t('eieren.yes', { kind: kindName(kind) }) : n === null ? t('eieren.w.yesColour') : n === 1 ? t('eieren.w.yesDots1') : t('eieren.w.yesDots', { d: n }));
      sfx.plink();
      render();
      if (sorted(st)) {
        g.waiting = true; // the end card (or Wissel's switch card) comes; leaving meanwhile, Verder spelen brings it (resume)
        later(900, sw && g.sw.half === 0 ? showSwitch : finish);
      }
      else $(`#eg-nest .eg-egg:not([hidden])`)?.focus({ preventScroll: true });
    } else {
      g.picked = k;
      // Wissel: the first wrong drop after the switch is free, and the hen says it kindly (never "wrong")
      const why = !sw ? 'eieren.no' : g.sw.half === 0 ? 'eieren.w.noColour' : r.oldRule ? 'eieren.w.grace' : 'eieren.w.noDots';
      g.line = () => r.help ? t('eieren.lookGlow') : t(why);
      if (!r.grace) sfx.boop();
      render();
    }
    return true;
  }

  // ---------- Wissel: the switch ----------

  /** The colour half is done: the hen shows her card, and on OK the same places take the eggs by their dots. */
  function showSwitch() {
    const g = game;
    if (!g || !isSwitch() || g.sw.half !== 0 || !onScreen('eieren')) return;
    sfx.chime();
    shell.showOverlay({
      art: `<span class="eg-ov">${switchCardSvg(g.round.dots[0])}</span>`,
      title: t('eieren.w.switchTitle'),
      speak: true, // Voorlezen reads the card when a grown-up turned it on
      text: t('eieren.w.switchText'),
      buttons: [
        [
          t('common.ok'),
          'big primary',
          () => {
            shell.hideOverlay();
            if (game !== g) return;
            g.sw = switchRule(g.round, g.sw);
            g.waiting = false;
            g.picked = null;
            g.line = null;
            build();
            // keyboard and screen readers start the new rule on its first egg (the card's OK button is gone)
            $('#eg-nest .eg-egg:not([hidden])')?.focus({ preventScroll: true });
          },
        ],
      ],
    });
  }

  // ---------- counting ----------

  function toggleEgg(k, into = null) {
    if (!game || game.done || isSort() || game.waiting) return;
    const inside = game.inBasket.includes(k);
    if ((into === true && inside) || (into === false && !inside)) return;
    tap();
    sfx.unlock();
    game.inBasket = inside ? game.inBasket.filter((x) => x !== k) : [...game.inBasket, k];
    game.line = null;
    if (!inside) sfx.plink(2);
    render();
    // the focus stays where the child was: on the next egg in the nest, or on the basket
    if (!inside) ($('#eg-nest .eg-egg:not([hidden])') || $('#eg-baskets .eg-count'))?.focus({ preventScroll: true });
  }

  function done() {
    if (!game || game.done || isSort() || game.waiting) return;
    tap();
    sfx.unlock();
    const n = game.round.counts[game.i];
    const have = game.inBasket.length;
    if (countRight(n, have)) {
      game.results[game.i] = !game.counted;
      game.waiting = true;
      game.line = () => t('eieren.countYes', { n });
      sfx.plink();
      render();
      later(NEXT_MS, next);
      return;
    }
    if (!game.counted) game.mistakes++;
    game.counted = true;
    game.line = () => t(have < n ? 'eieren.countLess' : 'eieren.countMore', { have, want: n });
    sfx.boop();
    render();
  }
  $('#eg-done').addEventListener('click', done);

  function next() {
    clearTimer();
    game.waiting = false;
    game.i++;
    game.inBasket = [];
    game.counted = false;
    game.line = null;
    if (game.i >= ROUND_LEN) {
      finish();
      return;
    }
    build();
  }

  function finish() {
    if (!game || game.done) return;
    game.done = true;
    const mistakes = isSwitch() ? switchMistakes(game.sw) : isSort() ? game.st.mistakes : game.mistakes;
    const n = starsFor(mistakes);
    store.recordStars(meta.id, game.roundId, n);
    build();
    sfx.chime();
    const g = game;
    const buttons = [];
    let text = t('eieren.winText');
    const nx = nextRoundId(g.roundId, wisselOn(), cijfersOn());
    if (nx && !locked(nx.split('-')[0])) buttons.push([t('eieren.next'), 'big primary', () => (shell.hideOverlay(), startRound(nx))]);
    else if (nx) {
      text = `${text} ${t('eieren.lastFree')}`;
      buttons.push([t('eieren.more'), 'big primary', () => (shell.show('eieren-menu'), offer())]);
    }
    buttons.push([t('eieren.again'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId))]);
    buttons.push([t('eieren.rounds'), 'big secondary', () => shell.show('eieren-menu')]);
    const kinds = isSort() ? half().baskets : [null];
    const endBasket = (k) => (isSwitch() ? wisselBasketSvg(k, half().looks.filter((_, i) => sst().at[i] === k)) : basketSvg(k, k ? g.st.at.filter((x) => x === k).length : 3));
    shell.showOverlay({
      art: `<span class="eg-ov-end"><span class="eg-ov-baskets">${kinds.map((k) => `<span class="eg-ov-basket">${endBasket(k)}</span>`).join('')}</span><span class="eg-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</span></span>`,
      title: t(`eieren.win${n}`),
      text,
      buttons,
    });
  }

  // ---------- dragging ----------

  let dragEnded = 0;
  let dragged = null; // the element a drag just let go: its own click that may follow is not a tap
  const wasDrag = (el = null) => performance.now() - dragEnded < 400 && (!el || el === dragged);
  function zoneUnder(x, y) {
    for (const z of document.querySelectorAll('#screen-eieren [data-zone]')) {
      const r = z.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return z;
    }
    return null;
  }
  function endDrag(drop, e = null) {
    if (!drag) return;
    const d = drag;
    drag = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    for (const z of document.querySelectorAll('#screen-eieren [data-zone].over')) z.classList.remove('over');
    d.el.classList.remove('held');
    if (!d.moved) return;
    dragEnded = performance.now();
    dragged = d.el;
    d.el.style.removeProperty('transform');
    if (!drop || !e || !game) return;
    const z = zoneUnder(e.clientX, e.clientY);
    if (!z) return;
    const k = Number(d.el.dataset.k);
    if (isSort()) putEgg(k, z.dataset.zone, true);
    else toggleEgg(k, true);
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) < MOVE_START) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.el.classList.add('held');
    }
    e.preventDefault();
    drag.el.style.transform = `translate(${dx}px, ${dy}px)`;
    const over = zoneUnder(e.clientX, e.clientY);
    for (const z of document.querySelectorAll('#screen-eieren [data-zone]')) z.classList.toggle('over', z === over);
  }
  const onUp = (e) => e.pointerId === drag?.id && endDrag(true, e);
  const onCancel = (e) => e.pointerId === drag?.id && endDrag(false);
  $('#screen-eieren').addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.eg-drag');
    if (!el || drag || !game || game.done || game.waiting || el.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { id: e.pointerId, el, x0: e.clientX, y0: e.clientY, moved: false };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  });
  $('#screen-eieren').addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && game?.picked !== null && game?.picked !== undefined) {
      game.picked = null;
      render();
    }
  });

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('eieren-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            tier: game.tier,
            roundId: game.roundId,
            kind: game.round.kind,
            round: JSON.parse(JSON.stringify(game.round)),
            // the sorting round now (Wissel: its half) for the smoke test
            eggs: isSort() ? half().eggs.slice() : null,
            baskets: isSort() ? half().baskets.slice() : null,
            half: isSwitch() ? game.sw.half : null,
            graceUsed: isSwitch() ? game.sw.graceUsed : null,
            at: isSort() ? sst().at.slice() : null,
            picked: isSort() ? game.picked : null,
            mistakes: isSwitch() ? switchMistakes(game.sw) : isSort() ? game.st.mistakes : game.mistakes,
            i: isSort() ? null : game.i,
            inBasket: isSort() ? null : game.inBasket.slice(),
            waiting: !!game.waiting,
            done: game.done,
            line: game.line ? game.line() : null,
          },
        start: (id) => startRound(id),
        next: () => game?.waiting && next(),
        stars: () => stars(),
      };
    },
  };
}
