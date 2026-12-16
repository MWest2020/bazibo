// Afval sorteren (Sort the Rubbish; Mark, 1 Dec 2026: "Afval sorteren"): one thing at a time, the
// child drags it to the right bin (or taps the bin): gft, papier, pmd, the bottle bank, restafval,
// and for the oldest the shop's collection box for batteries and things with a plug. Right: it
// drops into the bin, the lid wobbles and a short line says why ("Een bananenschil is gft: daar
// wordt compost van."). Not right: it bounces back with a friendly line, that bin is greyed for this
// thing and after two the right bin glows. Never "wrong", no timers, no voice; the shell's sounds.
//
// What goes where is data (items.js, after Milieu Centraal's national guidance), the rounds and a
// choice pure (rules.js), every drawing in art.js.
//
// Saved (games.afval): stars per round (only ever raised), the how-to cards seen and the last tier.
import { meta } from './meta.js';
import { TIERS, TIER_IDS, itemById, binOf, DE_TEXT } from './items.js';
import { ROUNDS_PER_TIER, ROUND_LEN, fixedRound, startThing, tryBin, starsFor } from './rules.js';
import { itemSvg, binSvg, howSvg, flowerSvg } from './art.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, levelCell } from '../../js/menu.js';
import { tagAges } from '../../js/ages.js';
import { isOn } from '../../js/release.js';
import { getLang } from '../../js/i18n.js';

