// Tafels › Blikjes spuiten (Can splash), the screen. The rules are pure in blik.js; this file draws the sum, the cans
// on the fence and the toy water squirter, and plays the squirt.
//
// A tap on a can turns the squirter towards it and a jet of water flies there. The right can is knocked off the fence
// with a splash ("Raak! 3 × 4 = 12."): it flies up a little, falls down in front of the fence onto the grass with a tin
// "klonk", bounces once and rolls away out of the scene (Mark's mail of 15 Dec 2026: "kan het blikje vallen?"), and
// after a moment new cans stand for the next sum. Another can wobbles and
// stays (it rests: dashed, quiet, aria-disabled), the line says kindly what the sum is ("Nee, dat is niet het goede
// antwoord. 3 × 4 is 12.", read aloud with Voorlezen on) and the right can glows. Never red, never a buzzer, no
// clock, no lives, no score. With reduced motion nothing flies or falls: the jet stands for a moment, the can lies on
// the grass.
//
// Nothing is saved but `howSeen.blik` (the how-to card). An unfinished round is kept while the app stays open.
import { meta } from './meta.js';
import { ROUND_LEN, newBlik, sumOf, squirt, nextSum, glowing, looksOf } from './blik.js';
import { canSvg, squirterSvg, fenceSvg, splashSvg, blikMenuArt } from './art.js';
import * as store from '../../js/storage.js';
import { growHandle } from '../../js/groeibeloning.js';
import { newSeed } from '../../js/random.js';
import * as sfx from '../../js/audio.js';

const $ = (sel) => document.querySelector(sel);
const SCREEN = 'tafels-blik';
const JET_MS = 420; // the water's flight (tafels.css .tk-water)
const FALL_MS = 1500; // the can's fall, bounce and roll (tafels.css .tk-can.down, tk-fall)
const LAND_AT = 0.46; // where in tk-fall the can first lands on the grass (the "klonk")
const BOUNCE_AT = 0.66; // where it lands again after its bounce
const HIT_MS = FALL_MS + 300; // the can falls and the line stays in sight this long before the new cans
const SPLASH_MS = 900;
const AIM_MAX = 62; // degrees the squirter turns at most

