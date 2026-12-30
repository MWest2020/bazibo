// Xylofoon: eight coloured bars on a frame, each its own note of one pentatonic scale, so nothing ever sounds wrong.
//   Vrij spelen   every bar sounds; every finger plays its own bar; a finger sliding across the bars plays each one
//                 it passes (a glissando)
//   Echo          the xylophone plays a short tune, the bars lighting up; then the child plays it back. Another bar
//                 only sounds (never a mistake, never a fail sound); after two of them the right bar glows. No stars.
// The tile opens free play straight away, so a toddler is one tap from the bars. The bars stand side by side on a wide
// screen and lie one above the other on an upright phone (bars.js barLayout); each bar's lane runs across the whole
// frame, so a short high bar is as easy to hit as a long low one. Two instruments: the wooden xylophone (free) and the
// metal Klokkenspel (the full version). The rules are pure in bars.js (tested); the sound is synthesised in sound.js
// (its own audio context, one voice per bar, a limiter), and follows the app's sound setting. No voice, no recordings.
//
// Saved (games.xylofoon): only the instrument picked (`instrument`: 'hout' or 'metaal'). Nothing of Echo is kept.
import { meta } from './meta.js';
import { barsOf, barLayout, INSTRUMENT_IDS, instrumentById, createEcho, TUNE_GAP, ROUND_TUNES, KEYMAP, rng, MIN_LANE } from './bars.js';
import { cardSvg, howSvg } from './art.js';
import * as sound from './sound.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { uiScale } from '../../js/groot.js';
import { optionCard, menuHead } from '../../js/menu.js';

const $ = (sel) => document.querySelector(sel);
const MENU = '<path d="M9 17.5V5.2l11-2.4v12.1a3.2 2.6 0 1 1-2-2.4V7.1l-7 1.5v9.3a3.2 2.6 0 1 1-2-2.4z"/>';
const PLAY = '<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/>';
const FIRST_PAUSE = 500; // ms before a tune starts playing (the screen settles, the child looks)
const NEXT_PAUSE = 1300; // ms after a tune was played back before the next one plays
const DONE_PAUSE = 700; // ms between the last note of a round and the end card: let the note ring
const PRESS_MS = 160; // how long a bar a keyboard or screen reader struck stays down

