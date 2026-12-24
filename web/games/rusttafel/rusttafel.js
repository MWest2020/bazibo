// Rusttafel (Calm Table): calm play where every touch answers (docs/plans/designs-2026-12.md part 3,
// docs/games/rusttafel.md). One tile in Creatief that opens five activities: the Zandtafel's Strooien (falling sand
// with eight colours, the toverlepel, the bottles and Schudden) and Graven en bouwen (a tray from above: furrows, a
// castle, water in the moat), the Vijver, Lichtjes and Kleurenwind. No score, no timer, nothing to win, nothing wrong,
// no end: Rustig stoppen's zandlopertje stops it when a play time is set, and "Weer rustig" slowly brings a scene back
// to its start.
//
// This file is the menu, the play screen, the fingers (Pointer Events, any number at once), the loop and the carer's
// card. The models are pure (sand.js, tray.js, scenes.js) and drawn by sand-draw.js and scenes.js.
//
// - The back button on the play screen leaves only when held (HOLD_MS), so a whole-hand player does not leave by
//   accident; a press from the keyboard or a screen reader (a click without a pointer) leaves at once. The device's
//   back button leaves at once too (a grown-up's).
// - "Voor begeleiders" (on the menu, a padlock, behind askParent): sound on or off and Zachter licht (a dim layer over
//   the play screen). Those two are all that is saved (`sound`, `soft`).
// - The loop runs only while the play screen shows with no card over it and the page is visible; a still scene sleeps.
import { meta, ACTIVITIES } from './meta.js';
import * as S from './sand.js';
import * as T from './tray.js';
import * as SC from './scenes.js';
import { drawSandRows, sandTable, sandLook, drawTray } from './sand-draw.js';
import { activitySvg, swatchSvg, toolSvg, bottleSvg, windSwatchSvg, modeSvg, WIND_COLOURS, AUTUMN, BLOSSOM, LEAVES, PETALS, FLAGS, PADLOCK } from './art.js';
import { nameOf } from '../verf/mix.js';
import * as store from '../../js/storage.js';
import * as sfx from '../../js/audio.js';
import { foldLocked } from '../../js/fold.js';
import { menuLine, optionCard } from '../../js/menu.js';

const $ = (sel) => document.querySelector(sel);
export const HOLD_MS = 900;
/** Canvas pixels per CSS pixel for the Vijver and Lichtjes: one, and fewer on a big screen (at most SCENE_PIXELS). */
const SCENE_PIXELS = 440000;
const WIND_PIXELS = 280000; // Kleurenwind's soft ribbons: fewer still
/** The sharp top canvas (castles, fish and pads, leaves): device pixels up to 2, at most TOP_PIXELS. */
const TOP_PIXELS = 1600000;
const topScale = (w, h, dpr) => Math.max(1, Math.min(Math.min(2, dpr), Math.sqrt(TOP_PIXELS / Math.max(1, w * h))));
const CASTLE_CSS = 40; // a castle's radius at least, CSS px (a little more on a big screen)
const sceneScale = (w, h) => Math.min(1, Math.sqrt(SCENE_PIXELS / Math.max(1, w * h)));
const SHH_GAP = 420; // ms between two "shhh"s of one finger
const BOTTLE_CYCLE = [null, ...S.BOTTLES];