export function createBlik(shell, { tables, listOf, offer }) {
  // Groeiend plantje of diertje (flag 'ouders-groeien'): its own plant, a step per can hit (groeibeloning.js)
  const grow = growHandle(shell, 'tafels-blik');
  const { t, tap } = shell;
  const x = () => t('tafels.times');
  /** A line with the sum kept whole on one line ("5 × 7" never broken after the sign on a narrow phone). */
  const whole = (line, q) => line.split(`${q.a} ${x()} ${q.b}`).join(`${q.a}\u00a0${x()}\u00a0${q.b}`);
  const onScreen = () => $(`#screen-${SCREEN}`).classList.contains('active');

  let s = null; // blik.js state
  let plays = 0;
  let timers = [];
  let jetTimer = 0; // the one timeout that clears the jet (a new squirt replaces it)

  function clearTimers() {
    for (const id of timers) clearTimeout(id);
    timers = [];
  }

  /** `fn` after `ms`, dropped when another round started, the round was left or the screen changed. */
  function later(ms, fn) {
    const token = plays;
    const id = setTimeout(() => {
      timers = timers.filter((k) => k !== id);
      if (token === plays && s && onScreen()) fn();
    }, ms);
    timers.push(id);
  }

  $('#tk-fence').innerHTML = fenceSvg();
  $('#tk-squirter').innerHTML = squirterSvg();

  // ---------- start, leave, continue ----------

  function begin(seed = newSeed()) {
    plays++;
    clearTimers();
    s = newBlik({ tables: tables(), seed });
    shell.show(SCREEN);
    renderAll();
    grow.start(); // Groeiend plantje of diertje: a finished set grows the plant a step on its end card
    const seen = store.loadGameOption(meta.id, 'howSeen', {}) || {};
    if (!seen.blik) {
      shell.showOverlay({
        art: `<span class="tk-ov">${blikMenuArt()}</span>`,
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen', voorlezen-ui.js)
        title: t('tafels.blik.howTitle'),
        text: t('tafels.blik.how'),
        buttons: [
          [
            t('common.ok'),
            'big primary',
            () => {
              store.saveGameOption(meta.id, 'howSeen', { ...(store.loadGameOption(meta.id, 'howSeen', {}) || {}), blik: true });
              shell.hideOverlay();
            },
          ],
        ],
      });
    }
  }

  const locked = () => !!s && s.tables.some((n) => meta.isLocked(n, shell.unlock.owned));
  const running = () => !!(s && !s.done && !locked());

  function resume() {
    if (!running()) return;
    shell.show(SCREEN);
    if (s.hit !== null) advance(); // left while a can was tumbling: the next sum at once
    else renderAll();
  }

  /** Off the screen (the back button, any other screen): every waiting step is dropped; the round stays. */
  function pause() {
    plays++;
    clearTimers();
  }

  function leave() {
    pause();
    shell.hideOverlay();
    shell.show('tafels-menu');
  }

  /** The full version gone (a refund) while a round of its tables waits: that round is not kept. */
  function onUnlockChange() {
    if (s && locked()) {
      pause();
      s = null;
      if (onScreen()) shell.show('tafels-menu');
    }
  }

  $('#tafels-blik-back').addEventListener('click', () => {
    tap();
    leave();
  });

  // ---------- drawing ----------

  function renderAll() {
    if (!s) return;
    $('#tk-sub').textContent = t('tafels.blik.head');
    $('#tk-title').textContent = listOf(s.tables);
    $('#tk-cans').setAttribute('aria-label', t('tafels.blik.cans'));
    $('#tk-squirter').style.transform = '';
    $('#tk-jet').replaceChildren();
    for (const el of document.querySelectorAll('.tk-splash')) el.remove();
    renderSum();
    renderCans();
    renderDots();
    setStatus(statusNow());
  }

  function statusNow() {
    const q = sumOf(s);
    const vars = { a: q.a, b: q.b, x: x(), n: q.answer };
    if (s.hit !== null) return whole(t('tafels.blik.hit', vars), q);
    if (s.misses > 0) return whole(t('tafels.blik.miss', vars), q);
    return whole(t('tafels.blik.ask', vars), q);
  }

  function renderSum() {
    const q = sumOf(s);
    const sum = $('#tk-sum');
    const done = s.hit !== null;
    sum.textContent = `${q.a} ${x()} ${q.b} = ${done ? q.answer : '?'}`;
    sum.setAttribute('aria-label', done ? t('tafels.sumDone', { a: q.a, b: q.b, n: q.answer }) : t('tafels.sumAria', { a: q.a, b: q.b }));
    $('#tk-prompt').classList.toggle('happy', done);
  }

  function renderCans() {
    const q = sumOf(s);
    const looks = looksOf(s.i);
    const box = $('#tk-cans');
    box.textContent = '';
    q.options.forEach((n, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `tk-can tk-${looks[k]}`;
      b.dataset.n = String(n);
      b.innerHTML = canSvg(looks[k]);
      const num = document.createElement('span');
      num.className = 'tk-num';
      num.textContent = String(n);
      b.appendChild(num);
      b.setAttribute('aria-label', t('tafels.blik.can', { n }));
      if (s.tried.includes(n)) rest(b);
      if (s.hit === n) {
        b.classList.add('down', 'still');
        b.setAttribute('aria-disabled', 'true');
      } else if (n === q.answer && glowing(s)) b.classList.add('glow');
      b.addEventListener('click', () => {
        sfx.unlock();
        fire(n, b);
      });
      box.appendChild(b);
    });
  }

  function renderDots() {
    const box = $('#tk-dots');
    box.textContent = '';
    const done = s.i + (s.hit !== null ? 1 : 0);
    for (let k = 0; k < ROUND_LEN; k++) {
      const d = document.createElement('span');
      d.className = `tf-dot${k < done ? ' done' : ''}${k === s.i && s.hit === null ? ' now' : ''}`;
      box.appendChild(d);
    }
    box.setAttribute('aria-label', t('tafels.progress', { done, total: ROUND_LEN }));
  }

  /** The line (aria-live): the same words again (a second can that is not the answer) are emptied first, so a screen
   *  reader says them again. */
  function setStatus(text) {
    const el = $('#tk-status');
    if (el.textContent === text && text) {
      el.textContent = '';
      setTimeout(() => {
        if (!el.textContent) el.textContent = text;
      }, 60);
      return;
    }
    el.textContent = text;
  }

  function rest(b) {
    b.classList.add('tried');
    b.setAttribute('aria-disabled', 'true');
  }

  // ---------- the squirt ----------

  /** Where the squirter turns round and how long it is, in the scene's own pixels (its layout box, not its turn). */
  function squirterBox() {
    const el = $('#tk-squirter');
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    return { px: el.offsetLeft + w / 2, py: el.offsetTop + (h * 100) / 120, len: (h * 98) / 120 };
  }

  /** Turns the squirter to the can and draws the jet of water from its spout to the can's label. */
  function aimAndJet(can) {
    const scene = $('#tk-scene');
    const sr = scene.getBoundingClientRect();
    const cr = can.getBoundingClientRect();
    const tx = cr.left - sr.left + cr.width / 2;
    const ty = cr.top - sr.top + cr.height * 0.5;
    const { px, py, len } = squirterBox();
    const deg = Math.max(-AIM_MAX, Math.min(AIM_MAX, (Math.atan2(tx - px, py - ty) * 180) / Math.PI));
    $('#tk-squirter').style.transform = `rotate(${deg.toFixed(1)}deg)`;
    const rad = (deg * Math.PI) / 180;
    const sx = px + Math.sin(rad) * len;
    const sy = py - Math.cos(rad) * len;
    const cx = (sx + tx) / 2;
    const cy = Math.min(sy, ty) - Math.hypot(tx - sx, ty - sy) * 0.18;
    const jet = $('#tk-jet');
    jet.setAttribute('viewBox', `0 0 ${Math.round(sr.width)} ${Math.round(sr.height)}`);
    const d = `M${sx.toFixed(1)} ${sy.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
    const NS = 'http://www.w3.org/2000/svg';
    const water = document.createElementNS(NS, 'path');
    water.setAttribute('d', d);
    water.setAttribute('pathLength', '1');
    water.setAttribute('class', 'tk-water');
    const drops = water.cloneNode();
    drops.setAttribute('class', 'tk-drops');
    jet.replaceChildren(water, drops);
    clearTimeout(jetTimer); // an earlier squirt's clearing never wipes this jet
    jetTimer = setTimeout(() => jet.replaceChildren(), JET_MS + 260);
    return { x: tx, y: ty };
  }

  function splashAt({ x: px, y: py }) {
    const el = document.createElement('div');
    el.className = 'tk-splash';
    el.innerHTML = splashSvg();
    el.style.left = `${px}px`;
    el.style.top = `${py}px`;
    $('#tk-scene').appendChild(el);
    setTimeout(() => el.remove(), SPLASH_MS);
  }

  /** The hit can's way down, measured in the scene (tafels.css tk-fall reads it): off the fence onto the grass in front
   *  of it, lying (turned a quarter), then rolling out past the nearer side of the scene. */
  function fallPath(can) {
    const sr = $('#tk-scene').getBoundingClientRect();
    const fr = $('#tk-fence').getBoundingClientRect();
    const cr = can.getBoundingClientRect();
    if (!sr.width || !sr.height || !cr.width || !cr.height) return; // no layout: the CSS's own fallbacks
    const w = cr.width;
    const h = cr.height;
    const cx = cr.left + w / 2;
    const dir = cx < sr.left + sr.width / 2 ? -1 : 1; // away from the middle, where the squirter stands
    // the grass (tafels.css: from 66% of the scene down): well into it, below the fence, never below the scene's bottom
    const grass = sr.top + sr.height * 0.66;
    const ground = Math.min(sr.bottom - 6, Math.max(fr.bottom + 8, grass + w * 0.9));
    const fy = Math.max(h * 0.4, ground - w / 2 - (cr.top + h / 2)); // the centre of the can lying on the grass
    const out = dir < 0 ? cx - sr.left : sr.right - cx; // to the scene's edge
    // pushed a bit sideways as it falls, but the can lying on the grass and its bounce (at 2 × fx) stay in the scene:
    // an outer can with no room lands a little inwards (it lies wider than it stands)
    const room = out - h / 2 - 4;
    const fx = dir * Math.min(w * 0.55, room > 0 ? room / 2 : room);
    const ox = dir * (out + h); // and past it, out of sight
    const set = (k, v) => can.style.setProperty(k, `${Math.round(v)}px`);
    set('--tk-fx', fx);
    set('--tk-fy', fy);
    set('--tk-ox', ox);
    set('--tk-hop', -Math.max(12, h * 0.22));
    can.style.setProperty('--tk-dir', String(dir));
  }

  function fire(n, can) {
    if (!s || can.getAttribute('aria-disabled') === 'true') return;
    const result = squirt(s, n);
    if (result === 'none') return;
    const at = aimAndJet(can);
    sfx.squirt();
    const q = sumOf(s);
    const vars = { a: q.a, b: q.b, x: x(), n: q.answer };
    if (result === 'hit') {
      shell.say?.('', SCREEN); // a kind line still being read stops: the can is hit
      for (const b of document.querySelectorAll('#tk-cans .tk-can')) b.classList.remove('glow');
      can.setAttribute('aria-disabled', 'true');
      renderSum();
      renderDots();
      later(JET_MS, () => {
        fallPath(can);
        can.classList.remove('arrive', 'wobble'); // the new cans' arrive (kept on them) would win over the fall
        can.classList.add('down');
        splashAt(at);
        sfx.splash();
        setStatus(whole(t('tafels.blik.hit', vars), q));
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        later(still ? 200 : FALL_MS * LAND_AT, () => sfx.canLand(1)); // never on top of the splash
        if (!still) later(FALL_MS * BOUNCE_AT, () => sfx.canLand(0.45));
      });
      later(JET_MS + HIT_MS, advance);
      return;
    }
    // another can: it wobbles and rests (never red, never a buzzer); the line tells the sum kindly, the right can glows
    rest(can);
    const line = whole(t('tafels.blik.miss', vars), q);
    // Voorlezen on: read aloud by itself (Mark: "uitkomst vertellen"), in the tap itself so iOS lets it speak; with the
    // times sign as a word (a voice skips German's "·" or says "Punkt")
    shell.say?.(t('tafels.blik.miss', { ...vars, x: t('tafels.timesWord') }), SCREEN);
    later(JET_MS, () => {
      can.classList.add('wobble');
      sfx.boop();
      if (s.hit !== null) return; // the answer was squirted meanwhile: its line and its tumble win
      setStatus(line);
      document.querySelector(`#tk-cans .tk-can[data-n="${q.answer}"]`)?.classList.add('glow');
    });
  }

  /** After a hit: new cans for the next sum, or the end card. */
  function advance() {
    if (!s) return;
    if (!nextSum(s)) {
      finish();
      return;
    }
    const focusIn = $('#tk-cans').contains(document.activeElement);
    renderAll();
    for (const b of document.querySelectorAll('#tk-cans .tk-can')) b.classList.add('arrive');
    if (focusIn) $('#tk-cans .tk-can')?.focus();
  }

  function finish() {
    renderAll(); // left during the last tumble and back: the screen behind the card as the round ended
    renderDots();
    sfx.chime();
    let text = t('tafels.blik.winText');
    const buttons = [[t('tafels.blik.again'), 'big primary', () => (shell.hideOverlay(), begin())]];
    if (!shell.unlock.owned) {
      text = `${text} ${t('tafels.lastFree')}`;
      buttons.push([t('tafels.more'), 'big secondary', () => (shell.show('tafels-menu'), offer())]);
    }
    buttons.push([t('tafels.other'), 'big secondary', () => shell.show('tafels-menu')]);
    shell.showOverlay(grow.endCard({ art: `<span class="tk-ov">${blikMenuArt()}</span>`, title: t('tafels.blik.winTitle'), text, buttons }));
  }

  return {
    begin,
    resume,
    leave,
    running,
    onUnlockChange,
    onLangChange() {
      if (s && !s.done && onScreen()) renderAll();
    },
    onShow(name) {
      if (name !== SCREEN) pause();
    },
    testHook: {
      state: () =>
        s && {
          tables: s.tables.slice(),
          i: s.i,
          q: { ...sumOf(s), options: sumOf(s).options.slice() },
          tried: s.tried.slice(),
          misses: s.misses,
          hit: s.hit,
          done: s.done,
        },
      /** A round with a fixed seed (the smoke test plays it by real taps). */
      start: (seed = 11) => begin(seed),
    },
  };
}