const $ = (sel) => document.querySelector(sel);
const STAR = '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>';
const NEXT_MS = 2400; // the why stays a moment before the next thing comes
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function createAfval(shell) {
  const { t, tap } = shell;
  const stars = () => store.loadProgress(meta.id).stars;
  const seenHow = () => store.loadGameOption(meta.id, 'howSeen', {}) || {};
  const locked = (tier) => meta.isLocked({ tier }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  // the German rule set (#262): only while the app speaks German and its flag is on (items.js)
  const de = () => getLang() === 'de' && isOn('afval-de');
  const DE_KEYS = new Set(DE_TEXT.map((k) => `afval.${k}`));
  /** A text's key: the German rule set's own (`afval.de.…`) where it says it its own way. */
  const key = (k) => (de() && DE_KEYS.has(k) ? `afval.de.${k.slice(6)}` : k);
  const say = (k, vars) => t(key(k), vars);

  // { tier, roundId, items, i, st, mistakes, results, line, waiting, done }
  let game = null;
  let plays = 0;
  let timer = null;
  let drag = null; // { id (pointer), x0, y0, moved }
  let shift = { x: 0, y: 0 }; // how far the thing is dragged from its place (px)

  shell.unlock.onChange(() => {
    if (onScreen('afval-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'afval-menu') renderMenu();
    if (name !== 'afval') {
      clearTimer();
      endDrag();
    }
  });
  shell.onLangChange(() => {
    // a round sorted by the other country's rules is dropped (the German rule set, #262), like Letters drops a round of the other language
    if (game && game.de !== de()) {
      const playing = onScreen('afval');
      game = null;
      if (playing) leave(); // back to the menu: the bins of this round belong to the other rule set
    }
    if (onScreen('afval-menu')) renderMenu();
    if (game && onScreen('afval')) render();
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
      if (token === plays && game && onScreen('afval')) fn();
    }, ms);
  }

  // ---------- menu ----------

  function renderMenu() {
    const box = $('#afval-menu');
    box.textContent = '';
    if (game && !game.done) {
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.id = 'afval-continue';
      cont.className = 'btn big secondary menu-continue';
      cont.textContent = t('afval.continue');
      cont.addEventListener('click', () => {
        tap();
        resume();
      });
      box.appendChild(cont);
    }
    const head = document.createElement('div');
    head.className = 'af-menu-art';
    head.innerHTML = howSvg(de());
    box.appendChild(head);
    const got = stars();
    for (const tier of TIER_IDS) {
      const line = box.appendChild(menuLine(t('afval.tierLine', { age: TIERS[tier].age, what: t(`afval.tier.${tier}`) })));
      const grid = document.createElement('div');
      tagAges(TIERS[tier].age, line, grid); // Leeftijden (ages.js): a level outside a parent's ages hides
      grid.className = 'level-grid af-grid';
      grid.dataset.tier = tier;
      grid.dataset.foldHead = t('afval.tierLine', { age: TIERS[tier].age, what: t(`afval.tier.${tier}`) });
      for (let r = 1; r <= ROUNDS_PER_TIER; r++) {
        const id = `${tier}-${r}`;
        const isLocked = locked(tier);
        const n = isLocked ? 0 : got[id] || 0;
        const b = levelCell({ num: r, stars: n, locked: isLocked });
        b.dataset.round = id;
        b.setAttribute('aria-label', isLocked ? t('afval.roundLocked', { n: r }) : n ? t('afval.roundStars', { n: r, stars: n }) : t('afval.roundOpen', { n: r }));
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

  $('#afval-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  function offer() {
    shell.offerUnlock(t('afval.lockedLead'));
  }

  // ---------- a round ----------

  function startRound(id) {
    const round = fixedRound(id, isOn('afval-meer'), de()); // more things for 3-5 (Mark, 5 Dec 2026) while its flag is on
    if (!round) return;
    if (locked(round.tier)) {
      offer();
      return;
    }
    plays++;
    clearTimer();
    if (store.loadGameOption(meta.id, 'lastTier', 't1') !== round.tier) store.saveGameOption(meta.id, 'lastTier', round.tier);
    game = { de: de(), tier: round.tier, roundId: id, items: round.items, i: 0, st: startThing(), mistakes: 0, results: [], line: null, waiting: false, done: false, grown: 0, mood: 'happy' };
    shell.show('afval');
    buildBins();
    render();
    if (!seenHow()[round.tier]) {
      shell.showOverlay({
        art: `<span class="af-ov">${howSvg(de())}</span>`,
        title: t('afval.howTitle'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        text: say(`afval.how.${round.tier}`),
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
    shell.show('afval');
    buildBins();
    render();
    if (game.waiting) nextThing(); // left in the pause after a right answer: go on
  }

  function leave() {
    clearTimer();
    endDrag();
    shell.hideOverlay();
    shell.show('afval-menu');
  }
  $('#afval-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  function buildBins() {
    const box = $('#af-bins');
    box.textContent = '';
    for (const bin of TIERS[game.tier].bins) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `af-bin af-bin-${bin}`;
      b.dataset.bin = bin;
      b.innerHTML = `<span class="af-bin-art">${binSvg(bin, de())}</span><span class="af-bin-name"></span>`;
      b.addEventListener('click', () => {
        if (drag?.moved) return;
        choose(bin);
      });
      box.appendChild(b);
    }
    box.dataset.n = String(TIERS[game.tier].bins.length);
  }

  function render() {
    if (!game) return;
    const id = game.items[game.i];
    $('#af-sub').textContent = t('afval.age', { age: TIERS[game.tier].age });
    $('#af-title').textContent = t('afval.title', { n: Number(game.roundId.split('-')[1]) });
    const thing = $('#af-thing');
    if (game.done || !id) {
      thing.innerHTML = '';
      thing.hidden = true;
    } else if (thing.dataset.id !== id || thing.hidden) {
      thing.hidden = false;
      thing.dataset.id = id;
      thing.className = 'af-thing';
      thing.style.removeProperty('transform');
      thing.innerHTML = `<span class="af-thing-art">${itemSvg(id)}</span><span class="af-thing-name"></span>`;
    }
    if (id && !game.done) {
      thing.querySelector('.af-thing-name').textContent = t(`afval.item.${id}`);
      thing.setAttribute('aria-label', `${t(`afval.item.${id}`)}. ${t('afval.thing')}`);
    }
    for (const b of document.querySelectorAll('#af-bins .af-bin')) {
      const bin = b.dataset.bin;
      b.querySelector('.af-bin-name').textContent = say(`afval.bin.${bin}`);
      b.setAttribute('aria-label', t('afval.binAria', { bin: say(`afval.bin.${bin}`) }));
      const tried = game.st.tried.includes(bin);
      b.classList.toggle('tried', tried && !game.waiting);
      b.disabled = (tried && !game.waiting) || game.waiting || game.done;
      b.classList.toggle('help', game.st.help && !game.waiting && bin === itemBin(id));
    }
    $('#af-bins').setAttribute('aria-label', t('afval.bins'));
    renderFlower();
    $('#af-say').textContent = game.line ? say(game.line) : t('afval.ask');
    $('#af-say').classList.toggle('why', !!game.line);
    renderDots();
  }

  /** Bloempje grows a stage for every thing that went into its bin; its face shows the mood. */
  function renderFlower() {
    const el = $('#af-flower');
    if (el.dataset.key !== `${game.grown}-${game.mood}`) {
      el.innerHTML = flowerSvg(game.grown, game.mood);
      el.dataset.key = `${game.grown}-${game.mood}`;
    }
    el.classList.toggle('party', game.mood === 'party');
    el.dataset.mood = game.mood;
  }

  /** A little hop (a right answer), or a puzzled tilt (CSS; still, but the face changes, with reduced motion). */
  function flowerMove(cls) {
    const el = $('#af-flower');
    el.classList.remove('hop', 'tilt');
    void el.offsetWidth;
    el.classList.add(cls);
  }
  $('#af-flower').addEventListener('animationend', (e) => {
    if (e.target === $('#af-flower')) $('#af-flower').classList.remove('hop', 'tilt');
  });

  const itemBin = (id) => (itemById(id) ? binOf(itemById(id), !!game?.de) : null); // the German rule set's own bin in a German round

  function renderDots() {
    const box = $('#af-dots');
    box.textContent = '';
    for (let k = 0; k < ROUND_LEN; k++) {
      const d = document.createElement('span');
      const r = game.results[k];
      d.className = `klok-dot${r === true ? ' good' : r === false ? ' bad' : ''}${k === game.i && !game.done ? ' now' : ''}`;
      box.appendChild(d);
    }
    box.setAttribute('aria-label', t('afval.dots', { done: Math.min(game.i, ROUND_LEN), total: ROUND_LEN }));
  }

  // ---------- a choice ----------

  function choose(bin, fromDrag = false) {
    if (!game || game.done || game.waiting) return false;
    const id = game.items[game.i];
    const r = tryBin(game.st, id, bin, game.de);
    if (r.again) return false;
    if (!fromDrag) tap();
    sfx.unlock();
    const binEl = $(`#af-bins .af-bin[data-bin="${bin}"]`);
    if (r.right) {
      game.results[game.i] = game.st.tried.length === 0;
      game.waiting = true;
      game.line = r.why;
      game.grown += 1;
      game.mood = 'happy';
      flowerMove('hop');
      sfx.plink();
      const thing = $('#af-thing');
      thing.classList.remove('bounce');
      // into the bin: from where it is (where the finger dropped it) to the bin's opening, shrinking
      if (binEl) {
        const r = thing.getBoundingClientRect();
        const b = binEl.getBoundingClientRect();
        const x = shift.x + (b.left + b.width / 2 - (r.left + r.width / 2));
        const y = shift.y + (b.top + b.height * 0.3 - (r.top + r.height / 2));
        void thing.offsetWidth;
        thing.classList.add('in');
        thing.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) scale(0.25)`;
      } else thing.classList.add('in');
      shift = { x: 0, y: 0 };
      binEl?.classList.add('gulp');
      render();
      later(NEXT_MS, nextThing);
    } else {
      if (r.counted) game.mistakes++;
      game.st = r.st;
      game.line = r.why;
      game.mood = 'puzzled';
      flowerMove('tilt');
      sfx.boop();
      const thing = $('#af-thing');
      thing.style.removeProperty('transform');
      shift = { x: 0, y: 0 };
      thing.classList.remove('bounce');
      void thing.offsetWidth;
      thing.classList.add('bounce');
      if (game.st.help) game.line = r.why; // the glow tells the rest
      render();
    }
    return true;
  }

  function nextThing() {
    for (const b of document.querySelectorAll('#af-bins .af-bin.gulp')) b.classList.remove('gulp');
    game.waiting = false;
    game.i++;
    game.st = startThing();
    game.mood = 'happy';
    if (game.i >= ROUND_LEN) {
      finish();
      return;
    }
    render();
  }

  function finish() {
    game.done = true;
    game.mood = 'party';
    const n = starsFor(game.mistakes);
    store.recordStars(meta.id, game.roundId, n);
    render();
    sfx.chime();
    const g = game;
    const buttons = [];
    let text = t('afval.winText');
    const next = nextRoundId(g.roundId);
    if (next && !locked(next.split('-')[0])) buttons.push([t('afval.next'), 'big primary', () => (shell.hideOverlay(), startRound(next))]);
    else if (next) {
      text = `${text} ${t('afval.lastFree')}`;
      buttons.push([t('afval.more'), 'big primary', () => (shell.show('afval-menu'), offer())]);
    }
    buttons.push([t('afval.again'), 'big secondary', () => (shell.hideOverlay(), startRound(g.roundId))]);
    buttons.push([t('afval.rounds'), 'big secondary', () => shell.show('afval-menu')]);
    shell.showOverlay({
      art: `<span class="af-ov-end"><span class="af-ov-flower">${flowerSvg(game.grown, 'party')}</span><span class="af-ov-stars">${[0, 1, 2].map((k) => `<svg class="star ${k < n ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join('')}</span></span>`,
      title: t(`afval.win${n}`),
      text,
      buttons,
    });
  }

  function nextRoundId(id) {
    const [tier, r] = id.split('-');
    if (Number(r) < ROUNDS_PER_TIER) return `${tier}-${Number(r) + 1}`;
    const k = TIER_IDS.indexOf(tier);
    return k >= 0 && k + 1 < TIER_IDS.length ? `${TIER_IDS[k + 1]}-1` : null;
  }

  // ---------- dragging the thing ----------

  const thingEl = $('#af-thing');
  function binUnder(x, y) {
    for (const b of document.querySelectorAll('#af-bins .af-bin')) {
      const r = b.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return b.dataset.bin;
    }
    return null;
  }
  function endDrag() {
    if (!drag) return;
    drag = null;
    thingEl.classList.remove('held');
    for (const b of document.querySelectorAll('#af-bins .af-bin.over')) b.classList.remove('over');
  }
  thingEl.addEventListener('pointerdown', (e) => {
    if (!game || game.done || game.waiting || drag) return;
    e.preventDefault();
    sfx.unlock();
    thingEl.setPointerCapture?.(e.pointerId);
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false };
    thingEl.classList.add('held');
    thingEl.classList.remove('bounce');
  });
  thingEl.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    shift = { x: dx, y: dy };
    thingEl.style.transform = `translate(${dx}px, ${dy}px)`;
    const over = binUnder(e.clientX, e.clientY);
    for (const b of document.querySelectorAll('#af-bins .af-bin')) b.classList.toggle('over', b.dataset.bin === over && !b.disabled);
  });
  const lift = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const moved = drag.moved;
    const over = e.type === 'pointerup' ? binUnder(e.clientX, e.clientY) : null;
    endDrag();
    const binBtn = over && $(`#af-bins .af-bin[data-bin="${over}"]`);
    if (over && binBtn && !binBtn.disabled && choose(over, true)) return;
    // dropped elsewhere (or a plain tap on the thing): it slides back to its place
    shift = { x: 0, y: 0 };
    thingEl.style.removeProperty('transform');
    if (moved) thingEl.classList.add('back');
  };
  thingEl.addEventListener('pointerup', lift);
  thingEl.addEventListener('pointercancel', lift);
  thingEl.addEventListener('transitionend', () => thingEl.classList.remove('back'));
  thingEl.addEventListener('animationend', () => thingEl.classList.remove('bounce'));
  $('#af-bins').addEventListener('animationend', (e) => e.target.closest?.('.af-bin')?.classList.remove('gulp'));
  if (reduced()) thingEl.classList.add('still');

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('afval-menu');
    },
    leave,
    testHook() {
      return {
        state: () =>
          game && {
            tier: game.tier,
            roundId: game.roundId,
            i: game.i,
            item: game.items[game.i] || null,
            items: game.items.slice(),
            bin: itemBin(game.items[game.i]),
            bins: [...document.querySelectorAll('#af-bins .af-bin')].map((b) => b.dataset.bin),
            tried: game.st.tried.slice(),
            help: game.st.help,
            mistakes: game.mistakes,
            waiting: game.waiting,
            done: game.done,
            line: game.line,
            flower: { grown: game.grown, mood: game.mood },
          },
        start: (id) => startRound(id),
        choose: (bin) => choose(bin),
        next: () => game?.waiting && (clearTimer(), nextThing()),
        stars: () => stars(),
      };
    },
  };
}