export function createRusttafel(shell) {
  const { t } = shell;
  // the shell's click, only while the carer's sound is on (the audio is unlocked either way)
  const tap = () => (store.loadGameOption(meta.id, 'sound', true) !== false ? shell.tap() : sfx.unlock());
  const owned = () => shell.unlock.owned;
  const locked = (choice) => meta.isLocked(choice, owned());
  const onScreen = (name) => $(`#screen-${name}`).classList.contains('active');
  const overlayUp = () => !$('#overlay').hidden;
  const hiddenPage = () => document.visibilityState === 'hidden';
  const reduced = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const soundOn = () => store.loadGameOption(meta.id, 'sound', true) !== false;
  const softOn = () => store.loadGameOption(meta.id, 'soft', false) === true;

  let act = null; // the activity on screen
  const tools = { colour: 0, tool: 'pour', bottle: null, dig: 'graven', wcolour: -1, wmode: 'linten' };
  const fingers = new Map(); // pointerId -> { x, y, px, py, shh, note, moved, last }
  let size = { w: 0, h: 0, dpr: 1 };
  let raf = 0;
  let lastT = 0;
  // the models
  let sand = null;
  let sandImg = null;
  let sandPix = null;
  let sandTab = null;
  let look = null; // sand-draw.js sandLook: what stays the same between frames
  const sandDone = { n: 0 };
  let tray = null;
  let trayImg = null;
  let trayPix = null;
  let pond = null;
  let lights = null;
  let wind = null;
  let windPatterns = [];
  let glow = null;
  let traySc = 1; // tray pixels per cell, each way
  let tileImg = null; // one tile's pixels on their way to the canvas
  let tilePix = null;
  let topRes = 1; // top canvas pixels per CSS px
  const castleSprites = new Map();
  const shownCastles = new Map(); // id -> { c, born, gone }
  const bitCache = new Map();
  let lastMix = 0;
  let lastPondTap = { t: -1e9, x: 0, y: 0 };
  let bubbleTimer = 0;
  // the speed numbers (testHook().stats(); tools/rusttafel-fps.py)
  const frames = [];
  const costs = [];

  shell.unlock.onChange(() => {
    if (onScreen('rusttafel-menu')) renderMenu();
    if (act && onScreen('rusttafel')) renderTools();
  });
  shell.onShow((name) => {
    if (name === 'rusttafel-menu') renderMenu();
    if (name === 'rusttafel') {
      applySoft();
      requestAnimationFrame(() => {
        layout();
        schedule();
      });
    } else {
      letGo();
      stopLoop();
      cancelHold();
    }
  });
  shell.onLangChange(() => {
    if (onScreen('rusttafel-menu')) renderMenu();
    if (act) renderTexts();
  });
  globalThis.addEventListener?.('resize', () => {
    if (act && onScreen('rusttafel')) layout();
  });
  document.addEventListener('visibilitychange', () => {
    if (hiddenPage()) {
      letGo();
      stopLoop();
      cancelHold();
    } else if (act && onScreen('rusttafel')) schedule();
  });

  // ---------- the menu ----------

  function renderMenu() {
    const box = $('#rusttafel-menu');
    box.textContent = '';
    box.appendChild(menuLine(t('rusttafel.lead'), { cls: 'rt-lead' }));
    const row = document.createElement('div');
    row.className = 'option-row rt-acts';
    box.appendChild(row);
    for (const id of ACTIVITIES) {
      const isLocked = locked({ activity: id });
      const card = optionCard({
        art: activitySvg(id),
        title: t(`rusttafel.act.${id}`),
        sub: t(`rusttafel.sub.${id}`),
        locked: isLocked,
        cls: 'wide rt-act',
      });
      if (isLocked) {
        // its name stays its words (the title and the line), then "volledige versie" for a screen reader
        const more = document.createElement('span');
        more.className = 'sr-only';
        more.textContent = t('rusttafel.lockedAria', { name: '' }).replace(/^[\s,]+/, ', ');
        card.querySelector('.option-text').appendChild(more);
      }
      card.dataset.act = id;
      card.addEventListener('click', () => {
        tap();
        if (locked({ activity: id })) shell.offerUnlock(t('rusttafel.lockedLead'));
        else begin(id);
      });
      row.appendChild(card);
    }
    foldLocked(box);
  }

  $('#rusttafel-menu-back').addEventListener('click', () => {
    tap();
    shell.show('home');
  });

  // ---------- the carer's card: behind the gate, two switches ----------

  $('#rt-carer').insertAdjacentHTML('afterbegin', `<span class="rt-carer-lock" aria-hidden="true">${PADLOCK}</span>`);
  $('#rt-carer').addEventListener('click', () => {
    tap();
    shell.askParent(() => showCarer());
  });

  function showCarer(focus = -1) {
    shell.showOverlay({
      art: `<span class="rt-ov-lock">${PADLOCK}</span>`,
      title: t('rusttafel.carer'),
      text: t('rusttafel.carerText'),
      buttons: [
        [t(soundOn() ? 'rusttafel.sound.on' : 'rusttafel.sound.off'), 'big secondary rt-sw-sound', () => {
          store.saveGameOption(meta.id, 'sound', !soundOn());
          showCarer(0);
        }],
        [t(softOn() ? 'rusttafel.soft.on' : 'rusttafel.soft.off'), 'big secondary rt-sw-soft', () => {
          store.saveGameOption(meta.id, 'soft', !softOn());
          applySoft();
          showCarer(1);
        }],
        [t('rusttafel.done'), 'big primary', () => shell.hideOverlay()],
      ],
    });
    // their words say aan / uit (no aria-pressed besides: "uit, not pressed" would be said twice)
    const bs = [...document.querySelectorAll('#ov-buttons button')];
    if (focus >= 0) bs[focus]?.focus();
  }

  function applySoft() {
    $('#rt-dim').hidden = !softOn();
  }

  // ---------- an activity ----------

  function begin(id) {
    if (!ACTIVITIES.includes(id)) return false;
    if (locked({ activity: id })) {
      shell.offerUnlock(t('rusttafel.lockedLead'));
      return false;
    }
    stopLoop();
    letGo();
    act = id;
    // a fresh scene each time: nothing of a scene is kept
    sand = null;
    tray = null;
    pond = null;
    lights = null;
    wind = null;
    size = { w: 0, h: 0, dpr: 1 };
    tools.tool = 'pour';
    tools.bottle = null;
    if (locked({ colour: tools.colour })) tools.colour = 0;
    $('#screen-rusttafel').dataset.act = id;
    // a fresh canvas: a canvas keeps the kind of its first context (the sand's is opaque, the pond's clear)
    const fresh = fx.cloneNode(false);
    fresh.classList.remove('rt-shaking');
    fx.replaceWith(fresh);
    fx = fresh;
    lastMix = 0;
    clearTimeout(bubbleTimer);
    clearTimeout(showHoldHint.timer);
    $('#rt-bubble').hidden = true;
    $('#rt-hold-hint').hidden = true;
    shell.hideOverlay();
    shell.show('rusttafel');
    renderTexts();
    renderTools();
    applySoft();
    layout();
    say('');
    schedule();
    return true;
  }

  function leave() {
    stopLoop();
    letGo();
    cancelHold();
    shell.hideOverlay();
    shell.show('rusttafel-menu');
  }

  function renderTexts() {
    if (!act) return;
    $('#rt-area').setAttribute('aria-label', t(`rusttafel.area.${act}`));
    $('#rt-back').setAttribute('aria-label', t('rusttafel.back'));
    $('#rt-calm').setAttribute('aria-label', t('rusttafel.calm'));
    $('#rt-tools').setAttribute('aria-label', t('rusttafel.tools'));
    $('#rt-hold-hint').textContent = t('rusttafel.holdHint');
    renderTools();
  }

  /** The tool buttons of the activity on screen (Strooien: colours, spoon, shake, bottle; Graven: four tools). */
  function renderTools() {
    const box = $('#rt-tools');
    box.textContent = '';
    box.hidden = act !== 'strooien' && act !== 'graven' && act !== 'kleurenwind';
    if (box.hidden) return;
    const button = (cls, svg, label, pressed, isLocked, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `rt-tool ${cls}${isLocked ? ' rt-locked' : ''}`;
      b.innerHTML = svg + (isLocked ? `<span class="rt-tool-lock" aria-hidden="true">${PADLOCK}</span>` : '');
      b.setAttribute('aria-label', isLocked ? t('rusttafel.lockedAria', { name: label }) : label);
      if (pressed !== undefined) b.setAttribute('aria-pressed', String(!!pressed));
      onPress(b, () => {
        tap();
        if (isLocked) {
          letGo();
          shell.offerUnlock(t('rusttafel.lockedLead'));
        } else onClick();
      });
      box.appendChild(b);
      return b;
    };
    if (act === 'strooien') {
      S.SAND_COLOURS.forEach((pot, k) => {
        const isLocked = locked({ colour: k });
        const b = button('rt-swatch', swatchSvg(pot), t('rusttafel.colourAria', { c: t(`verf.c.${pot}`) }), isLocked ? undefined : tools.tool === 'pour' && tools.colour === k, isLocked, () => {
          tools.colour = k;
          tools.tool = 'pour';
          renderTools();
          box.querySelector(`[data-colour='${k}']`)?.focus();
        });
        b.dataset.colour = String(k);
      });
      const lepel = button('rt-lepel', toolSvg('lepel'), t('rusttafel.tool.lepel'), locked({ tool: 'lepel' }) ? undefined : tools.tool === 'lepel', locked({ tool: 'lepel' }), () => {
        tools.tool = tools.tool === 'lepel' ? 'pour' : 'lepel';
        renderTools();
        box.querySelector('.rt-lepel')?.focus();
      });
      lepel.dataset.tool = 'lepel';
      const shake = button('rt-schud', toolSvg('schud'), t('rusttafel.tool.schud'), undefined, false, () => {
        if (!sand) return;
        S.shake(sand);
        if (!reduced()) {
          const c = $('#rt-fx');
          c.classList.remove('rt-shaking');
          void c.offsetWidth; // the wiggle again on a second press
          c.classList.add('rt-shaking');
        }
        if (soundOn()) sfx.shh(0.9);
        schedule();
      });
      shake.dataset.tool = 'schud';
      const fles = button('rt-fles', bottleSvg(tools.bottle), t(`rusttafel.bottle.${tools.bottle || 'none'}`), undefined, locked({ tool: 'fles' }), () => {
        const next = BOTTLE_CYCLE[(BOTTLE_CYCLE.indexOf(tools.bottle) + 1) % BOTTLE_CYCLE.length];
        tools.bottle = next;
        if (sand) {
          S.setBottle(sand, next);
          look = sandLook(sand); // the glass changed
        }
        renderTools();
        box.querySelector('.rt-fles')?.focus();
        schedule();
      });
      fles.dataset.tool = 'fles';
    } else if (act === 'kleurenwind') {
      // what rides the wind, then the colours ("alles" first: each swipe the next colour)
      for (const id of SC.WIND_MODES) {
        const b = button(`rt-mode rt-mode-${id}`, modeSvg(id), t(`rusttafel.mode.${id}`), tools.wmode === id, false, () => {
          tools.wmode = id;
          if (wind) wind.mode = id;
          renderTools();
          box.querySelector(`.rt-mode-${id}`)?.focus();
        });
        b.dataset.mode = id;
      }
      const brk = document.createElement('span');
      brk.className = 'rt-break';
      brk.setAttribute('aria-hidden', 'true');
      box.appendChild(brk);
      for (let k = -1; k < WIND_COLOURS.length; k++) {
        const label = k < 0 ? t('rusttafel.windRainbow') : t('rusttafel.windColourAria', { c: t(`verf.c.${WIND_COLOURS[k].id}`) });
        const b = button('rt-swatch rt-wind-swatch', windSwatchSvg(k), label, tools.wcolour === k, false, () => {
          tools.wcolour = k;
          if (wind) wind.colour = k;
          renderTools();
          box.querySelector(`[data-wcolour='${k}']`)?.focus();
        });
        b.dataset.wcolour = String(k);
      }
    } else {
      for (const id of T.TOOLS) {
        const b = button(`rt-dig rt-dig-${id}`, toolSvg(id), t(`rusttafel.tool.${id}`), tools.dig === id, false, () => {
          tools.dig = id;
          renderTools();
          box.querySelector(`.rt-dig-${id}`)?.focus();
        });
        b.dataset.tool = id;
      }
    }
  }

  /**
   * A tool button answers on pointerup of any finger (a second finger while the first is still in the sand: the
   * browser makes no click for it), and on a click without a pointer (the keyboard, a screen reader).
   */
  function onPress(b, fn) {
    const downs = new Map();
    b.addEventListener('pointerdown', (e) => downs.set(e.pointerId, [e.clientX, e.clientY]));
    b.addEventListener('pointerup', (e) => {
      const at = downs.get(e.pointerId);
      downs.delete(e.pointerId);
      if (!at || Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 24) return;
      e.preventDefault();
      fn();
    });
    for (const k of ['pointercancel', 'pointerleave']) b.addEventListener(k, (e) => downs.delete(e.pointerId));
    // a click with no pointer press just before it: the keyboard, a screen reader (whatever its detail says)
    b.addEventListener('click', () => {
      if (performance.now() - lastPress > 1000) fn();
    });
  }
  // when a pointer last went down anywhere (a click right after it belongs to that press, already handled on its
  // pointerup, even when the button it pressed was drawn again under it)
  let lastPress = -1e9;
  document.addEventListener('pointerdown', () => (lastPress = performance.now()), true);

  // ---------- Weer rustig and the held back button ----------

  $('#rt-calm').innerHTML = toolSvg('rustig');
  onPress($('#rt-calm'), () => {
    tap();
    calm();
  });

  function calm() {
    if (act === 'strooien' && sand) S.calm(sand);
    else if (act === 'graven' && tray) T.calm(tray);
    else if (act === 'vijver' && pond) {
      for (const r of pond.rings) r.age = Math.max(r.age, SC.RING_LIFE - 1);
      for (const f of pond.fish) f.shy = 0;
    } else if (act === 'lichtjes' && lights) {
      for (const p of lights.lights) p.glow = Math.min(p.glow, 0.5);
    } else if (act === 'kleurenwind' && wind) {
      for (const r of wind.ribbons) {
        r.down = false;
        r.fast = true;
      }
    }
    say(t('rusttafel.calmed'));
    schedule();
  }

  const back = $('#rt-back');
  back.insertAdjacentHTML('afterbegin', `${toolSvg('back')}<svg class="rt-hold-ring" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" pathLength="100"/></svg>`);
  let holdTimer = 0;
  let pressedAt = -1e9;
  let holdId = null; // the one finger that holds it
  function cancelHold() {
    if (holdTimer) clearTimeout(holdTimer);
    holdTimer = 0;
    back.classList.remove('rt-holding');
  }
  back.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (holdTimer) return; // a second finger does not start the hold again
    holdId = e.pointerId;
    try {
      back.setPointerCapture(e.pointerId);
    } catch {
      // not every engine captures a touch
    }
    cancelHold();
    pressedAt = performance.now();
    back.classList.add('rt-holding');
    holdTimer = setTimeout(() => {
      holdTimer = 0;
      back.classList.remove('rt-holding');
      tap();
      heldOut = performance.now();
      leave();
    }, HOLD_MS);
  });
  // the finger that held the back button lifts on the menu: its tap must not press what is there now (the menu's back)
  let heldOut = -1e9;
  back.addEventListener('touchend', (e) => {
    if (performance.now() - heldOut < 2000 && e.cancelable) e.preventDefault();
  });
  // only the click of that same lift: a new touch (a pointerdown after it) is a tap of its own
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target !== back) heldOut = -1e9;
    },
    true,
  );
  document.addEventListener(
    'click',
    (e) => {
      if (performance.now() - heldOut < 1500 && e.detail > 0) {
        e.preventDefault();
        e.stopPropagation();
        heldOut = -1e9;
      }
    },
    true,
  );
  const release = (e) => {
    if (!holdTimer || e.pointerId !== holdId) return;
    cancelHold();
    if (performance.now() - pressedAt < HOLD_MS) showHoldHint();
  };
  back.addEventListener('pointerup', release);
  back.addEventListener('pointercancel', (e) => e.pointerId === holdId && cancelHold());
  back.addEventListener('lostpointercapture', release);
  back.addEventListener('click', () => {
    // a click with no pointer press before it (Enter or Space, a screen reader's double tap): leave at once
    if (performance.now() - pressedAt > HOLD_MS + 1500 && onScreen('rusttafel')) {
      tap();
      leave();
    }
  });
  back.addEventListener('contextmenu', (e) => e.preventDefault());

  function showHoldHint() {
    const hint = $('#rt-hold-hint');
    hint.hidden = false;
    hint.classList.remove('rt-fade');
    void hint.offsetWidth;
    hint.classList.add('rt-fade');
    clearTimeout(showHoldHint.timer);
    showHoldHint.timer = setTimeout(() => (hint.hidden = true), 1800);
  }

  // ---------- the size of things ----------

  const area = $('#rt-area');
  let fx = $('#rt-fx');
  const base = $('#rt-base');
  const top = $('#rt-top');

  function layout() {
    if (!act) return;
    const r = area.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const same = Math.abs(r.width - size.w) < 1 && Math.abs(r.height - size.h) < 1 && dpr === size.dpr;
    size = { w: r.width, h: r.height, dpr };
    if (!same) letGo(); // a new scene for the new size: no finger holds a ribbon or a light of the old one
    for (const c of [fx, base, top]) {
      c.style.width = `${r.width}px`;
      c.style.height = `${r.height}px`;
    }
    base.hidden = !(act === 'vijver' || act === 'lichtjes');
    top.hidden = !(act === 'graven' || act === 'vijver' || act === 'kleurenwind');
    if (!top.hidden) {
      // castles are drawn only when they change: device pixels; the pond and the leaves move every frame: one canvas
      // pixel per CSS pixel at most, fewer on a big screen (sceneScale), as the scenes were measured
      topRes = act === 'graven' ? topScale(r.width, r.height, dpr) : sceneScale(r.width, r.height);
      const tw = Math.round(r.width * topRes);
      const th = Math.round(r.height * topRes);
      if (top.width !== tw || top.height !== th) {
        top.width = tw;
        top.height = th;
      }
      const tctx = top.getContext('2d');
      tctx.setTransform(topRes, 0, 0, topRes, 0, 0);
      tctx.res = topRes;
      tctx.clearRect(0, 0, r.width, r.height);
    }
    fx.classList.toggle('rt-pixelated', act === 'strooien');
    if (act === 'strooien') {
      if (!same || !sand) {
        const g = S.gridFor(r.width, r.height);
        sand = S.createSand(g.cols, g.rows, 0x2f6b9e1d);
        if (tools.bottle) S.setBottle(sand, tools.bottle);
        fx.width = g.cols;
        fx.height = g.rows;
        const ctx = fx.getContext('2d', { alpha: false });
        sandImg = ctx.createImageData(g.cols, g.rows);
        sandPix = new Uint32Array(sandImg.data.buffer);
        sandDone.n = 0;
        sandTab = sandTable(sand, undefined, sandDone);
        look = sandLook(sand);
        drawSandRows(sand, sandPix, sandTab, 0, g.rows - 1, look);
        ctx.putImageData(sandImg, 0, 0);
        S.takeDirty(sand);
      }
    } else if (act === 'graven') {
      if (!same || !tray) {
        const g = T.gridFor(r.width, r.height);
        tray = T.createTray(g.cols, g.rows);
        // a few pixels per cell, so the bands' edges are smooth lines of about 2 CSS px (sand-draw.js drawTray)
        traySc = Math.max(2, Math.min(3, Math.ceil(r.width / g.cols / 2.2)));
        fx.width = g.cols * traySc;
        fx.height = g.rows * traySc;
        const ctx = fx.getContext('2d', { alpha: false });
        trayImg = ctx.createImageData(fx.width, fx.height);
        trayPix = new Uint32Array(trayImg.data.buffer);
        drawTray(tray, trayPix, undefined, traySc);
        T.takeTiles(tray);
        shownCastles.clear();
        castleSprites.clear();
        ctx.putImageData(trayImg, 0, 0);
      }
    } else if (act === 'vijver' || act === 'lichtjes') {
      // at most one canvas pixel per CSS pixel (sceneScale): soft round shapes need no more, and a cheap tablet keeps its
      // frames (measured: device pixels halved the frame rate of the pond and the lights at 4x CPU slowing)
      const k = sceneScale(r.width, r.height);
      size.k = k;
      fx.width = Math.round(r.width * k);
      fx.height = Math.round(r.height * k);
      base.width = fx.width;
      base.height = fx.height;
      const bctx = base.getContext('2d');
      bctx.setTransform(k, 0, 0, k, 0, 0);
      if (act === 'vijver') {
        fx.width = 1; // everything that moves is on the top canvas
        fx.height = 1;
        if (!same || !pond) pond = SC.createPond(r.width, r.height);
        SC.drawPondBase(bctx, r.width, r.height);
      } else {
        if (!same || !lights) lights = SC.createLights(r.width, r.height);
        if (!glow) glow = SC.lightSprites(document);
        SC.drawLightsBase(bctx, r.width, r.height);
      }
    } else if (act === 'kleurenwind') {
      // a soft scene: half the CSS pixels is enough, the GPU smooths it up
      const k = Math.min(0.5 * Math.min(2, dpr), Math.sqrt(WIND_PIXELS / Math.max(1, r.width * r.height)));
      fx.width = Math.round(r.width * k);
      fx.height = Math.round(r.height * k);
      if (!same || !wind) wind = SC.createWind(r.width, r.height);
      wind.mode = tools.wmode;
      wind.colour = tools.wcolour;
      const ctx = fx.getContext('2d');
      windPatterns = WIND_COLOURS.map((c) => ctx.createPattern(SC.windTile(document, c), 'repeat'));
    }
    draw();
  }

  // ---------- fingers ----------

  function pointOf(e) {
    const r = area.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  const toCell = (p, cols, rows) => ({ x: (p.x / size.w) * cols, y: (p.y / size.h) * rows });

  function letGo() {
    for (const id of fingers.keys()) {
      try {
        area.releasePointerCapture(id);
      } catch {
        // already let go
      }
      if (act === 'kleurenwind' && wind) SC.windEnd(wind, id);
    }
    fingers.clear();
  }

  area.addEventListener('pointerdown', (e) => {
    if (!act || !onScreen('rusttafel') || overlayUp()) return;
    e.preventDefault();
    sfx.unlock();
    try {
      area.setPointerCapture(e.pointerId);
    } catch {
      // not every engine captures a touch
    }
    const p = pointOf(e);
    const f = { x: p.x, y: p.y, px: p.x, py: p.y, shh: 0, note: 0, moved: 0, id: e.pointerId, ts: e.timeStamp || performance.now(), speed: 0 };
    fingers.set(e.pointerId, f);
    touchDown(f);
    schedule();
  });
  area.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f || overlayUp()) return;
    const list = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
    const r = area.getBoundingClientRect();
    for (const ev of list.length ? list : [e]) {
      const p = { x: ev.clientX - r.left, y: ev.clientY - r.top };
      f.px = f.x;
      f.py = f.y;
      f.x = p.x;
      f.y = p.y;
      const step = Math.hypot(f.x - f.px, f.y - f.py);
      f.moved += step;
      // the finger's speed (px a second), smoothed, by the events' own times
      const gap = Math.max(4, (ev.timeStamp || performance.now()) - (f.ts || 0));
      f.ts = ev.timeStamp || performance.now();
      f.speed = f.speed * 0.6 + Math.min(4000, (step / gap) * 1000) * 0.4;
      touchMove(f);
    }
  });
  const up = (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    fingers.delete(e.pointerId);
    touchUp(f);
  };
  area.addEventListener('pointerup', up);
  area.addEventListener('pointercancel', up);
  area.addEventListener('lostpointercapture', up);
  area.addEventListener('contextmenu', (e) => e.preventDefault());

  // a card closed over the play screen (an offer, the gate): the scene goes on
  new MutationObserver(() => {
    if (!overlayUp() && act && onScreen('rusttafel')) schedule();
  }).observe($('#overlay'), { attributes: true, attributeFilter: ['hidden'] });

  const play = (fn) => {
    if (soundOn()) fn();
  };

  function touchDown(f) {
    const now = performance.now();
    if (act === 'strooien') {
      f.shh = now;
      play(() => sfx.shh(0.6));
    } else if (act === 'graven' && tray) {
      const c = toCell(f, tray.cols, tray.rows);
      if (tools.dig === 'kasteel') {
        T.castle(tray, c.x, c.y, Math.max(4, Math.max(CASTLE_CSS, Math.min(size.w, size.h) * 0.07) / (size.w / tray.cols)));
        play(() => sfx.calmNote(2, 0.8));
      } else if (tools.dig === 'water') {
        T.pourWater(tray, c.x, c.y);
        play(() => sfx.calmNote(7, 0.5));
      } else if (tools.dig === 'graven') T.dig(tray, c.x, c.y);
      f.shh = now;
      if (tools.dig !== 'kasteel' && tools.dig !== 'water') play(() => sfx.shh(0.5));
    } else if (act === 'vijver' && pond) {
      // a second tap right after the first, close by, is a splash: the fish scatter; one tap calls them
      const fast = now - lastPondTap.t < 450 && Math.hypot(f.x - lastPondTap.x, f.y - lastPondTap.y) < 140;
      lastPondTap = { t: now, x: f.x, y: f.y };
      const n = SC.pondTouch(pond, f.x, f.y, fast);
      f.note = now;
      play(() => sfx.calmNote(n, 0.9));
    } else if (act === 'lichtjes') {
      f.note = now;
      play(() => sfx.calmNote(5 + Math.round((1 - f.y / Math.max(1, size.h)) * 3), 0.6, 1.2));
    } else if (act === 'kleurenwind' && wind) {
      const r = SC.windStart(wind, f.id, f.x, f.y);
      f.note = now;
      play(() => sfx.calmNote([0, 2, 4, 5, 7, 9][r.c], 0.8));
    }
  }

  function touchMove(f) {
    const now = performance.now();
    if (act === 'graven' && tray) {
      const a = toCell({ x: f.px, y: f.py }, tray.cols, tray.rows);
      const b = toCell(f, tray.cols, tray.rows);
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist < 1e-3) return;
      const n = Math.max(1, Math.ceil(dist / 0.9));
      for (let k = 1; k <= n; k++) {
        const x = a.x + ((b.x - a.x) * k) / n;
        const y = a.y + ((b.y - a.y) * k) / n;
        if (tools.dig === 'graven') T.dig(tray, x, y, T.DIG_R, 0.12, 2, b.x - a.x, b.y - a.y);
        else if (tools.dig === 'harken') T.rake(tray, x, y, b.x - a.x, b.y - a.y);
        else if (tools.dig === 'water') T.pourWater(tray, x, y, 0.04);
      }
      if ((tools.dig === 'graven' || tools.dig === 'harken') && now - f.shh > SHH_GAP) {
        f.shh = now;
        play(() => sfx.shh(0.45));
      }
    } else if (act === 'vijver' && pond) {
      // a quick swipe scatters the fish; a slow finger only makes rings (and the fish follow it, pondStep)
      if (f.moved > 90 && now - f.note > SC.NOTE_GAP * 1000) {
        f.moved = 0;
        f.note = now;
        const n = SC.pondTouch(pond, f.x, f.y, f.speed > 700);
        play(() => sfx.calmNote(n, 0.6));
      }
    } else if (act === 'kleurenwind' && wind) {
      const r = SC.windMove(wind, f.id, f.x, f.y);
      if (r && r.walked > 160 && now - f.note > SC.NOTE_GAP * 1000) {
        r.walked = 0;
        f.note = now;
        play(() => sfx.calmNote([0, 2, 4, 5, 7, 9][r.c] + 5, 0.4, 1.2));
      }
    }
  }

  function touchUp(f) {
    if (act === 'lichtjes') play(() => sfx.calmChord(Math.round((f.x / Math.max(1, size.w)) * 4), 0.8));
    else if (act === 'kleurenwind' && wind) SC.windEnd(wind, f.id);
  }

  // ---------- the loop ----------

  const running = () => !!act && onScreen('rusttafel') && !overlayUp() && !hiddenPage();

  function stopLoop() {
    if (raf) globalThis.cancelAnimationFrame?.(raf);
    raf = 0;
  }

  function schedule() {
    if (raf || !running()) return;
    lastT = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    raf = 0;
    if (!running()) return;
    const t0 = performance.now();
    const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000));
    lastT = now;
    const more = tick(dt, now);
    draw();
    costs.push([now, performance.now() - t0]);
    while (costs.length && now - costs[0][0] > 2000) costs.shift();
    frames.push(now);
    while (frames.length && now - frames[0] > 2000) frames.shift();
    if (more || fingers.size) raf = requestAnimationFrame(frame);
  }

  /** One step of the scene on screen. Returns whether it still moves (else the loop sleeps until a touch). */
  function tick(dt, now) {
    const list = [...fingers.values()];
    if (act === 'strooien' && sand) {
      for (const f of list) {
        const c = toCell(f, sand.cols, sand.rows);
        if (tools.tool === 'lepel') {
          if (sand.frame % 2 === 0) {
            const res = S.stir(sand, c.x, c.y);
            if (res.entry && res.entry !== lastMix && res.entry > S.SAND_COLOURS.length) {
              lastMix = res.entry;
              mixed(res.entry, f);
            }
          }
        } else if (S.pour(sand, c.x, c.y, tools.colour + 1) && now - f.shh > SHH_GAP) {
          f.shh = now;
          play(() => sfx.shh(0.5));
        }
      }
      if (sand.moving || sand.shake || sand.drain || list.length) S.step(sand);
      if (sand.shake === 0) fx.classList.remove('rt-shaking');
      return sand.moving > 0 || sand.shake > 0 || sand.drain;
    }
    if (act === 'graven' && tray) {
      for (const f of list) {
        if (tools.dig === 'water') {
          const c = toCell(f, tray.cols, tray.rows);
          T.pourWater(tray, c.x, c.y, 0.05);
        }
      }
      if (tray.active || list.length) T.step(tray);
      return tray.active > 0 || castlesMoving(now);
    }
    if (act === 'vijver' && pond) {
      SC.pondStep(pond, dt, list, reduced());
      return !reduced() || pond.rings.length > 0;
    }
    if (act === 'lichtjes' && lights) {
      SC.lightsStep(lights, dt, list, reduced());
      return !reduced() || lights.lights.some((p) => p.glow > 0);
    }
    if (act === 'kleurenwind' && wind) {
      SC.windStep(wind, dt, reduced());
      return wind.ribbons.length > 0 || wind.bits.length > 0;
    }
    return false;
  }

  function draw() {
    if (!act) return;
    if (act === 'strooien' && sand && sandImg) {
      if (sandDone.n < sand.palette.length) sandTab = sandTable(sand, sandTab, sandDone);
      const dirty = S.takeDirty(sand);
      if (dirty) {
        drawSandRows(sand, sandPix, sandTab, dirty[0], dirty[1], look);
        const lo = Math.max(0, dirty[0]);
        const hi = Math.min(sand.rows - 1, dirty[1] + 1);
        fx.getContext('2d', { alpha: false }).putImageData(sandImg, 0, 0, 0, lo, sand.cols, hi - lo + 1);
      }
    } else if (act === 'graven' && tray && trayImg) {
      if (tray.dirty) {
        const k = traySc;
        const ctx = fx.getContext('2d', { alpha: false });
        // each tile through a small image of its own: putImageData of the whole tray's image with a dirty rectangle
        // still converts the whole image in some engines, once per call
        const side = T.TILE * k;
        if (!tileImg || tileImg.width !== side) {
          tileImg = ctx.createImageData(side, side);
          tilePix = new Uint32Array(tileImg.data.buffer);
        }
        const W = tray.cols * k;
        for (const b of T.takeTiles(tray)) {
          drawTray(tray, trayPix, b, k);
          const x0 = b[0] * k;
          const y0 = b[1] * k;
          const w = (b[2] - b[0] + 1) * k;
          const h = (b[3] - b[1] + 1) * k;
          for (let y = 0; y < h; y++) tilePix.set(trayPix.subarray((y0 + y) * W + x0, (y0 + y) * W + x0 + w), y * side);
          ctx.putImageData(tileImg, x0, y0, 0, 0, w, h);
        }
      }
      drawCastles(performance.now());
    } else if (act === 'vijver' && pond) {
      // the rings, the pads and the fish on the one top canvas (the water is the still canvas under it)
      const tctx = top.getContext('2d');
      SC.drawRings(tctx, pond, reduced());
      SC.drawPondTop(tctx, pond, topRes, false);
    } else if (act === 'lichtjes' && lights && glow) {
      const ctx = fx.getContext('2d');
      ctx.setTransform(size.k, 0, 0, size.k, 0, 0);
      SC.drawLights(ctx, lights, glow, [...fingers.values()]);
    } else if (act === 'kleurenwind' && wind) {
      const ctx = fx.getContext('2d');
      // the ribbons' paper only while there are ribbons, and once more after the last one went
      const ribbons = wind.ribbons.some((r) => !r.bits);
      if (ribbons || wind.hadRibbons !== false) SC.drawWind(ctx, wind, windPatterns, Math.max(48, Math.min(size.w, size.h) * 0.16), fx.width / Math.max(1, size.w));
      wind.hadRibbons = ribbons;
      if (wind.bits.length || wind.hadBits) {
        SC.drawBits(top.getContext('2d'), wind, bitLook);
        wind.hadBits = wind.bits.length > 0;
      }
    }
  }

  /** A leaf's or a petal's sprite: its chosen colour, or with "alles" autumn's or blossom's colours. */
  function bitLook(b) {
    const set = b.shape === 'blad' ? AUTUMN : BLOSSOM;
    const colour = wind.colour >= 0 ? WIND_COLOURS[b.c].solid : set[(b.c + b.kind * 2) % set.length];
    return SC.bitSprite(bitCache, document, b.shape, b.kind, colour, topRes * 1.3, { leaves: LEAVES, petals: PETALS });
  }

  // ---------- the castles: crisp pictures over the tray ----------

  const CASTLE_IN = 350; // ms: it grows in
  const CASTLE_OUT = 800; // ms: knocked down, it fades

  /** Whether a castle is still growing in or fading out (the loop keeps going). */
  function castlesMoving(now) {
    if (!tray) return false;
    if (tray.castles.some((c) => !shownCastles.has(c.id) || now - shownCastles.get(c.id).born < CASTLE_IN)) return true;
    for (const s of shownCastles.values()) if (s.gone && now - s.gone < CASTLE_OUT) return true;
    return false;
  }

  function drawCastles(now) {
    if (!tray) return;
    const ids = new Set(tray.castles.map((c) => c.id));
    for (const c of tray.castles) if (!shownCastles.has(c.id)) shownCastles.set(c.id, { c, born: now, gone: 0 });
    for (const [id, s] of shownCastles) {
      if (!ids.has(id) && !s.gone) s.gone = now;
      if (s.gone && now - s.gone >= CASTLE_OUT) shownCastles.delete(id);
    }
    const moving = castlesMoving(now);
    if (!tray.castlesChanged && !moving && !tray.castlesDrawn) return;
    tray.castlesDrawn = moving; // one more drawing after the last move
    tray.castlesChanged = false;
    const ctx = top.getContext('2d');
    ctx.setTransform(topRes, 0, 0, topRes, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    const cw = size.w / tray.cols;
    const ch = size.h / tray.rows;
    const still = reduced();
    for (const s of shownCastles.values()) {
      const { c } = s;
      const d = Math.max(56, c.r * cw * 2 * (40 / 35) * 1.15); // a little wider than its mound: it covers the mound's edge
      const flag = FLAGS[c.id % FLAGS.length];
      const unit = d / 40;
      const key = `${flag}|${Math.round(d)}`;
      if (!castleSprites.has(key)) castleSprites.set(key, SC.castleSprite(document, flag, unit * topRes, unit));
      const inT = Math.min(1, (now - s.born) / CASTLE_IN);
      const ease = 1 - (1 - inT) ** 3;
      const out = s.gone ? Math.max(0, 1 - (now - s.gone) / CASTLE_OUT) : 1;
      const rot = ((((c.id * 37) % 25) - 12) * Math.PI) / 180;
      SC.drawCastle(ctx, castleSprites.get(key), (c.x + 0.5) * cw, (c.y + 0.5) * ch, d, rot, Math.min(ease, out), still ? 1 : 0.85 + 0.15 * ease);
    }
  }

  // ---------- what a mix is called (Verf mengen's names) ----------

  function colourName(drops) {
    const n = nameOf(drops);
    if (!n.id) return '';
    if (n.id === 'roze') return t('verf.c.roze');
    if (!n.tone) return t(`verf.c.${n.hue}`);
    return t(`verf.tone.${n.tone}`, { c: t(`verf.c.${n.hue}`) });
  }

  function mixed(entry, f) {
    const name = colourName(sand.palette[entry].drops);
    if (!name) return;
    const text = t('rusttafel.mixed', { c: name });
    say(text);
    const b = $('#rt-bubble');
    b.textContent = name;
    b.hidden = false;
    b.style.left = `${Math.round(Math.max(40, Math.min(size.w - 40, f.x)))}px`;
    b.style.top = `${Math.round(Math.max(30, f.y - 60))}px`;
    b.classList.remove('rt-fade');
    void b.offsetWidth;
    b.classList.add('rt-fade');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => (b.hidden = true), 2200);
  }

  function say(text) {
    $('#rt-say').textContent = text;
  }

  function stats() {
    const span = frames.length > 1 ? frames[frames.length - 1] - frames[0] : 0;
    const gaps = frames.slice(1).map((x, k) => x - frames[k]).sort((a, b) => a - b);
    const sorted = costs.map((c) => c[1]).sort((a, b) => a - b);
    const q = (a, p) => (a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : 0);
    return {
      fps: span ? ((frames.length - 1) * 1000) / span : 0,
      frames: frames.length,
      gapP95: q(gaps, 0.95),
      gapMax: gaps.length ? gaps[gaps.length - 1] : 0,
      costAvg: sorted.length ? sorted.reduce((a, b) => a + b, 0) / sorted.length : 0,
      costP95: q(sorted, 0.95),
      costMax: sorted.length ? sorted[sorted.length - 1] : 0,
    };
  }

  return {
    async init() {
      return true;
    },
    open() {
      shell.show('rusttafel-menu');
    },
    leave,
    testHook() {
      return {
        state: () => ({
          act,
          tool: tools.tool,
          colour: tools.colour,
          bottle: tools.bottle,
          dig: tools.dig,
          fingers: fingers.size,
          running: !!raf,
          sound: soundOn(),
          soft: softOn(),
          dim: !$('#rt-dim').hidden,
          grains: sand ? sand.grains : 0,
          moving: sand ? sand.moving : 0,
          drain: sand ? sand.drain : false,
          palette: sand ? sand.palette.length : 0,
          lastMix,
          cols: sand ? sand.cols : tray ? tray.cols : 0,
          rows: sand ? sand.rows : tray ? tray.rows : 0,
          sand: tray ? T.totals(tray) : null,
          trayActive: tray ? tray.active : 0,
          rings: pond ? pond.rings.length : 0,
          fish: pond ? pond.fish.map((q) => [Math.round(q.x), Math.round(q.y)]) : [],
          gathered: lights ? lights.lights.filter((p) => p.owner !== -1).length : 0,
          glowing: lights ? lights.lights.filter((p) => p.glow > 0.2).length : 0,
          ribbons: wind ? wind.ribbons.length : 0,
          ribbonColours: wind ? wind.ribbons.map((r) => r.c) : [],
          bits: wind ? wind.bits.length : 0,
          windMode: tools.wmode,
          windColour: tools.wcolour,
          castles: tray ? tray.castles.length : 0,
          w: size.w,
          h: size.h,
        }),
        start: (id) => begin(id),
        stats,
        resetStats: () => {
          frames.length = 0;
          costs.length = 0;
        },
        /** A point of the play area (shares 0-1 of its width and height) on the page, CSS px. */
        at: (fx0, fy0) => {
          const r = area.getBoundingClientRect();
          return [r.left + fx0 * r.width, r.top + fy0 * r.height];
        },
        /** Sand for the speed measurement: a share of the tray, at the bottom or (top) all falling at once. */
        fill: (part = 0.5, top = false) => {
          if (!sand) return false;
          S.fill(sand, part, top);
          schedule();
          return true;
        },
        /** Keep the loop running (the speed measurement of a still scene). */
        kick: () => schedule(),
        holdMs: HOLD_MS,
      };
    },
  };
}