export function createXylofoon(shell) {
  const { t, tap } = shell;
  const locked = (id) => meta.isLocked({ instrument: id }, shell.unlock.owned);
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const savedIns = () => {
    const id = store.loadGameOption(meta.id, 'instrument', 'hout');
    return instrumentById(id) && !locked(id) ? id : 'hout'; // a refund, or an odd value: the wooden one
  };
  let instrument = savedIns();
  let bars = barsOf(instrument);
  let mode = 'free'; // 'free' or 'echo'
  let echo = null; // the round of Echo (createEcho), only in memory
  let show = null; // { timers, step } while the xylophone plays the tune
  let line = null; // a status key that says what just happened (Echo)
  let nextTimer = null;
  let finishTimer = null;
  let fading = null; // the last note's light, fading after the tune was heard
  let seed = null; // the smoke test may ask for a known round
  let pressed = 0; // bars struck by the child (also counted with the sound off: the test hook reads it)
  let heard = 0; // notes the xylophone played in Echo
  let orient = 'wide';
  let lane = 0;
  const howShown = new Set(); // the Echo how-to card once per visit (memory only)
  const holders = new Map(); // pointer (or computer key) -> the bar it holds (or null between bars)
  const barEls = [];

  // ---------- the bars ----------

  const barsEl = $('#xy-bars');
  const stageEl = $('#xy-stage');
  const frameEl = $('#xy-frame');

  function buildBars() {
    barsEl.textContent = '';
    barEls.length = 0;
    holders.clear();
    for (const b of bars) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'xy-bar';
      el.dataset.bar = String(b.i);
      el.style.setProperty('--c', b.colour);
      el.style.setProperty('--hi', mix(b.colour, '#ffffff', 0.3)); // the light side of the bar
      el.style.setProperty('--lo', mix(b.colour, '#000000', 0.18)); // its shaded side
      el.style.setProperty('--len', String(b.len));
      el.innerHTML = '<span class="xy-wood" aria-hidden="true"><span class="xy-nail"></span><span class="xy-shine"></span><span class="xy-nail"></span></span>';
      // pointers are handled on the whole frame (below); a click from a screen reader or the keyboard (Enter,
      // Space) comes with detail 0 and strikes the bar too
      el.addEventListener('click', (e) => {
        if (e.detail !== 0 || overlayUp()) return;
        sound.unlock();
        hit(b.i, `click-${b.i}`, false);
        setTimeout(() => release(`click-${b.i}`), PRESS_MS);
      });
      barEls.push(el);
      barsEl.appendChild(el);
    }
    stageEl.dataset.ins = instrument;
    labelBars();
  }

  function labelBars() {
    barsEl.setAttribute('aria-label', t('xylofoon.bars'));
    for (const b of bars) barEls[b.i].setAttribute('aria-label', t(`xylofoon.note.${b.note}`));
  }

  /** The stage's inner box and the bars' layout in it. */
  function measure() {
    const cs = getComputedStyle(stageEl);
    const w = stageEl.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const h = stageEl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    return w > 0 && h > 0 ? barLayout(w, h, bars.length, uiScale()) : null;
  }

  /**
   * Stand the bars side by side or lay them one above the other, to fit the box; the frame's rails follow. When the
   * lanes would be under MIN_LANE (a small phone in Echo, with the sound-off line too), the screen gets tight: a smaller
   * header without its second line, the sound-off words only for screen readers, less padding (docs/games/xylofoon.md).
   */
  function layout() {
    const screen = $('#screen-xylofoon');
    screen.classList.remove('xy-tight');
    let l = measure();
    if (l && l.lane < MIN_LANE) {
      screen.classList.add('xy-tight');
      l = measure();
    }
    if (!l) return;
    orient = l.orient;
    lane = l.lane;
    stageEl.dataset.orient = l.orient;
    barsEl.style.setProperty('--lane', `${Math.floor(l.lane)}px`);
    barsEl.style.setProperty('--long', `${Math.floor(l.long)}px`);
    drawFrame(l);
  }

  /** The frame: two rails under the bars, slanting in as the bars get shorter (where the nails rest). */
  function drawFrame(l) {
    const n = bars.length;
    const across = l.lane * n;
    const pts = (f) => {
      const p = (i) => {
        const len = l.long * bars[i].len;
        const along = (l.long - len) / 2 + len * f;
        const at = (i + 0.5) * l.lane;
        return l.orient === 'wide' ? [at, along] : [along, across - at]; // tall: low at the bottom
      };
      return [p(0), p(n - 1)];
    };
    const w = l.orient === 'wide' ? across : l.long;
    const h = l.orient === 'wide' ? l.long : across;
    let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">`;
    const rail = Math.max(8, Math.min(18, l.lane * 0.18));
    for (const f of [0.2, 0.8]) {
      const [[x1, y1], [x2, y2]] = pts(f);
      s += `<path class="xy-rail-edge" d="M${x1} ${y1}L${x2} ${y2}" stroke-width="${rail + 4}"/><path class="xy-rail" d="M${x1} ${y1}L${x2} ${y2}" stroke-width="${rail}"/>`;
    }
    frameEl.innerHTML = `${s}</svg>`;
  }

  const barAt = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest?.('.xy-bar');
    return el && barsEl.contains(el) ? Number(el.dataset.bar) : null;
  };

  barsEl.addEventListener('pointerdown', (e) => {
    if (overlayUp() || e.button > 0) return;
    e.preventDefault();
    sound.unlock();
    barsEl.setPointerCapture?.(e.pointerId); // keeps the moves coming when a finger slides off
    const bar = barAt(e.clientX, e.clientY);
    if (bar !== null) hit(bar, e.pointerId, false);
    else holders.set(e.pointerId, null); // between two lanes: a slide on to one still plays it
  });
  barsEl.addEventListener('pointermove', (e) => {
    if (!holders.has(e.pointerId)) return; // only a finger (or mouse button) that went down on the bars
    if (overlayUp()) {
      release(e.pointerId); // a card came up under a held finger (Echo's end card): the bars rest under it
      return;
    }
    const bar = barAt(e.clientX, e.clientY);
    const now = holders.get(e.pointerId);
    if (bar === now) return;
    release(e.pointerId, true);
    if (bar !== null) hit(bar, e.pointerId, true);
    else holders.set(e.pointerId, null); // off the bars: keep following this finger
  });
  const up = (e) => {
    sound.unlock(); // WebKit counts a pointerup as the gesture that may start sound
    release(e.pointerId);
  };
  barsEl.addEventListener('pointerup', up);
  barsEl.addEventListener('pointercancel', (e) => release(e.pointerId));
  barsEl.addEventListener('lostpointercapture', (e) => release(e.pointerId));
  barsEl.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press is a held bar
  // A fast glissando (a long swipe at 1800 px/s or more) made Chrome start a fling even with `touch-action: none`, and
  // the child's next tap elsewhere (back, the menu) only stopped that fling and was lost. Claiming the moves on the
  // bars keeps the swipe ours: no fling, so the next tap works at once. Pointer events still come.
  barsEl.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

  /** A bar is struck by a finger (or a key): it sounds, and in Echo a finger that went down on it may play the tune on. */
  function hit(bar, holder, slide) {
    holders.set(holder, bar);
    const el = barEls[bar];
    if (!el) return;
    el.classList.add('down');
    restart(el, 'ring');
    sound.strike(instrument, bar, bars[bar].hz, slide ? sound.SLIDE_VOL : 1);
    pressed++;
    if (mode === 'echo' && !slide) echoPress(bar);
  }

  /** A pointer lets go (or slides on to another bar). */
  function release(holder, keepFollowing = false) {
    if (!holders.has(holder)) return;
    const bar = holders.get(holder);
    if (keepFollowing) holders.set(holder, null);
    else holders.delete(holder);
    if (bar !== null && ![...holders.values()].includes(bar)) barEls[bar]?.classList.remove('down');
  }

  function releaseAll() {
    holders.clear();
    for (const el of barEls) el.classList.remove('down');
  }

  /** Start a CSS animation class again (a bar struck twice rings twice). */
  function restart(el, cls) {
    if (reduced()) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  // ---------- the play screen ----------

  function render() {
    const echoOn = mode === 'echo' && echo;
    $('#screen-xylofoon').dataset.mode = mode;
    const ins = t(`xylofoon.ins.${instrument}`);
    $('#xy-title').textContent = t(echoOn ? 'xylofoon.echo' : 'xylofoon.free');
    $('#xy-sub').textContent = echoOn ? `${ins} · ${t('xylofoon.e.sub', { n: Math.min(echo.tuneNo + 1, ROUND_TUNES), total: ROUND_TUNES })}` : ins;
    $('#xy-menu-btn').hidden = !!echoOn;
    $('#xy-spacer').hidden = !echoOn;
    $('#xy-echobar').hidden = !echoOn;
    renderMuted();
    layout();
    if (echoOn) renderEcho();
    else for (const el of barEls) el.classList.remove('lit', 'glow');
  }

  function renderMuted() {
    $('#xy-muted').hidden = !shell.isMuted();
  }

  // ---------- the menu ----------

  function renderMenu() {
    const box = $('#xy-menu');
    box.textContent = '';
    box.appendChild(menuHead(t('xylofoon.how')));
    const modes = document.createElement('div');
    modes.className = 'option-row xy-modes';
    for (const [id, title, sub] of [['free', 'xylofoon.free', 'xylofoon.freeSub'], ['echo', 'xylofoon.echo', 'xylofoon.echoSub']]) {
      const b = optionCard({ art: cardSvg(id), title: t(title), sub: t(sub), cls: 'wide xy-mode' });
      b.dataset.mode = id;
      b.addEventListener('click', () => {
        tap();
        sound.unlock();
        if (id === 'free') playFree();
        else startEcho();
      });
      modes.appendChild(b);
    }
    box.appendChild(modes);
    box.appendChild(menuHead(t('xylofoon.pickIns')));
    const kinds = document.createElement('div');
    kinds.className = 'option-row xy-kinds';
    for (const id of INSTRUMENT_IDS) {
      const isLocked = locked(id);
      const b = optionCard({ art: cardSvg(id), title: t(`xylofoon.ins.${id}`), sub: t(`xylofoon.ins.${id}.sub`), pressed: isLocked ? undefined : id === instrument, locked: isLocked, cls: 'wide xy-ins' });
      b.dataset.ins = id;
      b.addEventListener('click', () => {
        tap();
        if (locked(id)) {
          shell.offerUnlock(t('xylofoon.lockedLead'));
          return;
        }
        setInstrument(id);
        renderMenu();
        $(`#xy-menu .xy-ins[data-ins='${id}']`)?.focus();
      });
      kinds.appendChild(b);
    }
    box.appendChild(kinds);
    foldLocked(box);
  }

  /** The instrument picked: its bars and sound, kept for next time. */
  function setInstrument(id) {
    if (!instrumentById(id) || locked(id)) return;
    const changed = id !== instrument;
    instrument = id;
    store.saveGameOption(meta.id, 'instrument', id);
    if (!changed) return;
    stopAll();
    bars = barsOf(id);
    buildBars();
    if (onScreen('xylofoon')) render();
  }

  function playFree() {
    stopAll();
    mode = 'free';
    echo = null;
    shell.show('xylofoon');
    render();
  }

  function showMenu() {
    stopAll();
    shell.show('xylofoon-menu');
  }

  /** The back arrow (and the Android back button) on the bars: Echo goes to the menu, free play home. */
  function back() {
    if (mode === 'echo') showMenu();
    else {
      stopAll();
      shell.show('home');
    }
  }

  // ---------- Echo ----------

  function startEcho() {
    if (locked(instrument)) setInstrument('hout');
    stopAll();
    mode = 'echo';
    echo = createEcho(seed === null ? Math.random : rng(seed)); // a new round each time: nothing of it is kept
    line = null;
    shell.show('xylofoon');
    render();
    if (!howShown.has('echo')) {
      // the how-to card once per visit, so a child who cannot read yet hears it (Voorlezen) or is told; OK plays the tune
      howShown.add('echo');
      shell.showOverlay({
        art: `<span class="xy-how">${howSvg()}</span>`,
        title: t('xylofoon.echo'),
        speak: true, // Voorlezen: the speaker button on this card (flag 'voorlezen')
        text: t('xylofoon.e.how'),
        buttons: [[t('common.ok'), 'big primary', () => {
          shell.hideOverlay();
          sound.unlock();
          later(FIRST_PAUSE, playTune);
        }]],
      });
      return;
    }
    later(FIRST_PAUSE, playTune);
  }

  /** One timer for the next thing Echo does by itself (the next tune); cleared on any change. */
  function later(ms, fn) {
    clearTimeout(nextTimer);
    const e = echo;
    nextTimer = setTimeout(() => {
      nextTimer = null;
      if (echo === e && mode === 'echo' && onScreen('xylofoon') && !overlayUp()) fn();
    }, ms);
  }

  /** The status line's key: what to do now, or what just happened. */
  function echoStatus() {
    if (echo.done) return 'xylofoon.e.good';
    if (show) return 'xylofoon.e.listening';
    if (line) return line;
    if (!echo.heard) return 'xylofoon.e.first';
    return echo.help ? 'xylofoon.e.help' : 'xylofoon.e.turn';
  }

  /** The xylophone plays the tune once, a bar at a time at one calm pace, each lighting up (and named for screen
   *  readers); then it is the child's turn. "Luister" plays it again from the start: never a mistake. */
  function playTune() {
    if (!echo || echo.done) return;
    stopShow();
    clearTimeout(nextTimer);
    clearTimeout(fading); // the last light of the tune before, still fading: the new tune may start on that bar
    for (const el of barEls) el.classList.remove('lit');
    const tune = echo.listen();
    if (!tune.length) return;
    line = null;
    $('#xy-say').textContent = ''; // a fresh line, so a tune starting with the bar just named is announced too
    show = { timers: [], step: -1 };
    const me = show;
    const at = (ms, fn) => me.timers.push(setTimeout(() => show === me && fn(), ms));
    const hold = Math.round(TUNE_GAP * 0.6);
    tune.forEach((bar, i) => {
      at(i * TUNE_GAP, () => {
        show.step = i;
        const el = barEls[bar];
        el?.classList.add('lit');
        restart(el, 'ring');
        sound.strike(instrument, bar, bars[bar].hz);
        heard++;
        $('#xy-say').textContent = t(`xylofoon.note.${bars[bar].note}`);
        if (i === tune.length - 1) {
          // the last note sounded: the tune is heard, and from now on a tap is the child's, even while its light fades
          echo.heardAll();
          show = null;
          fading = setTimeout(() => el?.classList.remove('lit'), hold); // cleared when the next tune starts
        } else me.timers.push(setTimeout(() => el?.classList.remove('lit'), hold));
        renderEcho();
      });
    });
    renderEcho();
  }

  function stopShow() {
    if (!show) return;
    for (const id of show.timers) clearTimeout(id);
    show = null;
    for (const el of barEls) el.classList.remove('lit');
  }

  function echoPress(bar) {
    if (!echo || show) return; // while the xylophone plays, a bar only sounds
    const r = echo.press(bar);
    if (r === 'idle') {
      if (!echo.done && !nextTimer) { // the next tune is on its way by itself: nothing to ask
        line = 'xylofoon.e.first';
        renderEcho();
      }
      return;
    }
    if (r === 'again') return;
    if (r === 'other') {
      line = null; // the tune waits: the line keeps saying "your turn", or shows the way once the glow is on
      renderEcho();
      return;
    }
    restart(barEls[bar], 'good');
    if (r === 'ok') line = null;
    else if (r === 'tune') {
      line = 'xylofoon.e.good';
      later(NEXT_PAUSE, playTune);
    } else if (r === 'done') {
      line = null;
      render();
      finish();
      return;
    }
    render();
  }

  function renderEcho() {
    if (!echo) return;
    const glow = !show ? echo.glow() : [];
    barEls.forEach((el, i) => el.classList.toggle('glow', glow.includes(i)));
    // the help is for screen readers too: the glowing bar is named in the hidden live line
    if (glow.length) $('#xy-say').textContent = t(`xylofoon.note.${bars[glow[0]].note}`);
    const status = t(echoStatus());
    if ($('#xy-status').textContent !== status) $('#xy-status').textContent = status; // a live region: only news is read
    const listenBtn = $('#xy-listen');
    listenBtn.setAttribute('aria-label', t('xylofoon.listen'));
    listenBtn.querySelector('span').textContent = t('xylofoon.listen');
    const strip = $('#xy-strip');
    strip.textContent = '';
    const n = echo.length;
    const atNow = echo.done ? n : show ? show.step + 1 : echo.pos;
    const tune = echo.tune;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('span');
      const past = i < atNow;
      // the places fill in as the tune plays and as the child plays it back; only a note the child played wears its
      // bar's colour (the strip never tells which bar comes)
      d.className = `xy-dot${past ? ' past' : ''}${i === atNow && !show && echo.heard && !echo.done ? ' now' : ''}`;
      if (past && !show) d.style.setProperty('--c', bars[tune[i]]?.colour || '');
      strip.appendChild(d);
    }
    strip.setAttribute('aria-label', t('xylofoon.e.progress', { done: Math.min(atNow, n), total: n }));
  }

  function finish() {
    const e = echo;
    clearTimeout(finishTimer);
    finishTimer = setTimeout(() => {
      finishTimer = null;
      if (echo !== e || !onScreen('xylofoon')) return;
      releaseAll();
      sfx.chime();
      shell.showOverlay({
        art: `<span class="xy-how">${cardSvg('echo')}</span>`,
        title: t('xylofoon.e.winTitle'),
        text: t('xylofoon.e.winText', { total: ROUND_TUNES }),
        buttons: [
          [t('xylofoon.again'), 'big primary', () => {
            shell.hideOverlay();
            startEcho();
          }],
          [t('xylofoon.toFree'), 'big secondary', () => {
            shell.hideOverlay();
            playFree();
          }],
        ],
      });
    }, DONE_PAUSE);
  }

  /** Everything that plays or waits by itself stops: the tune, the next tune, the end card on its way. */
  function stopAll() {
    stopShow();
    clearTimeout(nextTimer);
    nextTimer = null;
    clearTimeout(finishTimer);
    finishTimer = null;
    releaseAll();
  }

  // ---------- wiring ----------

  $('#xy-back').addEventListener('click', () => {
    tap();
    back();
  });
  $('#xy-menu-btn').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${MENU}</svg>`;
  $('#xy-menu-btn').addEventListener('click', () => {
    tap();
    showMenu();
  });
  $('#xy-menu-back').addEventListener('click', () => {
    tap();
    playFree();
  });
  $('#xy-listen').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${PLAY}</svg><span></span>`;
  $('#xy-listen').addEventListener('click', () => {
    if (overlayUp() || !echo || echo.done) return;
    sound.unlock();
    playTune();
  });
  $('#xy-sound-on').addEventListener('click', () => {
    sound.unlock();
    shell.setMuted(false);
    tap();
  });
  shell.onMutedChange(() => {
    sound.followMute();
    if (onScreen('xylofoon')) renderMuted();
  });
  shell.unlock.onChange(() => {
    if (locked(instrument)) setInstrument('hout'); // a refund: back to the wooden one
    if (onScreen('xylofoon-menu')) renderMenu();
  });
  shell.onShow((name) => {
    if (name === 'xylofoon-menu') renderMenu();
    if (name !== 'xylofoon') stopAll();
    if (name !== 'xylofoon' && name !== 'xylofoon-menu') {
      howShown.clear(); // a new visit: Echo's how-to card again (read by Voorlezen)
      sound.hush(); // the sound stops on leaving: a ringing bar fades, the game's audio context sleeps
    }
  });
  shell.onLangChange(() => {
    labelBars();
    $('#xy-menu-btn').setAttribute('aria-label', t('xylofoon.menuBtn'));
    if (onScreen('xylofoon-menu')) renderMenu();
    if (onScreen('xylofoon')) render();
  });
  // the stage changes size with the window, and with the lines above it (the sound-off line, Echo's bar): lay out again
  // (in the next frame, once: laying out inside the observer's callback can change the stage again and log a loop warning)
  let layoutFrame = 0;
  const layoutSoon = () => {
    if (layoutFrame) return;
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = 0;
      if (onScreen('xylofoon')) layout();
    });
  };
  if (typeof ResizeObserver === 'function') new ResizeObserver(layoutSoon).observe(stageEl);
  else window.addEventListener('resize', () => onScreen('xylofoon') && layout());
  // the app goes to the background (home button, a call): the tune stops, no bar stays down, the sound sleeps; back
  // in Echo, "Luister" plays the tune again
  document.addEventListener('visibilitychange', () => {
    const here = mode === 'echo' && echo && onScreen('xylofoon');
    if (!document.hidden) {
      // back from the background with the round played to its end: its end card, which was on its way
      if (here && echo.done && !overlayUp()) finish();
      return;
    }
    const playing = !!show;
    const waiting = !!nextTimer;
    stopAll();
    sound.suspend();
    if (here) {
      if ((playing && !echo.heard) || waiting) line = 'xylofoon.e.first'; // the next tune waits for Luister now
      renderEcho();
    }
  });

  // A computer keyboard plays too: 1 to 8, or A S D F G H J K, low to high.
  document.addEventListener('keydown', (e) => {
    if (!onScreen('xylofoon') || overlayUp() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const bar = KEYMAP[e.key.toLowerCase()];
    if (bar === undefined) return;
    e.preventDefault();
    sound.unlock();
    hit(bar, `kb-${e.key.toLowerCase()}`, false);
  });
  document.addEventListener('keyup', (e) => release(`kb-${e.key.toLowerCase()}`));

  buildBars();
  $('#xy-menu-btn').setAttribute('aria-label', t('xylofoon.menuBtn'));

  return {
    async init() {
      return true; // everything is made in code; nothing to load
    },
    open() {
      sound.unlock();
      instrument = savedIns();
      if (bars[0] && barsOf(instrument)[0].midi !== bars[0].midi) {
        bars = barsOf(instrument);
        buildBars();
      }
      playFree();
    },
    back,
    /** The Android back button on the menu: back to free play. */
    menuBack() {
      playFree();
    },
    /** The Android back button over a card on the bars: to the menu. */
    toMenu() {
      shell.hideOverlay();
      showMenu();
    },
    testHook() {
      return {
        state: () => ({
          instrument,
          mode,
          orient,
          lane,
          bars: bars.length,
          pressed,
          heard,
          showing: !!show,
          down: barEls.filter((el) => el.classList.contains('down')).map((el) => Number(el.dataset.bar)),
          lit: barEls.filter((el) => el.classList.contains('lit')).map((el) => Number(el.dataset.bar)),
          glow: barEls.filter((el) => el.classList.contains('glow')).map((el) => Number(el.dataset.bar)),
          echo: echo ? { tuneNo: echo.tuneNo, length: echo.length, tune: echo.tune, pos: echo.pos, heard: echo.heard, help: echo.help, done: echo.done, lengths: echo.lengths } : null,
          ringing: sound.ringing(),
        }),
        /** The next Echo rounds use this seed (null: random again). */
        seed: (s) => {
          seed = s;
        },
        free: () => playFree(),
        echo: () => startEcho(),
        setInstrument: (id) => setInstrument(id),
        press: (bar) => {
          hit(bar, `hook-${bar}`, false);
          release(`hook-${bar}`);
        },
      };
    },
  };
}

/** `a` moved a fraction `f` towards `b` (both #rrggbb). */
function mix(a, b, f) {
  const c = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(c(a, i) + (c(b, i) - c(a, i)) * f).toString(16).padStart(2, '0')).join('')}`;
}
